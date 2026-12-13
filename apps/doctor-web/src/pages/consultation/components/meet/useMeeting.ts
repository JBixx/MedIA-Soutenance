import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchIceConfig, getTeleconsultationWsBaseUrl } from '@/services/api/teleconsultation';
import { ensureFreshAccessToken } from '@/services/api/client';

export interface ParticipantState {
  mic: boolean;
  cam: boolean;
  hand: boolean;
  screen: boolean;
}

export interface MeetParticipant {
  participant_id: string;
  participant_name: string;
  role: string;
  is_host: boolean;
  state: ParticipantState;
}

export interface RemotePeer extends MeetParticipant {
  stream: MediaStream | null;
  connection: RTCPeerConnectionState | 'new';
}

export interface ChatEntry {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  at: string;
  mine: boolean;
}

export interface ReactionEntry {
  id: string;
  emoji: string;
  name: string;
}

export interface MeetEvent {
  id: string;
  kind: 'join' | 'leave' | 'knock' | 'hand' | 'info';
  text: string;
  participantId?: string;
}

export type MeetPhase = 'idle' | 'connecting' | 'waiting' | 'in-call' | 'reconnecting' | 'denied' | 'error';

export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '👏', '🎉', '🙏'] as const;

const DEFAULT_RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

const MAX_RECONNECT = 5;
/** Redémarrages ICE tentés par l'appelant quand une connexion pair-à-pair échoue. */
const MAX_ICE_RESTARTS = 2;
/** Au-delà, une connexion restée « en cours » est signalée comme bloquée par le réseau. */
const ICE_STALL_MS = 15000;

interface Options {
  roomId: string;
  /** Nom affiché (utilisé pour les invités ; le nom des hôtes vient du serveur). */
  displayName: string;
  /** Identifiant stable d'un invité (ignoré pour un compte authentifié). */
  guestId: string;
  /** true : compte connecté (jeton envoyé) ; false : invité soumis à la salle d'attente. */
  authenticated: boolean;
  /** Lecture de l'état local au moment où une connexion pair-à-pair est créée. */
  getLocalStream: () => MediaStream | null;
  getOutgoingVideoTrack: () => MediaStreamTrack | null;
  getLocalState: () => ParticipantState;
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

/**
 * Salle de visio de groupe en maillage (une RTCPeerConnection par participant distant).
 * Règle anti-collision : seul le nouvel arrivant envoie les offres aux participants déjà présents.
 */
export function useMeeting({
  roomId,
  displayName,
  guestId,
  authenticated,
  getLocalStream,
  getOutgoingVideoTrack,
  getLocalState,
}: Options) {
  const [phase, setPhase] = useState<MeetPhase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [self, setSelf] = useState<MeetParticipant | null>(null);
  const [peers, setPeers] = useState<RemotePeer[]>([]);
  const [waiting, setWaiting] = useState<MeetParticipant[]>([]);
  const [hostPresent, setHostPresent] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [reactions, setReactions] = useState<ReactionEntry[]>([]);
  const [events, setEvents] = useState<MeetEvent[]>([]);

  const [relayAvailable, setRelayAvailable] = useState(true);

  const wsRef = useRef<WebSocket | null>(null);
  const rtcConfigRef = useRef<RTCConfiguration>(DEFAULT_RTC_CONFIG);
  const iceRestartsRef = useRef(new Map<string, number>());
  const stallTimersRef = useRef(new Map<string, number>());
  const pcsRef = useRef(new Map<string, RTCPeerConnection>());
  const pendingIceRef = useRef(new Map<string, RTCIceCandidateInit[]>());
  const selfIdRef = useRef<string | null>(null);
  const peersMetaRef = useRef(new Map<string, MeetParticipant>());
  const wantedRef = useRef(false);
  const reconnectRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const optionsRef = useRef({ getLocalStream, getOutgoingVideoTrack, getLocalState, displayName, guestId, authenticated });
  optionsRef.current = { getLocalStream, getOutgoingVideoTrack, getLocalState, displayName, guestId, authenticated };

  const pushEvent = useCallback((event: Omit<MeetEvent, 'id'>) => {
    const entry = { ...event, id: uid() };
    setEvents((prev) => [...prev.slice(-4), entry]);
    window.setTimeout(() => setEvents((prev) => prev.filter((e) => e.id !== entry.id)), event.kind === 'knock' ? 15000 : 5000);
  }, []);

  const send = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
  }, []);

  const updatePeer = useCallback((id: string, patch: Partial<RemotePeer>) => {
    setPeers((prev) => prev.map((p) => (p.participant_id === id ? { ...p, ...patch } : p)));
  }, []);

  const upsertPeer = useCallback((meta: MeetParticipant) => {
    peersMetaRef.current.set(meta.participant_id, meta);
    setPeers((prev) => {
      const existing = prev.find((p) => p.participant_id === meta.participant_id);
      if (existing) return prev.map((p) => (p.participant_id === meta.participant_id ? { ...p, ...meta } : p));
      return [...prev, { ...meta, stream: null, connection: 'new' }];
    });
  }, []);

  const closePeer = useCallback((id: string) => {
    const timer = stallTimersRef.current.get(id);
    if (timer) window.clearTimeout(timer);
    stallTimersRef.current.delete(id);
    pcsRef.current.get(id)?.close();
    pcsRef.current.delete(id);
    pendingIceRef.current.delete(id);
  }, []);

  const removePeer = useCallback(
    (id: string) => {
      closePeer(id);
      peersMetaRef.current.delete(id);
      setPeers((prev) => prev.filter((p) => p.participant_id !== id));
    },
    [closePeer]
  );

  /**
   * Pistes locales envoyées sur une connexion. Les deux canaux (audio, vidéo) sont toujours négociés
   * en « sendrecv » : une caméra activée plus tard, un changement de périphérique ou un partage d'écran
   * passent par replaceTrack, sans renégociation (auparavant la vidéo pouvait ne jamais être envoyée).
   */
  const attachLocalTracks = useCallback(async (pc: RTCPeerConnection) => {
    const local = optionsRef.current.getLocalStream();
    const tracks: Record<'audio' | 'video', MediaStreamTrack | null> = {
      audio: local?.getAudioTracks()[0] ?? null,
      video: optionsRef.current.getOutgoingVideoTrack(),
    };
    for (const kind of ['audio', 'video'] as const) {
      let transceiver = pc.getTransceivers().find((t) => t.receiver.track.kind === kind && t.currentDirection !== 'stopped');
      if (!transceiver) transceiver = pc.addTransceiver(kind, { direction: 'sendrecv', streams: local ? [local] : [] });
      transceiver.direction = 'sendrecv';
      if (local) transceiver.sender.setStreams?.(local);
      if (transceiver.sender.track !== tracks[kind]) await transceiver.sender.replaceTrack(tracks[kind]);
    }
  }, []);

  const createPeer = useCallback(
    (remoteId: string, asOfferer: boolean) => {
      closePeer(remoteId);
      const pc = new RTCPeerConnection(rtcConfigRef.current);
      pcsRef.current.set(remoteId, pc);
      const remoteStream = new MediaStream();

      pc.onicecandidate = (event) => {
        if (event.candidate) send({ type: 'ice-candidate', target: remoteId, candidate: event.candidate.toJSON() });
      };
      pc.ontrack = (event) => {
        const incoming = event.streams[0]?.getTracks() ?? [event.track];
        incoming.forEach((track) => {
          if (!remoteStream.getTracks().some((t) => t.id === track.id)) remoteStream.addTrack(track);
        });
        updatePeer(remoteId, { stream: remoteStream });
      };

      // Connexion jamais établie (réseau qui bloque l'UDP, pas de relais TURN) : on le signale.
      const stall = window.setTimeout(() => {
        if (pcsRef.current.get(remoteId) === pc && pc.connectionState !== 'connected') {
          updatePeer(remoteId, { connection: 'failed' });
        }
      }, ICE_STALL_MS);
      stallTimersRef.current.set(remoteId, stall);

      pc.onconnectionstatechange = () => {
        if (pcsRef.current.get(remoteId) !== pc) return;
        updatePeer(remoteId, { connection: pc.connectionState });
        if (pc.connectionState === 'connected') {
          window.clearTimeout(stall);
          iceRestartsRef.current.delete(remoteId);
        }
        // L'appelant relance la négociation ICE (autres chemins réseau, relais TURN…).
        if (pc.connectionState === 'failed' && asOfferer) {
          const attempts = iceRestartsRef.current.get(remoteId) ?? 0;
          if (attempts < MAX_ICE_RESTARTS) {
            iceRestartsRef.current.set(remoteId, attempts + 1);
            void (async () => {
              try {
                pc.restartIce();
                const offer = await pc.createOffer({ iceRestart: true });
                await pc.setLocalDescription(offer);
                send({ type: 'offer', target: remoteId, sdp: pc.localDescription });
              } catch {
                /* la connexion reste signalée comme perdue */
              }
            })();
          }
        }
      };
      return pc;
    },
    [closePeer, send, updatePeer]
  );

  const flushIce = async (remoteId: string, pc: RTCPeerConnection) => {
    const queued = pendingIceRef.current.get(remoteId) ?? [];
    pendingIceRef.current.delete(remoteId);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(candidate);
      } catch {
        /* candidat obsolète */
      }
    }
  };

  const callPeer = useCallback(
    async (remoteId: string) => {
      const pc = createPeer(remoteId, true);
      try {
        await attachLocalTracks(pc);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        send({ type: 'offer', target: remoteId, sdp: pc.localDescription });
      } catch {
        updatePeer(remoteId, { connection: 'failed' });
      }
    },
    [attachLocalTracks, createPeer, send, updatePeer]
  );

  const resetPeers = useCallback(() => {
    pcsRef.current.forEach((pc) => pc.close());
    pcsRef.current.clear();
    pendingIceRef.current.clear();
    peersMetaRef.current.clear();
    setPeers([]);
  }, []);

  const handleMessage = useCallback(
    async (raw: string) => {
      // Message JSON du serveur de signalisation : sa forme dépend de `msg.type` (aiguillé ci-dessous).
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let msg: Record<string, any>;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      switch (msg.type) {
        case 'waiting':
          selfIdRef.current = msg.self.participant_id;
          setSelf(msg.self);
          setHostPresent(Boolean(msg.host_present));
          setPhase('waiting');
          return;
        case 'room-state': {
          selfIdRef.current = msg.self.participant_id;
          setSelf(msg.self);
          setWaiting(msg.waiting ?? []);
          setPhase('in-call');
          setError(null);
          reconnectRef.current = 0;
          resetPeers();
          const list = (msg.peers ?? []) as MeetParticipant[];
          list.forEach(upsertPeer);
          // Nouvel arrivant : c'est à nous d'appeler chacun des participants présents.
          for (const peer of list) await callPeer(peer.participant_id);
          return;
        }
        case 'peer-joined':
          upsertPeer(msg.participant);
          pushEvent({ kind: 'join', text: `${msg.participant.participant_name} a rejoint la réunion` });
          return;
        case 'peer-left': {
          const name = peersMetaRef.current.get(msg.participant_id)?.participant_name;
          removePeer(msg.participant_id);
          if (name) pushEvent({ kind: 'leave', text: `${name} a quitté la réunion` });
          return;
        }
        case 'peer-state': {
          const previous = peersMetaRef.current.get(msg.participant_id);
          if (previous) {
            const next = { ...previous, state: msg.state };
            peersMetaRef.current.set(msg.participant_id, next);
            if (msg.state.hand && !previous.state.hand) {
              pushEvent({ kind: 'hand', text: `${previous.participant_name} lève la main ✋` });
            }
          }
          updatePeer(msg.participant_id, { state: msg.state });
          return;
        }
        case 'offer': {
          const remoteId = msg.sender.participant_id;
          // Offre de redémarrage ICE sur une session existante : on la garde.
          const existing = pcsRef.current.get(remoteId);
          const restart = Boolean(existing && existing.signalingState === 'stable' && existing.remoteDescription);
          // Sinon, toute offre ouvre une nouvelle session avec ce participant (arrivée ou reconnexion).
          const pc = restart && existing ? existing : createPeer(remoteId, false);
          try {
            await pc.setRemoteDescription(msg.sdp);
            await attachLocalTracks(pc);
            await flushIce(remoteId, pc);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            send({ type: 'answer', target: remoteId, sdp: pc.localDescription });
          } catch {
            updatePeer(remoteId, { connection: 'failed' });
          }
          return;
        }
        case 'answer': {
          const remoteId = msg.sender.participant_id;
          const pc = pcsRef.current.get(remoteId);
          if (!pc || pc.signalingState !== 'have-local-offer') return;
          try {
            await pc.setRemoteDescription(msg.sdp);
            await flushIce(remoteId, pc);
          } catch {
            updatePeer(remoteId, { connection: 'failed' });
          }
          return;
        }
        case 'ice-candidate': {
          const remoteId = msg.sender.participant_id;
          const pc = pcsRef.current.get(remoteId);
          if (!msg.candidate) return;
          if (!pc || !pc.remoteDescription) {
            const queue = pendingIceRef.current.get(remoteId) ?? [];
            queue.push(msg.candidate);
            pendingIceRef.current.set(remoteId, queue);
            return;
          }
          try {
            await pc.addIceCandidate(msg.candidate);
          } catch {
            /* candidat obsolète */
          }
          return;
        }
        case 'hangup':
          closePeer(msg.sender.participant_id);
          return;
        case 'chat':
          setMessages((prev) => [
            ...prev,
            {
              id: msg.id,
              senderId: msg.sender.participant_id,
              senderName: msg.sender.participant_name,
              text: msg.message,
              at: msg.sent_at,
              mine: false,
            },
          ]);
          return;
        case 'reaction': {
          const entry = { id: uid(), emoji: msg.emoji, name: msg.sender.participant_name };
          setReactions((prev) => [...prev.slice(-12), entry]);
          window.setTimeout(() => setReactions((prev) => prev.filter((r) => r.id !== entry.id)), 4000);
          return;
        }
        case 'waiting-list':
          setWaiting(msg.waiting ?? []);
          if (msg.knocking) {
            pushEvent({
              kind: 'knock',
              text: `${msg.knocking.participant_name} demande à participer`,
              participantId: msg.knocking.participant_id,
            });
          }
          return;
        case 'denied':
          wantedRef.current = false;
          setError(msg.message || 'Votre demande a été refusée.');
          setPhase('denied');
          return;
        case 'error':
          if (msg.fatal) {
            wantedRef.current = false;
            setError(msg.message);
            setPhase('error');
          } else {
            pushEvent({ kind: 'info', text: msg.message });
          }
          return;
        default:
      }
    },
    [attachLocalTracks, callPeer, closePeer, createPeer, pushEvent, removePeer, resetPeers, send, updatePeer, upsertPeer]
  );

  const connect = useCallback(() => {
    const ws = new WebSocket(`${getTeleconsultationWsBaseUrl()}/ws/teleconsultation/${encodeURIComponent(roomId)}`);
    wsRef.current = ws;
    ws.onopen = async () => {
      const opts = optionsRef.current;
      // Jeton renouvelé si besoin : une réunion peut démarrer longtemps après la connexion.
      const token = opts.authenticated ? await ensureFreshAccessToken() : null;
      if (ws.readyState !== WebSocket.OPEN) return;
      const state = opts.getLocalState();
      ws.send(
        JSON.stringify({
          type: 'hello',
          token: token || undefined,
          participant_id: opts.guestId,
          participant_name: opts.displayName,
          state: { mic: state.mic, cam: state.cam },
        })
      );
    };
    ws.onmessage = (event) => void handleMessage(event.data);
    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      resetPeers();
      if (!wantedRef.current) return;
      if (reconnectRef.current >= MAX_RECONNECT) {
        setError('Connexion à la salle perdue. Vérifiez votre réseau puis réessayez.');
        setPhase('error');
        return;
      }
      reconnectRef.current += 1;
      setPhase('reconnecting');
      reconnectTimerRef.current = window.setTimeout(connect, 1500 * reconnectRef.current);
    };
  }, [handleMessage, resetPeers, roomId]);

  const join = useCallback(() => {
    wantedRef.current = true;
    reconnectRef.current = 0;
    setError(null);
    setPhase('connecting');
    // Serveurs STUN/TURN fournis par l'API (relais TURN si configuré), puis connexion à la salle.
    void fetchIceConfig().then((config) => {
      if (config) {
        rtcConfigRef.current = { iceServers: config.ice_servers };
        setRelayAvailable(config.relay);
      }
      if (wantedRef.current && !wsRef.current) connect();
    });
  }, [connect]);

  const leave = useCallback(() => {
    wantedRef.current = false;
    if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
    const ws = wsRef.current;
    wsRef.current = null;
    ws?.close();
    resetPeers();
    setPhase('idle');
  }, [resetPeers]);

  useEffect(() => leave, [leave]);

  /** Remplace la piste vidéo envoyée à tous les participants (changement de caméra, partage d'écran). */
  const replaceTrack = useCallback((kind: 'audio' | 'video', track: MediaStreamTrack | null) => {
    pcsRef.current.forEach((pc) => {
      const sender = pc.getTransceivers().find((t) => t.receiver.track.kind === kind && t.currentDirection !== 'stopped')?.sender;
      if (sender) void sender.replaceTrack(track).catch(() => undefined);
    });
  }, []);

  const sendChat = useCallback(
    (text: string) => {
      const clean = text.trim().slice(0, 2000);
      if (!clean) return;
      send({ type: 'chat', message: clean });
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          senderId: selfIdRef.current ?? 'me',
          senderName: 'Vous',
          text: clean,
          at: new Date().toISOString(),
          mine: true,
        },
      ]);
    },
    [send]
  );

  const sendReaction = useCallback(
    (emoji: string) => {
      send({ type: 'reaction', emoji });
      const entry = { id: uid(), emoji, name: 'Vous' };
      setReactions((prev) => [...prev.slice(-12), entry]);
      window.setTimeout(() => setReactions((prev) => prev.filter((r) => r.id !== entry.id)), 4000);
    },
    [send]
  );

  const publishState = useCallback(
    (state: Partial<ParticipantState>) => {
      send({ type: 'media-state', state });
      setSelf((s) => (s ? { ...s, state: { ...s.state, ...state } } : s));
    },
    [send]
  );

  const admit = useCallback((id: string) => send({ type: 'admit', target: id }), [send]);
  const deny = useCallback((id: string) => send({ type: 'deny', target: id }), [send]);
  const admitAll = useCallback(() => send({ type: 'admit-all' }), [send]);
  const dismissEvent = useCallback((id: string) => setEvents((prev) => prev.filter((e) => e.id !== id)), []);

  return {
    phase,
    error,
    relayAvailable,
    self,
    peers,
    waiting,
    hostPresent,
    messages,
    reactions,
    events,
    join,
    leave,
    replaceTrack,
    sendChat,
    sendReaction,
    publishState,
    admit,
    deny,
    admitAll,
    dismissEvent,
  };
}
