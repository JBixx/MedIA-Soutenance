import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  StatusBar,
  Platform,
  PermissionsAndroid,
  TextInput,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useUserStore } from '../../store/userStore';
import {
  mediaDevices,
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  RTCView,
  MediaStream,
} from 'react-native-webrtc';
import { getTeleconsultationWsBaseUrl } from '../../services/api/mobile';
import { useAppointmentStore } from '../../store/appointmentStore';

type RouteParams = {
  VideoConsultation: { appointmentId: string; doctorName: string; roomId?: string };
};

type SignalMessage =
  | { type: 'room-state'; peers: Array<{ participant_id: string; participant_name: string }> }
  | { type: 'peer-joined'; participant: { participant_id: string; participant_name: string } }
  | { type: 'peer-left'; participant_id: string }
  | { type: 'offer'; sender: { participant_id: string }; sdp: RTCSessionDescriptionInit }
  | { type: 'answer'; sender: { participant_id: string }; sdp: RTCSessionDescriptionInit }
  | { type: 'ice-candidate'; sender: { participant_id: string }; candidate: RTCIceCandidateInit }
  | { type: 'error'; message: string };

const rtcConfig: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export default function VideoConsultationScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RouteParams, 'VideoConsultation'>>();
  const insets = useSafeAreaInsets();
  const user = useUserStore((s) => s.user);
  const attachRoomToAppointment = useAppointmentStore((s) => s.attachRoomToAppointment);
  const [roomId, setRoomId] = useState(route.params?.roomId || '');
  const [draftRoomId, setDraftRoomId] = useState(route.params?.roomId || '');
  const doctorName = route.params?.doctorName || 'Médecin';

  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionLabel, setConnectionLabel] = useState('En attente de connexion...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showRoomModal, setShowRoomModal] = useState(!route.params?.roomId);
  const [showEndModal, setShowEndModal] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream>(new MediaStream());
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const peerRef = useRef<any>(null);
  const remoteParticipantIdRef = useRef<string | null>(null);
  const participantId = useMemo(() => user.id || `patient-${Date.now()}`, [user.id]);
  const participantName = useMemo(() => user.fullName || 'Patient', [user.fullName]);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600).toString().padStart(2, '0');
    const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${h}:${m}:${sec}`;
  };

  const sendSignal = (payload: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify(payload));
  };

  const cleanupPeer = () => {
    peerRef.current?.close();
    peerRef.current = null;
    remoteStreamRef.current = new MediaStream();
    setRemoteStream(null);
    setIsConnected(false);
  };

  const createPeerConnection = (targetId: string) => {
    if (peerRef.current) return peerRef.current;
    const pc: any = new RTCPeerConnection(rtcConfig);
    peerRef.current = pc;
    const local = localStreamRef.current;
    if (local) {
      local.getTracks().forEach((track) => pc.addTrack(track, local));
    }

    pc.onicecandidate = (event: any) => {
      if (!event.candidate) return;
      sendSignal({ type: 'ice-candidate', target: targetId, candidate: event.candidate.toJSON() });
    };

    pc.ontrack = (event: any) => {
      event.streams[0].getTracks().forEach((track: any) => {
        remoteStreamRef.current.addTrack(track);
      });
      setRemoteStream(remoteStreamRef.current);
      setIsConnected(true);
      setConnectionLabel('Médecin connecté');
      setErrorMessage(null);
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

  const requestPermissions = async () => {
    if (Platform.OS !== 'android') return true;
    const camera = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
    const mic = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    return camera === PermissionsAndroid.RESULTS.GRANTED && mic === PermissionsAndroid.RESULTS.GRANTED;
  };

  useEffect(() => {
    if (!roomId) return;
    let active = true;

    const startSession = async () => {
      const allowed = await requestPermissions();
      if (!allowed) {
        setErrorMessage('Permissions caméra/micro requises.');
        return;
      }

      try {
        const stream = await mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: 'user' },
        });
        if (!active) return;
        localStreamRef.current = stream;
        setLocalStream(stream);
      } catch {
        setErrorMessage('Impossible d’accéder à la caméra/micro.');
        return;
      }

      const qs = new URLSearchParams({
        participant_id: participantId,
        participant_name: participantName,
        role: 'patient',
      });
      const ws = new WebSocket(
        `${getTeleconsultationWsBaseUrl()}/ws/teleconsultation/${roomId}?${qs.toString()}`
      );
      wsRef.current = ws;
      setConnectionLabel('Connexion à la salle...');

      ws.onopen = () => setConnectionLabel('En attente du médecin...');
      ws.onerror = () => setErrorMessage('Connexion WebSocket impossible.');
      ws.onclose = () => setConnectionLabel('Connexion fermée');

      ws.onmessage = async (event) => {
        const msg: SignalMessage = JSON.parse(event.data);
        if (msg.type === 'error') {
          setErrorMessage(msg.message);
          return;
        }
        if (msg.type === 'room-state') {
          const peer = msg.peers[0];
          if (!peer) return;
          remoteParticipantIdRef.current = peer.participant_id;
          createPeerConnection(peer.participant_id);
          if (shouldOffer(peer.participant_id)) {
            await startOfferFlow(peer.participant_id);
          }
          return;
        }
        if (msg.type === 'peer-joined') {
          const id = msg.participant.participant_id;
          remoteParticipantIdRef.current = id;
          createPeerConnection(id);
          if (shouldOffer(id)) {
            await startOfferFlow(id);
          }
          return;
        }
        if (msg.type === 'offer') {
          const senderId = msg.sender.participant_id;
          remoteParticipantIdRef.current = senderId;
          const pc = createPeerConnection(senderId);
          const remoteDescription = new RTCSessionDescription({
            type: msg.sdp.type,
            sdp: msg.sdp.sdp || '',
          });
          await pc.setRemoteDescription(remoteDescription);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal({ type: 'answer', target: senderId, sdp: answer });
          return;
        }
        if (msg.type === 'answer') {
          const pc = peerRef.current;
          if (!pc) return;
          const remoteDescription = new RTCSessionDescription({
            type: msg.sdp.type,
            sdp: msg.sdp.sdp || '',
          });
          await pc.setRemoteDescription(remoteDescription);
          return;
        }
        if (msg.type === 'ice-candidate') {
          const pc = peerRef.current;
          if (!pc) return;
          try {
            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          } catch {
            setErrorMessage('Erreur ICE pendant la connexion.');
          }
          return;
        }
        if (msg.type === 'peer-left') {
          cleanupPeer();
          setConnectionLabel('Le médecin a quitté la salle.');
        }
      };
    };

    void startSession();

    return () => {
      active = false;
      wsRef.current?.close();
      cleanupPeer();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
    };
  }, [participantId, participantName, roomId]);

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setIsMuted(next);
  };

  const toggleVideo = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !isVideoOff;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !next;
    });
    setIsVideoOff(next);
  };

  const confirmEnd = () => {
    setShowEndModal(false);
    wsRef.current?.close();
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Full-screen remote video */}
      <View style={styles.fullVideo}>
        {remoteStream ? (
          <RTCView streamURL={remoteStream.toURL()} style={styles.fullVideo} objectFit="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Feather name="video-off" size={46} color="#D1D5DB" />
            <Text style={styles.waitingText}>{connectionLabel}</Text>
            {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
          </View>
        )}
      </View>

      {/* Top overlay - doctor info */}
      <LinearGradient colors={['rgba(0,0,0,0.5)', 'transparent']} style={[styles.topOverlay, { paddingTop: Platform.OS === 'ios' ? insets.top + 8 : 36 }]}>
        <View style={styles.topInfo}>
          <View style={styles.topText}>
            <Text style={styles.topName}>{doctorName}</Text>
            <Text style={styles.topSpec}>
              {isConnected ? 'Consultation en direct' : 'Connexion en cours'}
            </Text>
          </View>
          <View style={styles.timerBadge}>
            <View style={styles.timerDot} />
            <Text style={styles.timerText}>{formatTime(elapsed)}</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Bottom controls */}
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={[styles.bottomOverlay, { paddingBottom: Platform.OS === 'ios' ? insets.bottom + 16 : 32 }]}>
        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.controlBtn} onPress={toggleVideo}>
            <Feather name={isVideoOff ? 'camera-off' : 'camera'} size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} onPress={toggleMic}>
            <Feather name={isMuted ? 'mic-off' : 'mic'} size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.endCallBtn} onPress={() => setShowEndModal(true)}>
            <Feather name="phone-off" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} onPress={() => setShowRoomModal(true)}>
            <Feather name="hash" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Local preview */}
      {localStream && (
        <View style={styles.localPreviewWrap}>
          <RTCView streamURL={localStream.toURL()} style={styles.localPreview} objectFit="cover" />
        </View>
      )}

      {/* End call modal */}
      <Modal visible={showEndModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Raccrocher ?</Text>
            <Text style={styles.modalDesc}>Etes-vous sur de vouloir terminer cette consultation ?</Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowEndModal(false)}>
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalEnd} onPress={confirmEnd}>
                <Text style={styles.modalEndText}>Raccrocher</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showRoomModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Code salle téléconsultation</Text>
            <Text style={styles.modalDesc}>
              Saisissez le code de salle reçu depuis l’interface médecin web.
            </Text>
            <TextInput
              style={styles.roomInput}
              value={draftRoomId}
              onChangeText={setDraftRoomId}
              autoCapitalize="none"
              placeholder="Ex: a1b2c3d4"
              placeholderTextColor="#9CA3AF"
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowRoomModal(false)}>
                <Text style={styles.modalCancelText}>Fermer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalEnd, !draftRoomId.trim() && styles.disabledBtn]}
                disabled={!draftRoomId.trim()}
                onPress={() => {
                  const nextRoom = draftRoomId.trim();
                  setRoomId(nextRoom);
                  attachRoomToAppointment(route.params.appointmentId, nextRoom);
                  setShowRoomModal(false);
                }}
              >
                <Text style={styles.modalEndText}>Rejoindre</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  fullVideo: { ...StyleSheet.absoluteFillObject },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1F2937' },
  waitingText: { marginTop: 12, color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  errorText: { marginTop: 8, color: '#FCA5A5', fontSize: 13, textAlign: 'center', paddingHorizontal: 24 },

  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 20, paddingBottom: 40 },
  topInfo: { flexDirection: 'row', alignItems: 'center' },
  topText: { flex: 1, marginLeft: 2 },
  topName: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  topSpec: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  timerBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  timerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444' },
  timerText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF', fontVariant: ['tabular-nums'] },

  bottomOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingTop: 60, alignItems: 'center' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  controlBtn: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  endCallBtn: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center',
    marginHorizontal: 4,
  },
  localPreviewWrap: {
    position: 'absolute',
    right: 14,
    top: Platform.OS === 'ios' ? 120 : 88,
    width: 108,
    height: 162,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  localPreview: {
    width: '100%',
    height: '100%',
  },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 28, width: '100%', maxWidth: 320 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827', textAlign: 'center', marginBottom: 8 },
  modalDesc: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalCancel: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#F3F4F6', alignItems: 'center' },
  modalCancelText: { fontSize: 15, fontWeight: '600', color: '#111827' },
  modalEnd: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#EF4444', alignItems: 'center' },
  modalEndText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  roomInput: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 2,
    marginBottom: 16,
    color: '#111827',
  },
  disabledBtn: {
    opacity: 0.5,
  },
});
