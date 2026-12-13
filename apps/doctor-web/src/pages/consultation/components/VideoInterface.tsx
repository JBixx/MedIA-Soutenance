import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Hand,
  Info,
  Loader2,
  FileText,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Settings,
  SmilePlus,
  UserCheck,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { publicJoinUrl } from '@/services/api/teleconsultation';
import { useLocalMedia } from './meet/useLocalMedia';
import { REACTION_EMOJIS, useMeeting, type ParticipantState } from './meet/useMeeting';
import { MeetTile } from './meet/MeetTile';
import { InviteBlock, MeetSidePanel, type PanelTab } from './meet/MeetSidePanel';

interface VideoInterfaceProps {
  roomId: string;
  /** Identifiant local (utilisé pour les invités ; un compte connecté est identifié par le serveur). */
  participantId: string;
  participantName: string;
  participantRole: 'doctor' | 'patient' | 'hospital';
  meetingTitle?: string;
  /** Invité sans compte : passe par la salle d'attente. Par défaut : compte connecté. */
  guest?: boolean;
  /** Demande liée : active la rédaction d'ordonnance pour le spécialiste. */
  appointmentId?: string;
  onLeave?: () => void;
}

const ROLE_LABEL = { doctor: 'Spécialiste', hospital: 'Établissement', patient: 'Invité' } as const;

function formatElapsed(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function gridColumns(count: number) {
  if (count <= 1) return 'grid-cols-1';
  if (count <= 4) return 'grid-cols-1 sm:grid-cols-2';
  return 'grid-cols-2 lg:grid-cols-3';
}

function ControlButton({
  label,
  active = true,
  danger,
  highlighted,
  onClick,
  children,
  badge,
  className,
  disabled,
}: {
  label: string;
  active?: boolean;
  danger?: boolean;
  highlighted?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  badge?: number | boolean;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={highlighted}
      title={label}
      className={cn(
        'relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 sm:h-12 sm:w-12',
        danger
          ? 'bg-[#ea4335] text-white hover:bg-[#d93025]'
          : !active
            ? 'bg-[#ea4335] text-white hover:bg-[#d93025]'
            : highlighted
              ? 'bg-[#8ab4f8] text-[#202124] hover:bg-[#aecbfa]'
              : 'bg-[#3c4043] text-white hover:bg-[#4a4e51]',
        className
      )}
    >
      {children}
      {badge ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#8ab4f8] px-1 text-[10px] font-semibold text-[#202124]">
          {typeof badge === 'number' ? (badge > 9 ? '9+' : badge) : ''}
        </span>
      ) : null}
    </button>
  );
}

export function VideoInterface({
  roomId,
  participantId,
  participantName,
  participantRole,
  meetingTitle = 'Téléconsultation',
  guest = false,
  appointmentId,
  onLeave,
}: VideoInterfaceProps) {
  const media = useLocalMedia();
  const [displayName, setDisplayName] = useState(participantName);
  const [hand, setHand] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [panel, setPanel] = useState<PanelTab | null>(null);
  const [showReactions, setShowReactions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [seenMessages, setSeenMessages] = useState(0);
  const [chatToast, setChatToast] = useState<{ id: string; name: string; text: string } | null>(null);
  const inviteUrl = useMemo(() => publicJoinUrl(roomId), [roomId]);
  const canPrescribe = participantRole === 'doctor' && !guest && Boolean(appointmentId);

  const mediaRef = useRef(media);
  mediaRef.current = media;
  const stateRef = useRef<ParticipantState>({ mic: true, cam: true, hand: false, screen: false });
  stateRef.current = { mic: media.micOn, cam: media.camOn, hand, screen: sharing };

  const getLocalStream = useCallback(() => mediaRef.current.stream, []);
  const getOutgoingVideoTrack = useCallback(
    () => mediaRef.current.screenStream?.getVideoTracks()[0] ?? mediaRef.current.stream?.getVideoTracks()[0] ?? null,
    []
  );
  const getLocalState = useCallback(() => stateRef.current, []);

  const meeting = useMeeting({
    roomId,
    displayName: displayName.trim() || 'Invité',
    guestId: participantId,
    authenticated: !guest,
    getLocalStream,
    getOutgoingVideoTrack,
    getLocalState,
  });
  const { phase, self, peers, publishState, replaceTrack } = meeting;
  const inCall = phase === 'in-call' || phase === 'reconnecting';
  const isHost = Boolean(self?.is_host);
  const selfName = self?.participant_name || displayName || participantName;

  // Diffuse l'état micro / caméra / main / partage aux autres participants.
  useEffect(() => {
    if (phase !== 'in-call') return;
    publishState({ mic: media.micOn, cam: media.camOn, hand, screen: sharing });
  }, [phase, media.micOn, media.camOn, hand, sharing, publishState]);

  useEffect(() => {
    if (!inCall) return undefined;
    const timer = window.setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [inCall]);

  // Chat : compteur de non-lus et aperçu quand le panneau est fermé.
  useEffect(() => {
    if (panel === 'chat') {
      setSeenMessages(meeting.messages.length);
      setChatToast(null);
      return;
    }
    const last = meeting.messages[meeting.messages.length - 1];
    if (last && !last.mine) {
      setChatToast({ id: last.id, name: last.senderName, text: last.text });
      const timer = window.setTimeout(() => setChatToast((t) => (t?.id === last.id ? null : t)), 5000);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [meeting.messages, panel]);
  const unreadChat = panel === 'chat' ? 0 : meeting.messages.filter((m) => !m.mine).length - meeting.messages.slice(0, seenMessages).filter((m) => !m.mine).length;

  // Un participant parti ne peut pas rester épinglé.
  useEffect(() => {
    if (pinnedId && pinnedId !== 'self' && !peers.some((p) => p.participant_id === pinnedId)) setPinnedId(null);
  }, [peers, pinnedId]);

  const toggleMic = useCallback(() => mediaRef.current.toggleMic(), []);
  const toggleCam = useCallback(() => mediaRef.current.toggleCam(), []);

  const stopSharing = useCallback(() => {
    const cameraTrack = mediaRef.current.stopScreenShare();
    replaceTrack('video', cameraTrack);
    setSharing(false);
  }, [replaceTrack]);

  const toggleShare = async () => {
    if (sharing) {
      stopSharing();
      return;
    }
    const track = await media.startScreenShare();
    if (!track) return;
    track.addEventListener('ended', stopSharing, { once: true });
    replaceTrack('video', track);
    setSharing(true);
  };

  const switchDevice = async (kind: 'audio' | 'video', deviceId: string) => {
    const track = await media.switchDevice(kind, deviceId);
    if (track && (kind === 'audio' || !sharing)) replaceTrack(kind, track);
  };

  const leave = () => {
    meeting.leave();
    media.stopAll();
    onLeave?.();
  };

  const join = (e?: FormEvent) => {
    e?.preventDefault();
    if (guest && !displayName.trim()) return;
    meeting.join();
  };

  // Raccourcis clavier façon Meet : Ctrl+D (micro), Ctrl+E (caméra).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === 'd') {
        event.preventDefault();
        toggleMic();
      } else if (key === 'e') {
        event.preventDefault();
        toggleCam();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMic, toggleCam]);

  const togglePanel = (tab: PanelTab) => setPanel((current) => (current === tab ? null : tab));

  /* ───────────── Écran d'accueil (avant d'entrer) ───────────── */
  if (phase === 'idle' || phase === 'connecting' || phase === 'waiting' || phase === 'denied' || phase === 'error') {
    const waitingRoom = phase === 'waiting';
    return (
      <div className="flex min-h-full w-full flex-col overflow-y-auto bg-white text-[#202124]">
        <header className="flex items-center justify-between px-5 py-4">
          <p className="text-lg font-medium text-[#3c4043]">
            MedIA <span className="text-[var(--primary)]">Meet</span>
          </p>
          <button
            type="button"
            onClick={leave}
            aria-label="Fermer"
            className="rounded-full p-2 text-[#5f6368] hover:bg-[#f1f3f4]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 pb-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-8">
          <div className="space-y-3">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#202124] shadow-lg">
              <MeetTile
                name={displayName || participantName}
                stream={media.stream}
                version={media.version}
                mic={media.micOn}
                cam={media.camOn}
                local
                mirror
                className="rounded-2xl"
              />
              {!media.ready && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-white/80">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Démarrage de la caméra…
                </div>
              )}
              <div className="absolute bottom-4 left-1/2 z-[3] flex -translate-x-1/2 gap-3">
                <ControlButton label={media.micOn ? 'Couper le micro (Ctrl+D)' : 'Activer le micro (Ctrl+D)'} active={media.micOn} onClick={toggleMic} disabled={!media.stream?.getAudioTracks().length}>
                  {media.micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </ControlButton>
                <ControlButton label={media.camOn ? 'Couper la caméra (Ctrl+E)' : 'Activer la caméra (Ctrl+E)'} active={media.camOn} onClick={toggleCam} disabled={!media.stream?.getVideoTracks().length}>
                  {media.camOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                </ControlButton>
                <ControlButton label="Paramètres audio et vidéo" onClick={() => setShowSettings(true)}>
                  <Settings className="h-5 w-5" />
                </ControlButton>
              </div>
            </div>
            {media.error && <p className="rounded-xl bg-[#fef7e0] px-3 py-2 text-sm text-[#b06000]">{media.error}</p>}
          </div>

          <div className="space-y-5 text-center lg:text-left">
            {waitingRoom ? (
              <>
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1a73e8] lg:mx-0" />
                <h1 className="text-2xl font-normal sm:text-3xl">Demande de participation envoyée</h1>
                <p className="text-sm text-[#5f6368]">
                  {meeting.hostPresent
                    ? 'Vous pourrez participer dès qu’un hôte vous aura admis.'
                    : 'L’hôte n’est pas encore arrivé. Vous serez admis dès qu’il rejoindra la réunion.'}
                </p>
                <button
                  type="button"
                  onClick={() => meeting.leave()}
                  className="h-10 rounded-full border border-[#dadce0] px-6 text-sm font-medium text-[#1a73e8] hover:bg-[#f8f9fa]"
                >
                  Annuler
                </button>
              </>
            ) : (
              <form onSubmit={join} className="space-y-5">
                <div>
                  <h1 className="text-2xl font-normal sm:text-3xl">
                    {phase === 'denied' ? 'Accès refusé' : 'Prêt à participer ?'}
                  </h1>
                  <p className="mt-2 text-sm text-[#5f6368]">{meetingTitle}</p>
                </div>
                {meeting.error && (
                  <p className="rounded-xl bg-[#fce8e6] px-3 py-2 text-sm text-[#c5221f]">{meeting.error}</p>
                )}
                {guest ? (
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                    placeholder="Votre nom"
                    aria-label="Votre nom"
                    className="h-12 w-full max-w-sm rounded-lg border border-[#dadce0] px-4 text-sm outline-none focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8]"
                  />
                ) : (
                  <p className="text-sm text-[#3c4043]">
                    Vous rejoignez en tant que <span className="font-medium">{participantName}</span> ·{' '}
                    {ROLE_LABEL[participantRole]}
                  </p>
                )}
                <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
                  <button
                    type="submit"
                    disabled={phase === 'connecting' || (guest && !displayName.trim())}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1a73e8] px-7 text-sm font-medium text-white shadow hover:bg-[#1765cc] disabled:bg-[#9aa0a6]"
                  >
                    {phase === 'connecting' && <Loader2 className="h-4 w-4 animate-spin" />}
                    {guest ? 'Demander à participer' : 'Participer'}
                  </button>
                </div>
                {!guest && (
                  <div className="mx-auto max-w-sm text-left lg:mx-0">
                    <p className="mb-2 text-sm font-medium text-[#3c4043]">Inviter d’autres personnes</p>
                    <InviteBlock inviteUrl={inviteUrl} roomId={roomId} meetingTitle={meetingTitle} />
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
        {showSettings && <SettingsDialog media={media} onSwitch={switchDevice} onClose={() => setShowSettings(false)} />}
      </div>
    );
  }

  /* ───────────── Réunion en cours ───────────── */
  const selfTile = {
    id: 'self',
    name: selfName,
    stream: sharing ? media.screenStream : media.stream,
    mic: media.micOn,
    cam: media.camOn,
    hand,
    screen: sharing,
    local: true,
  };
  const peerTiles = peers.map((p) => ({
    id: p.participant_id,
    name: p.participant_name,
    stream: p.stream,
    mic: p.state.mic,
    cam: p.state.cam,
    hand: p.state.hand,
    screen: p.state.screen,
    local: false,
    lost: p.connection === 'failed' || p.connection === 'disconnected',
    role: p.role,
  }));
  const presenter = peerTiles.find((t) => t.screen);
  const spotlightId = pinnedId ?? presenter?.id ?? null;
  const allTiles = [selfTile, ...peerTiles];
  const spotlight = spotlightId ? allTiles.find((t) => t.id === spotlightId) : undefined;
  const others = spotlight ? allTiles.filter((t) => t.id !== spotlight.id) : allTiles;
  const alone = peers.length === 0;

  const renderTile = (tile: (typeof allTiles)[number], compact = false) => (
    <MeetTile
      key={tile.id}
      name={tile.name}
      subtitle={'role' in tile ? ROLE_LABEL[tile.role as keyof typeof ROLE_LABEL] : undefined}
      stream={tile.stream}
      version={tile.local ? media.version : 0}
      mic={tile.mic}
      cam={tile.cam}
      hand={tile.hand}
      screen={tile.screen}
      local={tile.local}
      mirror={tile.local && !tile.screen}
      connectionLost={'lost' in tile ? Boolean(tile.lost) : false}
      pinned={pinnedId === tile.id}
      onTogglePin={alone ? undefined : () => setPinnedId((id) => (id === tile.id ? null : tile.id))}
      outputDeviceId={media.selected.output}
      compact={compact}
    />
  );

  return (
    <div className="relative flex h-full min-h-[100dvh] w-full flex-col overflow-hidden bg-[#202124] text-white">
      {phase === 'reconnecting' && (
        <div className="absolute left-1/2 top-3 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#3c4043] px-4 py-2 text-sm shadow-lg">
          <Loader2 className="h-4 w-4 animate-spin" /> Reconnexion à la réunion…
        </div>
      )}

      <div className="flex min-h-0 flex-1 gap-3 p-3 sm:p-4">
        {/* Scène */}
        <main className={cn('relative min-h-0 min-w-0 flex-1', panel && 'hidden md:block')}>
          {spotlight ? (
            <div className="flex h-full flex-col gap-3 lg:flex-row">
              <div className="min-h-0 flex-1">{renderTile(spotlight)}</div>
              <div className="flex h-28 shrink-0 gap-3 overflow-x-auto lg:h-auto lg:w-56 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden">
                {others.map((tile) => (
                  <div key={tile.id} className="aspect-video h-full shrink-0 lg:h-auto lg:w-full">
                    {renderTile(tile, true)}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={cn('grid h-full auto-rows-fr gap-3', gridColumns(allTiles.length))}>
              {allTiles.map((tile) => renderTile(tile))}
            </div>
          )}

          {peerTiles.some((t) => t.lost) && (
            <div className="absolute left-1/2 top-4 z-20 w-[min(560px,calc(100%-24px))] -translate-x-1/2 rounded-2xl bg-[#3c4043]/95 px-4 py-3 text-sm shadow-lg">
              <p className="font-medium">La vidéo ne parvient pas à s’établir avec un participant.</p>
              <p className="mt-1 text-xs text-white/75">
                {meeting.relayAvailable
                  ? 'Nouvelle tentative en cours… Vérifiez la connexion Internet de chacun.'
                  : 'Vos réseaux bloquent la connexion directe (4G, pare-feu, antivirus). Un relais TURN doit être configuré côté serveur pour la visio entre réseaux différents.'}
              </p>
            </div>
          )}
          {alone && !isHost && (
            <div className="absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full bg-black/50 px-4 py-2 text-sm">
              En attente des autres participants…
            </div>
          )}
          {alone && isHost && panel !== 'info' && !inviteDismissed && (
            <div className="absolute bottom-3 left-3 z-10 w-[min(360px,calc(100%-24px))] rounded-2xl bg-white p-5 text-[#202124] shadow-xl">
              <div className="mb-3 flex items-start justify-between">
                <p className="text-base font-medium">Votre réunion est prête</p>
                <button type="button" aria-label="Masquer" onClick={() => setInviteDismissed(true)} className="-mr-2 -mt-2 rounded-full p-2 hover:bg-[#f1f3f4]">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mb-3 text-xs text-[#5f6368]">
                Partagez ce lien avec les personnes que vous souhaitez inviter. Vous les admettrez depuis la salle d’attente.
              </p>
              <InviteBlock inviteUrl={inviteUrl} roomId={roomId} meetingTitle={meetingTitle} />
            </div>
          )}

          {/* Réactions flottantes */}
          <div className="pointer-events-none absolute bottom-0 left-4 z-20 h-2/3 w-40">
            <AnimatePresence>
              {meeting.reactions.map((r, index) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 0, x: (index % 3) * 24 }}
                  animate={{ opacity: [0, 1, 1, 0], y: -320 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 3.6, ease: 'easeOut' }}
                  className="absolute bottom-0 flex flex-col items-center"
                >
                  <span className="text-4xl">{r.emoji}</span>
                  <span className="mt-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px]">{r.name}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </main>

        {panel && (
          <div className="fixed inset-0 z-40 md:static md:z-auto md:w-[360px] md:shrink-0">
            <MeetSidePanel
              tab={panel}
              onTabChange={setPanel}
              onClose={() => setPanel(null)}
              roomId={roomId}
              inviteUrl={inviteUrl}
              meetingTitle={meetingTitle}
              self={self ? { ...self, state: stateRef.current } : null}
              selfName={selfName}
              peers={peers}
              waiting={meeting.waiting}
              isHost={isHost}
              messages={meeting.messages}
              onSendChat={meeting.sendChat}
              onAdmit={meeting.admit}
              onDeny={meeting.deny}
              onAdmitAll={meeting.admitAll}
              prescription={canPrescribe && appointmentId ? { appointmentId, patientName: meetingTitle } : undefined}
            />
          </div>
        )}
      </div>

      {/* Alertes (arrivées, départs, demandes d'admission, messages) */}
      <div className="pointer-events-none absolute bottom-24 left-3 z-30 flex w-[min(340px,calc(100%-24px))] flex-col gap-2">
        <AnimatePresence>
          {meeting.events.map((event) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-auto rounded-xl bg-[#3c4043] px-4 py-3 text-sm shadow-lg"
            >
              <p>{event.text}</p>
              {event.kind === 'knock' && isHost && event.participantId && (
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      meeting.deny(event.participantId!);
                      meeting.dismissEvent(event.id);
                    }}
                    className="h-8 rounded-full px-3 text-xs font-medium text-[#8ab4f8] hover:bg-white/10"
                  >
                    Refuser
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      meeting.admit(event.participantId!);
                      meeting.dismissEvent(event.id);
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#8ab4f8] px-3 text-xs font-medium text-[#202124]"
                  >
                    <UserCheck className="h-3.5 w-3.5" /> Admettre
                  </button>
                </div>
              )}
            </motion.div>
          ))}
          {chatToast && (
            <motion.button
              type="button"
              key={chatToast.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              onClick={() => setPanel('chat')}
              className="pointer-events-auto rounded-xl bg-white px-4 py-3 text-left text-sm text-[#202124] shadow-lg"
            >
              <span className="block text-xs font-medium">{chatToast.name}</span>
              <span className="line-clamp-2">{chatToast.text}</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Barre de contrôle */}
      <footer className="relative flex items-center justify-between gap-2 px-3 pb-3 sm:px-5 sm:pb-4">
        <div className="hidden min-w-0 flex-1 items-center gap-2 text-sm md:flex">
          <span className="font-medium tabular-nums">{formatElapsed(elapsed)}</span>
          <span className="text-white/40">|</span>
          <span className="truncate text-white/80">{meetingTitle}</span>
        </div>

        <div className="flex flex-1 items-center justify-center gap-2 sm:gap-3 md:flex-none">
          <ControlButton label={media.micOn ? 'Couper le micro (Ctrl+D)' : 'Activer le micro (Ctrl+D)'} active={media.micOn} onClick={toggleMic} disabled={!media.stream?.getAudioTracks().length}>
            {media.micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </ControlButton>
          <ControlButton label={media.camOn ? 'Couper la caméra (Ctrl+E)' : 'Activer la caméra (Ctrl+E)'} active={media.camOn} onClick={toggleCam} disabled={!media.stream?.getVideoTracks().length}>
            {media.camOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
          </ControlButton>
          <ControlButton label={hand ? 'Baisser la main' : 'Lever la main'} highlighted={hand} onClick={() => setHand((h) => !h)}>
            <Hand className="h-5 w-5" />
          </ControlButton>
          <div className="relative">
            <ControlButton label="Envoyer une réaction" highlighted={showReactions} onClick={() => setShowReactions((v) => !v)}>
              <SmilePlus className="h-5 w-5" />
            </ControlButton>
            {showReactions && (
              <div className="absolute bottom-14 left-1/2 z-30 flex -translate-x-1/2 gap-1 rounded-full bg-[#3c4043] p-1.5 shadow-xl">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Réagir ${emoji}`}
                    onClick={() => meeting.sendReaction(emoji)}
                    className="h-10 w-10 rounded-full text-2xl transition-transform hover:scale-125 hover:bg-white/10"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
          {typeof navigator.mediaDevices?.getDisplayMedia === 'function' && (
            <ControlButton
              label={sharing ? 'Arrêter la présentation' : 'Présenter votre écran'}
              highlighted={sharing}
              onClick={() => void toggleShare()}
              className="hidden sm:inline-flex"
            >
              <MonitorUp className="h-5 w-5" />
            </ControlButton>
          )}
          <ControlButton label="Paramètres audio et vidéo" onClick={() => setShowSettings(true)} className="hidden sm:inline-flex">
            <Settings className="h-5 w-5" />
          </ControlButton>
          <ControlButton label="Quitter l’appel" danger onClick={leave} className="w-14 sm:w-16">
            <PhoneOff className="h-5 w-5" />
          </ControlButton>
        </div>

        <div className="flex flex-1 items-center justify-end gap-1">
          <button type="button" aria-label="Informations de la réunion" onClick={() => togglePanel('info')} className={cn('rounded-full p-2.5 hover:bg-white/10', panel === 'info' && 'text-[#8ab4f8]')}>
            <Info className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Participants" onClick={() => togglePanel('people')} className={cn('relative rounded-full p-2.5 hover:bg-white/10', panel === 'people' && 'text-[#8ab4f8]')}>
            <Users className="h-5 w-5" />
            <span className="absolute -right-0.5 top-0 text-[10px] font-semibold">{peers.length + 1}</span>
            {isHost && meeting.waiting.length > 0 && <span className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full bg-[#ea4335]" />}
          </button>
          {canPrescribe && (
            <button
              type="button"
              aria-label="Rédiger une ordonnance"
              title="Rédiger une ordonnance"
              onClick={() => togglePanel('rx')}
              className={cn('relative rounded-full p-2.5 hover:bg-white/10', panel === 'rx' && 'text-[#8ab4f8]')}
            >
              <FileText className="h-5 w-5" />
            </button>
          )}
          <button type="button" aria-label={unreadChat > 0 ? `Chat (${unreadChat} non lus)` : 'Chat'} onClick={() => togglePanel('chat')} className={cn('relative rounded-full p-2.5 hover:bg-white/10', panel === 'chat' && 'text-[#8ab4f8]')}>
            <MessageSquare className="h-5 w-5" />
            {unreadChat > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#8ab4f8]" />}
          </button>
        </div>
      </footer>

      {showSettings && <SettingsDialog media={media} onSwitch={switchDevice} onClose={() => setShowSettings(false)} />}
    </div>
  );
}

function SettingsDialog({
  media,
  onSwitch,
  onClose,
}: {
  media: ReturnType<typeof useLocalMedia>;
  onSwitch: (kind: 'audio' | 'video', deviceId: string) => Promise<void>;
  onClose: () => void;
}) {
  const label = (d: MediaDeviceInfo, i: number, fallback: string) => d.label || `${fallback} ${i + 1}`;
  const selectClass =
    'h-11 w-full rounded-lg border border-[#dadce0] bg-white px-3 text-sm text-[#202124] outline-none focus:border-[#1a73e8]';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paramètres audio et vidéo"
        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 text-[#202124] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-normal">Paramètres</h2>
          <button type="button" aria-label="Fermer" onClick={onClose} className="rounded-full p-2 hover:bg-[#f1f3f4]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Micro</span>
          <select className={selectClass} value={media.selected.audio} onChange={(e) => void onSwitch('audio', e.target.value)}>
            {media.devices.audio.length === 0 && <option value="">Aucun micro détecté</option>}
            {media.devices.audio.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>{label(d, i, 'Micro')}</option>
            ))}
          </select>
        </label>
        {media.devices.output.length > 0 && (
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Haut-parleurs</span>
            <select className={selectClass} value={media.selected.output} onChange={(e) => media.setOutputDevice(e.target.value)}>
              {media.devices.output.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>{label(d, i, 'Sortie')}</option>
              ))}
            </select>
          </label>
        )}
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Caméra</span>
          <select className={selectClass} value={media.selected.video} onChange={(e) => void onSwitch('video', e.target.value)}>
            {media.devices.video.length === 0 && <option value="">Aucune caméra détectée</option>}
            {media.devices.video.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>{label(d, i, 'Caméra')}</option>
            ))}
          </select>
        </label>
        <p className="text-xs text-[#5f6368]">Raccourcis : Ctrl+D micro · Ctrl+E caméra.</p>
      </div>
    </div>
  );
}
