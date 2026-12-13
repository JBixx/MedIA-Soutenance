import { type FormEvent, useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  Check,
  Copy,
  Hand,
  Mail,
  MessageCircle,
  Mic,
  MicOff,
  SendHorizontal,
  Share2,
  ShieldCheck,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChatEntry, MeetParticipant, RemotePeer } from './useMeeting';
import { PrescriptionComposer } from '@/components/prescription/PrescriptionComposer';

export type PanelTab = 'info' | 'people' | 'chat' | 'rx';

interface Props {
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  onClose: () => void;
  roomId: string;
  inviteUrl: string;
  meetingTitle: string;
  self: MeetParticipant | null;
  selfName: string;
  peers: RemotePeer[];
  waiting: MeetParticipant[];
  isHost: boolean;
  messages: ChatEntry[];
  onSendChat: (text: string) => void;
  onAdmit: (id: string) => void;
  onDeny: (id: string) => void;
  onAdmitAll: () => void;
  /** Rédaction d'ordonnance (spécialiste uniquement, téléconsultation liée à une demande). */
  prescription?: { appointmentId: string; patientName: string };
}

const ROLE_LABEL: Record<string, string> = {
  doctor: 'Spécialiste',
  hospital: 'Établissement',
  patient: 'Invité',
};

/** Copie avec repli quand l'API presse-papiers est indisponible (HTTP hors localhost). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    window.prompt('Copiez ce lien :', text);
    return false;
  }
}

export function InviteBlock({ inviteUrl, roomId, meetingTitle }: { inviteUrl: string; roomId: string; meetingTitle: string }) {
  const [copied, setCopied] = useState(false);
  const message = `Rejoignez la téléconsultation « ${meetingTitle} » sur MedIA Care : ${inviteUrl}`;
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copy = async () => {
    if (await copyText(inviteUrl)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: 'Téléconsultation MedIA Care', text: message, url: inviteUrl });
    } catch {
      /* partage annulé */
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl bg-[#f1f3f4] px-3 py-2.5">
        <span className="min-w-0 flex-1 truncate text-sm text-[#3c4043]" title={inviteUrl}>
          {inviteUrl}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#1a73e8] hover:bg-[#e8f0fe]"
          aria-label="Copier le lien d’invitation"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#dadce0] text-xs font-medium text-[#188038] hover:bg-[#e6f4ea]"
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
        <a
          href={`mailto:?subject=${encodeURIComponent('Invitation à une téléconsultation')}&body=${encodeURIComponent(message)}`}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#dadce0] text-xs font-medium text-[#1a73e8] hover:bg-[#e8f0fe]"
        >
          <Mail className="h-4 w-4" /> E-mail
        </a>
        {canShare && (
          <button
            type="button"
            onClick={() => void share()}
            className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#1a73e8] text-xs font-medium text-white hover:bg-[#1765cc]"
          >
            <Share2 className="h-4 w-4" /> Partager…
          </button>
        )}
      </div>
      <p className="text-[11px] text-[#5f6368]">
        Code de la salle : <span className="font-mono font-medium text-[#202124]">{roomId}</span>
      </p>
    </div>
  );
}

export function MeetSidePanel({
  tab,
  onTabChange,
  onClose,
  roomId,
  inviteUrl,
  meetingTitle,
  self,
  selfName,
  peers,
  waiting,
  isHost,
  messages,
  onSendChat,
  onAdmit,
  onDeny,
  onAdmitAll,
  prescription,
}: Props) {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (tab === 'chat') listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, tab]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendChat(draft);
    setDraft('');
  };

  const everyone = [
    ...(self ? [{ ...self, participant_name: selfName, isSelf: true }] : []),
    ...peers.map((p) => ({ ...p, isSelf: false })),
  ];

  return (
    <aside
      className="force-light flex h-full w-full flex-col overflow-hidden rounded-none bg-white text-[#202124] sm:rounded-2xl"
      aria-label="Panneau de la réunion"
    >
      <header className="flex items-center justify-between px-5 pb-2 pt-4">
        <h2 className="text-lg font-normal">
          {tab === 'info' ? 'Informations' : tab === 'people' ? 'Participants' : tab === 'rx' ? 'Ordonnance' : 'Messages de la réunion'}
        </h2>
        <button type="button" onClick={onClose} aria-label="Fermer le panneau" className="rounded-full p-2 hover:bg-[#f1f3f4]">
          <X className="h-5 w-5" />
        </button>
      </header>
      <nav className="flex gap-1 px-4 pb-2" role="tablist">
        {([
          ['info', 'Infos'],
          ['people', `Personnes (${everyone.length})`],
          ['chat', 'Chat'],
          ...(prescription ? ([['rx', 'Ordonnance']] as const) : []),
        ] as Array<readonly [PanelTab, string]>).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => onTabChange(id)}
            className={cn(
              'relative h-8 rounded-full px-3 text-xs font-medium',
              tab === id ? 'bg-[#e8f0fe] text-[#1967d2]' : 'text-[#5f6368] hover:bg-[#f1f3f4]'
            )}
          >
            {label}
            {id === 'people' && waiting.length > 0 && isHost && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#d93025]" />
            )}
          </button>
        ))}
      </nav>

      {tab === 'info' && (
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-3">
          <div>
            <p className="mb-2 text-sm font-medium">Informations de connexion</p>
            <InviteBlock inviteUrl={inviteUrl} roomId={roomId} meetingTitle={meetingTitle} />
          </div>
          <div className="flex gap-3 rounded-xl bg-[#e8f0fe] p-3 text-xs text-[#174ea6]">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <p>
              Les personnes invitées par lien patientent en salle d’attente : un spécialiste ou l’établissement doit les
              admettre. Audio et vidéo circulent directement entre participants (chiffrés).
            </p>
          </div>
        </div>
      )}

      {tab === 'people' && (
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
          {isHost && waiting.length > 0 && (
            <section className="rounded-xl border border-[#dadce0] p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-[#5f6368]">En attente ({waiting.length})</p>
                {waiting.length > 1 && (
                  <button type="button" onClick={onAdmitAll} className="text-xs font-medium text-[#1a73e8] hover:underline">
                    Tout admettre
                  </button>
                )}
              </div>
              <ul className="space-y-2">
                {waiting.map((w) => (
                  <li key={w.participant_id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm">{w.participant_name}</span>
                    <span className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => onDeny(w.participant_id)}
                        className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#d93025] hover:bg-[#fce8e6]"
                      >
                        <UserX className="h-3.5 w-3.5" /> Refuser
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdmit(w.participant_id)}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1a73e8] px-3 text-xs font-medium text-white hover:bg-[#1765cc]"
                      >
                        <UserCheck className="h-3.5 w-3.5" /> Admettre
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <p className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-[#5f6368]">Dans la réunion</p>
            <ul className="space-y-1">
              {everyone
                .slice()
                .sort((a, b) => Number(b.state.hand) - Number(a.state.hand))
                .map((p) => (
                  <li key={p.participant_id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[#f1f3f4]">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1a73e8] text-sm font-medium text-white">
                      {p.participant_name.replace(/^Dr\.?\s+/i, '').charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">
                        {p.participant_name}
                        {p.isSelf && ' (vous)'}
                      </span>
                      <span className="block text-[11px] text-[#5f6368]">
                        {ROLE_LABEL[p.role] ?? p.role}
                        {p.is_host ? ' · Hôte' : ''}
                      </span>
                    </span>
                    {p.state.hand && <Hand className="h-4 w-4 text-[#e37400]" aria-label="Main levée" />}
                    {p.state.mic ? (
                      <Mic className="h-4 w-4 text-[#5f6368]" aria-label="Micro activé" />
                    ) : (
                      <MicOff className="h-4 w-4 text-[#d93025]" aria-label="Micro coupé" />
                    )}
                  </li>
                ))}
            </ul>
          </section>
        </div>
      )}

      {tab === 'rx' && prescription && (
        <div className="flex-1 overflow-y-auto px-4 pb-4 pt-1">
          <PrescriptionComposer appointmentId={prescription.appointmentId} patientName={prescription.patientName} compact />
        </div>
      )}

      {tab === 'chat' && (
        <>
          <p className="mx-4 rounded-xl bg-[#f1f3f4] px-3 py-2 text-[11px] text-[#5f6368]">
            Les messages ne sont visibles que par les participants présents et disparaissent à la fin de l’appel.
          </p>
          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {messages.length === 0 && <p className="text-center text-xs text-[#5f6368]">Aucun message pour l’instant.</p>}
            {messages.map((m) => (
              <div key={m.id}>
                <p className="text-xs">
                  <span className="font-medium">{m.mine ? 'Vous' : m.senderName}</span>
                  <span className="ml-2 text-[#5f6368]">{format(new Date(m.at), 'HH:mm')}</span>
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{m.text}</p>
              </div>
            ))}
          </div>
          <form onSubmit={submit} className="m-3 flex items-center gap-2 rounded-full bg-[#f1f3f4] py-1 pl-4 pr-1">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={2000}
              placeholder="Envoyer un message"
              aria-label="Message aux participants"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Envoyer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#1a73e8] hover:bg-[#e8f0fe] disabled:text-[#9aa0a6]"
            >
              <SendHorizontal className="h-5 w-5" />
            </button>
          </form>
        </>
      )}
    </aside>
  );
}
