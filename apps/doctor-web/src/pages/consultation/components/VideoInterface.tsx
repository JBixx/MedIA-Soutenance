import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Monitor,
  MessageSquare,
  PhoneOff,
  UserCircle2,
  SendHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getTeleconsultationWsBaseUrl } from '@/services/api/teleconsultation';

interface VideoInterfaceProps {
  roomId: string;
  participantId: string;
  participantName: string;
  participantRole: 'doctor' | 'patient';
  onLeave?: () => void;
}

type SignalMessage =
  | { type: 'room-state'; peers: Array<{ participant_id: string; participant_name: string; role: string }> }
  | { type: 'peer-joined'; participant: { participant_id: string; participant_name: string; role: string } }
  | { type: 'peer-left'; participant_id: string }
  | { type: 'offer'; sender: { participant_id: string }; sdp: RTCSessionDescriptionInit }
  | { type: 'answer'; sender: { participant_id: string }; sdp: RTCSessionDescriptionInit }
  | { type: 'ice-candidate'; sender: { participant_id: string }; candidate: RTCIceCandidateInit }
  | { type: 'chat'; sender: { participant_id: string; participant_name: string }; message: string }
  | { type: 'error'; message: string };

const rtcConfig: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function VideoInterface({
  roomId,
  participantId,
  participantName,
  participantRole,
  onLeave,
}: VideoInterfaceProps) {
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [connectionLabel, setConnectionLabel] = useState('Connexion...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [remoteParticipantName, setRemoteParticipantName] = useState('Participant');
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ from: string; message: string }>>([]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream>(new MediaStream());
  const wsRef = useRef<WebSocket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const remoteParticipantIdRef = useRef<string | null>(null);

  const wsUrl = useMemo(() => {
    const qs = new URLSearchParams({
      participant_id: participantId,
      participant_name: participantName,
      role: participantRole,
    });
    return `${getTeleconsultationWsBaseUrl()}/ws/teleconsultation/${roomId}?${qs.toString()}`;
  }, [participantId, participantName, participantRole, roomId]);

  const sendSignal = (payload: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify(payload));
  };

  const cleanupPeer = () => {
    peerRef.current?.close();
    peerRef.current = null;
    remoteStreamRef.current = new MediaStream();
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setRemoteConnected(false);
    setConnectionLabel('En attente du patient...');
  };

  const createPeerConnection = (targetId: string) => {
    if (peerRef.current) return peerRef.current;
    const pc = new RTCPeerConnection(rtcConfig);
    peerRef.current = pc;

    const localStream = localStreamRef.current;
    if (localStream) {
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
    }

    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      sendSignal({
        type: 'ice-candidate',
        target: targetId,
        candidate: event.candidate.toJSON(),
      });
    };

    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remoteStreamRef.current.addTrack(track);
      });
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStreamRef.current;
      setRemoteConnected(true);
      setConnectionLabel('Connecté');
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'failed' || state === 'disconnected') {
        setErrorMessage('Connexion instable ou interrompue.');
      }
      if (state === 'connected') {
        setErrorMessage(null);
      }
    };
    return pc;
  };

  const shouldOffer = (remoteId: string) => participantId.localeCompare(remoteId) > 0;

  const startOfferFlow = async (remoteId: string) => {
    const pc = createPeerConnection(remoteId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    sendSignal({ type: 'offer', target: remoteId, sdp: offer });
  };

  useEffect(() => {
    let active = true;

    const initializeMediaAndSocket = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (!active) return;
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      } catch {
        setErrorMessage("Accès caméra/micro refusé. Autorise les permissions pour démarrer.");
        setConnectionLabel('Permissions requises');
        return;
      }

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      setConnectionLabel('Connexion signalisation...');

      ws.onopen = () => {
        setConnectionLabel('En attente du patient...');
      };

      ws.onmessage = async (event) => {
        const msg: SignalMessage = JSON.parse(event.data);
        if (msg.type === 'error') {
          setErrorMessage(msg.message);
          return;
        }

        if (msg.type === 'room-state') {
          const peer = msg.peers[0];
          if (peer) {
            remoteParticipantIdRef.current = peer.participant_id;
            setRemoteParticipantName(peer.participant_name);
            createPeerConnection(peer.participant_id);
            if (shouldOffer(peer.participant_id)) {
              await startOfferFlow(peer.participant_id);
            }
          }
          return;
        }

        if (msg.type === 'peer-joined') {
          const remoteId = msg.participant.participant_id;
          remoteParticipantIdRef.current = remoteId;
          setRemoteParticipantName(msg.participant.participant_name);
          createPeerConnection(remoteId);
          if (shouldOffer(remoteId)) {
            await startOfferFlow(remoteId);
          }
          return;
        }

        if (msg.type === 'offer') {
          const remoteId = msg.sender.participant_id;
          remoteParticipantIdRef.current = remoteId;
          const pc = createPeerConnection(remoteId);
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal({ type: 'answer', target: remoteId, sdp: answer });
          return;
        }

        if (msg.type === 'answer') {
          const pc = peerRef.current;
          if (pc) await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          return;
        }

        if (msg.type === 'ice-candidate') {
          const pc = peerRef.current;
          if (pc && msg.candidate) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
            } catch {
              setErrorMessage("Erreur pendant l'échange réseau (ICE).");
            }
          }
          return;
        }

        if (msg.type === 'chat') {
          setChatMessages((prev) => [...prev, { from: msg.sender.participant_name, message: msg.message }]);
          return;
        }

        if (msg.type === 'peer-left') {
          cleanupPeer();
          setErrorMessage('Le patient a quitté la consultation.');
        }
      };

      ws.onerror = () => setErrorMessage('Connexion WebSocket impossible.');
      ws.onclose = () => setConnectionLabel('Signalisation fermée');
    };

    void initializeMediaAndSocket();

    return () => {
      active = false;
      wsRef.current?.close();
      cleanupPeer();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      displayStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [wsUrl]);

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micOn;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = next;
    });
    setMicOn(next);
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !cameraOn;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = next;
    });
    setCameraOn(next);
  };

  const toggleScreenShare = async () => {
    const pc = peerRef.current;
    if (!pc || !localStreamRef.current) return;

    const videoSender = pc.getSenders().find((sender) => sender.track?.kind === 'video');
    if (!videoSender) return;

    if (screenSharing) {
      const cameraTrack = localStreamRef.current.getVideoTracks()[0];
      if (cameraTrack) {
        await videoSender.replaceTrack(cameraTrack);
      }
      displayStreamRef.current?.getTracks().forEach((track) => track.stop());
      displayStreamRef.current = null;
      setScreenSharing(false);
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const displayTrack = displayStream.getVideoTracks()[0];
      await videoSender.replaceTrack(displayTrack);
      displayStreamRef.current = displayStream;
      setScreenSharing(true);
      displayTrack.onended = async () => {
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
        if (cameraTrack) await videoSender.replaceTrack(cameraTrack);
        setScreenSharing(false);
      };
    } catch {
      setErrorMessage("Partage d'écran annulé ou refusé.");
    }
  };

  const sendChatMessage = (e: FormEvent) => {
    e.preventDefault();
    const message = chatDraft.trim();
    const target = remoteParticipantIdRef.current;
    if (!message || !target) return;
    sendSignal({ type: 'chat', target, message });
    setChatMessages((prev) => [...prev, { from: 'Moi', message }]);
    setChatDraft('');
  };

  return (
    <div className="relative flex h-full min-h-[420px] flex-col overflow-hidden rounded-xl bg-gray-800">
      <div className="relative flex flex-1 items-center justify-center">
        {remoteConnected ? (
          <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <UserCircle2 className="h-20 w-20 text-gray-400" />
            <p className="text-lg font-semibold text-white">{remoteParticipantName}</p>
            <p className="text-sm text-gray-300">{connectionLabel}</p>
          </div>
        )}

        {errorMessage && (
          <div className="absolute left-4 top-4 rounded-lg bg-red-500/90 px-3 py-2 text-xs text-white">
            {errorMessage}
          </div>
        )}

        <div className="absolute right-4 top-4 rounded-lg bg-black/55 px-3 py-1.5 text-xs text-white">
          Salle: {roomId}
        </div>

        <div className="absolute bottom-4 right-4 overflow-hidden rounded-xl border-2 border-gray-700 shadow-xl">
          <video
            ref={localVideoRef}
            muted
            autoPlay
            playsInline
            className="h-[140px] w-[200px] bg-gray-700 object-cover"
          />
          <div className="absolute bottom-0 left-0 right-0 bg-black/55 px-2 py-1 text-xs text-white">
            {participantRole === 'doctor' ? 'Votre caméra (médecin)' : 'Votre caméra (patient)'}
          </div>
        </div>

        {chatOpen && (
          <div className="absolute bottom-20 right-4 flex h-[320px] w-[320px] flex-col overflow-hidden rounded-xl border border-gray-700 bg-[#14171f] shadow-2xl">
            <div className="border-b border-gray-700 px-3 py-2 text-sm font-semibold text-white">Chat consultation</div>
            <div className="flex-1 space-y-2 overflow-y-auto px-3 py-2">
              {chatMessages.map((item, idx) => (
                <div key={`${item.from}-${idx}`} className="rounded-lg bg-gray-700 px-2 py-1.5 text-xs text-white">
                  <span className="font-semibold">{item.from}:</span> {item.message}
                </div>
              ))}
              {chatMessages.length === 0 && (
                <p className="text-xs text-gray-300">Aucun message.</p>
              )}
            </div>
            <form onSubmit={sendChatMessage} className="flex gap-2 border-t border-gray-700 p-2">
              <input
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Écrire..."
                className="h-9 flex-1 rounded-lg border border-gray-600 bg-[#1d2230] px-2 text-xs text-white outline-none"
              />
              <Button size="icon" type="submit" className="h-9 w-9 bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
                <SendHorizontal className="h-4 w-4" />
              </Button>
            </form>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-4 border-t border-gray-700 bg-gray-900/90 px-6 py-4">
        <button
          onClick={toggleMic}
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-full transition-all hover:bg-gray-700',
            micOn ? 'text-white' : 'bg-danger-500/20 text-danger-400'
          )}
          title={micOn ? 'Couper le micro' : 'Activer le micro'}
        >
          {micOn ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
        </button>

        <button
          onClick={toggleCamera}
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-full transition-all hover:bg-gray-700',
            cameraOn ? 'text-white' : 'bg-danger-500/20 text-danger-400'
          )}
          title={cameraOn ? 'Couper la caméra' : 'Activer la caméra'}
        >
          {cameraOn ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
        </button>

        <button
          onClick={() => void toggleScreenShare()}
          className="flex h-12 w-12 items-center justify-center rounded-full text-white transition-all hover:bg-gray-700"
          title={screenSharing ? "Arrêter le partage d'écran" : "Partager l'écran"}
        >
          <Monitor className="h-6 w-6" />
        </button>

        <button
          onClick={() => setChatOpen((prev) => !prev)}
          className="flex h-12 w-12 items-center justify-center rounded-full text-white transition-all hover:bg-gray-700"
          title="Chat"
        >
          <MessageSquare className="h-6 w-6" />
        </button>

        <button
          onClick={onLeave}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-500 text-white transition-all hover:bg-danger-600 hover:scale-110"
          title="Terminer l'appel"
        >
          <PhoneOff className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
