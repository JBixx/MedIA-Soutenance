import { useEffect, useRef, useState } from 'react';
import { Hand, MicOff, Pin, PinOff, ScreenShare, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioContext) sharedAudioContext = new Ctx();
  if (sharedAudioContext.state === 'suspended') void sharedAudioContext.resume().catch(() => undefined);
  return sharedAudioContext;
}

/** Vrai quand le niveau sonore du flux dépasse un seuil (indicateur « parle »). */
export function useSpeaking(stream: MediaStream | null, enabled: boolean, version = 0) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!stream || !track || !enabled) {
      setSpeaking(false);
      return undefined;
    }
    const ctx = getAudioContext();
    if (!ctx) return undefined;
    let source: MediaStreamAudioSourceNode;
    try {
      source = ctx.createMediaStreamSource(new MediaStream([track]));
    } catch {
      return undefined;
    }
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const timer = window.setInterval(() => {
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) sum += data[i];
      setSpeaking(sum / data.length > 18);
    }, 180);
    return () => {
      window.clearInterval(timer);
      source.disconnect();
    };
  }, [stream, enabled, version]);

  return speaking;
}

const AVATAR_COLORS = ['#1A73E8', '#2B8C7E', '#E37400', '#A142F4', '#D93025', '#188038', '#C5221F', '#12B5CB'];

function colorFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initialsOf(name: string) {
  const parts = name.replace(/^Dr\.?\s+/i, '').split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase() || '?';
}

interface MeetTileProps {
  name: string;
  subtitle?: string;
  stream: MediaStream | null;
  version?: number;
  mic: boolean;
  cam: boolean;
  hand?: boolean;
  screen?: boolean;
  local?: boolean;
  /** Vrai si l'image doit être retournée (aperçu caméra local). */
  mirror?: boolean;
  pinned?: boolean;
  onTogglePin?: () => void;
  connectionLost?: boolean;
  outputDeviceId?: string;
  compact?: boolean;
  className?: string;
}

export function MeetTile({
  name,
  subtitle,
  stream,
  version = 0,
  mic,
  cam,
  hand,
  screen,
  local,
  mirror,
  pinned,
  onTogglePin,
  connectionLost,
  outputDeviceId,
  compact,
  className,
}: MeetTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const speaking = useSpeaking(stream, mic, version);
  const hasVideo = Boolean(stream?.getVideoTracks().some((t) => t.readyState === 'live')) && (cam || screen);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.srcObject !== stream) el.srcObject = stream;
    void el.play().catch(() => undefined);
  }, [stream, version, hasVideo]);

  useEffect(() => {
    const el = videoRef.current as (HTMLVideoElement & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (!el || local || !outputDeviceId || !el.setSinkId) return;
    void el.setSinkId(outputDeviceId).catch(() => undefined);
  }, [outputDeviceId, local]);

  return (
    <div
      className={cn(
        'group relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-[#3c4043] transition-shadow',
        speaking && 'ring-[3px] ring-[#8ab4f8]',
        className
      )}
    >
      {/* L'élément vidéo reste monté pour continuer à jouer l'audio même caméra coupée. */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={local}
        className={cn(
          'absolute inset-0 h-full w-full',
          screen ? 'object-contain bg-black' : 'object-cover',
          mirror && !screen && '-scale-x-100',
          !hasVideo && 'invisible'
        )}
      />
      {!hasVideo && (
        <span
          className={cn(
            'relative z-[1] inline-flex items-center justify-center rounded-full font-medium text-white',
            compact ? 'h-12 w-12 text-lg' : 'h-20 w-20 text-2xl sm:h-24 sm:w-24 sm:text-3xl',
            speaking && 'animate-pulse'
          )}
          style={{ backgroundColor: colorFor(name) }}
        >
          {initialsOf(name)}
        </span>
      )}

      {/* Indicateurs */}
      <div className="absolute right-2 top-2 z-[2] flex items-center gap-1.5">
        {hand && (
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#fbbc04] text-[#202124]" title="Main levée">
            <Hand className="h-4 w-4" />
          </span>
        )}
        {!mic && (
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white" title="Micro coupé">
            <MicOff className="h-3.5 w-3.5" />
          </span>
        )}
        {connectionLost && (
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#d93025] text-white" title="Connexion perdue">
            <WifiOff className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {onTogglePin && (
        <button
          type="button"
          onClick={onTogglePin}
          aria-label={pinned ? `Désépingler ${name}` : `Épingler ${name}`}
          className="absolute left-1/2 top-1/2 z-[2] hidden h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white group-hover:inline-flex focus-visible:inline-flex"
        >
          {pinned ? <PinOff className="h-5 w-5" /> : <Pin className="h-5 w-5" />}
        </button>
      )}

      <div className="absolute bottom-2 left-2 z-[2] flex max-w-[85%] items-center gap-1.5 rounded-md bg-black/45 px-2 py-1 text-xs font-medium text-white">
        {screen && <ScreenShare className="h-3.5 w-3.5 shrink-0" />}
        <span className="truncate">
          {name}
          {local ? ' (vous)' : ''}
          {screen ? ' · présente' : ''}
        </span>
        {subtitle && !compact && <span className="hidden truncate text-white/70 sm:inline">· {subtitle}</span>}
      </div>
    </div>
  );
}
