import { useCallback, useEffect, useRef, useState } from 'react';

export interface MediaDevices {
  audio: MediaDeviceInfo[];
  video: MediaDeviceInfo[];
  output: MediaDeviceInfo[];
}

export interface LocalMedia {
  /** Flux caméra + micro (les pistes peuvent être remplacées lors d'un changement de périphérique). */
  stream: MediaStream | null;
  /** Flux de partage d'écran en cours, sinon null. */
  screenStream: MediaStream | null;
  /** Incrémenté à chaque remplacement de piste, pour forcer le rafraîchissement des aperçus. */
  version: number;
  micOn: boolean;
  camOn: boolean;
  ready: boolean;
  error: string | null;
  devices: MediaDevices;
  selected: { audio: string; video: string; output: string };
  toggleMic: () => void;
  toggleCam: () => void;
  switchDevice: (kind: 'audio' | 'video', deviceId: string) => Promise<MediaStreamTrack | null>;
  setOutputDevice: (deviceId: string) => void;
  startScreenShare: () => Promise<MediaStreamTrack | null>;
  stopScreenShare: () => MediaStreamTrack | null;
  stopAll: () => void;
}

const EMPTY_DEVICES: MediaDevices = { audio: [], video: [], output: [] };

function insecureMessage() {
  return 'Caméra et micro indisponibles : ouvrez l’application en HTTPS (VITE_DEV_HTTPS=true) ou depuis localhost.';
}

/** Gère la caméra, le micro, le choix des périphériques et le partage d'écran. */
export function useLocalMedia(): LocalMedia {
  const streamRef = useRef<MediaStream | null>(null);
  const screenRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [version, setVersion] = useState(0);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDevices>(EMPTY_DEVICES);
  const [selected, setSelected] = useState({ audio: '', video: '', output: '' });

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices({
        audio: list.filter((d) => d.kind === 'audioinput'),
        video: list.filter((d) => d.kind === 'videoinput'),
        output: list.filter((d) => d.kind === 'audiooutput'),
      });
    } catch {
      /* liste indisponible : sans conséquence */
    }
  }, []);

  useEffect(() => {
    let active = true;
    const boot = async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError(insecureMessage());
        setMicOn(false);
        setCamOn(false);
        setReady(true);
        return;
      }
      // Essais successifs : audio+vidéo, puis audio seul, puis vidéo seule.
      const attempts: MediaStreamConstraints[] = [
        { audio: { echoCancellation: true, noiseSuppression: true }, video: { width: { ideal: 1280 }, height: { ideal: 720 } } },
        { audio: true, video: false },
        { audio: false, video: true },
      ];
      let media: MediaStream | null = null;
      for (const constraints of attempts) {
        try {
          media = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch {
          /* essai suivant */
        }
      }
      if (!active) {
        media?.getTracks().forEach((t) => t.stop());
        return;
      }
      if (!media) {
        setError('Autorisez l’accès à la caméra et au micro dans votre navigateur pour être vu et entendu.');
        setMicOn(false);
        setCamOn(false);
      } else {
        streamRef.current = media;
        setStream(media);
        const audio = media.getAudioTracks()[0];
        const video = media.getVideoTracks()[0];
        setMicOn(Boolean(audio));
        setCamOn(Boolean(video));
        setSelected((s) => ({
          ...s,
          audio: audio?.getSettings().deviceId || '',
          video: video?.getSettings().deviceId || '',
        }));
        if (!audio || !video) {
          setError(!audio ? 'Aucun micro détecté.' : 'Aucune caméra détectée.');
        }
      }
      setReady(true);
      void refreshDevices();
    };
    void boot();

    navigator.mediaDevices?.addEventListener?.('devicechange', refreshDevices);
    return () => {
      active = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshDevices);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      screenRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [refreshDevices]);

  const toggleMic = useCallback(() => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  }, []);

  const toggleCam = useCallback(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
  }, []);

  const switchDevice = useCallback(async (kind: 'audio' | 'video', deviceId: string) => {
    const current = streamRef.current;
    if (!navigator.mediaDevices?.getUserMedia) return null;
    try {
      const fresh = await navigator.mediaDevices.getUserMedia(
        kind === 'audio'
          ? { audio: { deviceId: { exact: deviceId }, echoCancellation: true, noiseSuppression: true } }
          : { video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } }
      );
      const newTrack = kind === 'audio' ? fresh.getAudioTracks()[0] : fresh.getVideoTracks()[0];
      const target = current ?? new MediaStream();
      const old = kind === 'audio' ? target.getAudioTracks()[0] : target.getVideoTracks()[0];
      if (old) {
        newTrack.enabled = old.enabled;
        target.removeTrack(old);
        old.stop();
      }
      target.addTrack(newTrack);
      if (!current) {
        streamRef.current = target;
        setStream(target);
      }
      if (kind === 'audio') setMicOn(newTrack.enabled);
      else setCamOn(newTrack.enabled);
      setSelected((s) => ({ ...s, [kind]: deviceId }));
      setVersion((v) => v + 1);
      setError(null);
      return newTrack;
    } catch {
      setError('Impossible d’utiliser ce périphérique.');
      return null;
    }
  }, []);

  const setOutputDevice = useCallback((deviceId: string) => {
    setSelected((s) => ({ ...s, output: deviceId }));
  }, []);

  const stopScreenShare = useCallback(() => {
    screenRef.current?.getTracks().forEach((t) => t.stop());
    screenRef.current = null;
    setScreenStream(null);
    return streamRef.current?.getVideoTracks()[0] ?? null;
  }, []);

  const startScreenShare = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError('Le partage d’écran n’est pas pris en charge sur cet appareil.');
      return null;
    }
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      screenRef.current = display;
      setScreenStream(display);
      return display.getVideoTracks()[0] ?? null;
    } catch {
      return null; // annulation par l'utilisateur
    }
  }, []);

  const stopAll = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    screenRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  return {
    stream,
    screenStream,
    version,
    micOn,
    camOn,
    ready,
    error,
    devices,
    selected,
    toggleMic,
    toggleCam,
    switchDevice,
    setOutputDevice,
    startScreenShare,
    stopScreenShare,
    stopAll,
  };
}
