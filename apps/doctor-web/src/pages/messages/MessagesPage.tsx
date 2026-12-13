import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, isToday, isYesterday } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  ArrowLeft,
  Building2,
  CheckCheck,
  FileText,
  Loader2,
  MessageCircle,
  Paperclip,
  Plus,
  Search,
  SendHorizontal,
  Stethoscope,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PrescriptionViewer } from '@/components/prescription/PrescriptionViewer';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useToast } from '@/components/ui/toast';
import { getApiErrorMessage } from '@/services/api/auth';
import {
  fetchAttachmentBlob,
  fetchConversationMessages,
  fetchConversations,
  fetchMessageContacts,
  markConversationRead,
  openConversation,
  sendAttachmentMessage,
  sendTextMessage,
  type ChatMessage,
  type Conversation,
  type MessageContact,
} from '@/services/api/messages';

const CONVERSATIONS_POLL_MS = 10000;
const THREAD_POLL_MS = 4000;
const MAX_FILE_MB = 5;
const ACCEPTED_FILES = '.png,.jpg,.jpeg,.webp,.gif,.pdf,.doc,.docx';

function formatListTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (isToday(date)) return format(date, 'HH:mm');
  if (isYesterday(date)) return 'Hier';
  return format(date, 'dd/MM', { locale: fr });
}

function formatBubbleTime(value: string) {
  return format(new Date(value), 'HH:mm');
}

function dayLabel(value: string) {
  const date = new Date(value);
  if (isToday(date)) return 'Aujourd’hui';
  if (isYesterday(date)) return 'Hier';
  return format(date, 'EEEE d MMMM', { locale: fr });
}

function ContactAvatar({ contact, size = 'md' }: { contact: MessageContact; size?: 'md' | 'sm' }) {
  const dim = size === 'md' ? 'h-10 w-10' : 'h-9 w-9';
  if (contact.avatar) {
    return <img src={contact.avatar} alt="" className={cn(dim, 'shrink-0 rounded-full object-cover ring-2 ring-white')} />;
  }
  const Icon = contact.role === 'hospital' ? Building2 : Stethoscope;
  return (
    <span className={cn(dim, 'inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--primary-light)] text-[var(--primary)]')}>
      <Icon className="h-4 w-4" />
    </span>
  );
}

/** Pièce jointe protégée : chargée avec le jeton d'authentification, jamais via une URL publique. */
function AttachmentView({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const attachment = message.attachment!;
  const isImage = (attachment.mime || '').startsWith('image/');
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isImage) return undefined;
    let objectUrl: string | null = null;
    let active = true;
    fetchAttachmentBlob(message.id)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isImage, message.id]);

  const download = async () => {
    try {
      const blob = await fetchAttachmentBlob(message.id);
      const link = document.createElement('a');
      const href = URL.createObjectURL(blob);
      link.href = href;
      link.download = attachment.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setFailed(true);
    }
  };

  if (isImage && url) {
    return (
      <button type="button" onClick={() => void download()} className="mb-2 block">
        <img src={url} alt={attachment.name} className="max-h-[260px] w-full rounded-lg object-cover" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void download()}
      className={cn(
        'mb-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs',
        mine ? 'bg-white/15 text-white' : 'bg-white text-[var(--text-primary)]'
      )}
    >
      <FileText className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate font-medium">{attachment.name}</span>
      {failed ? (
        <span>Indisponible</span>
      ) : (
        attachment.size != null && <span className="opacity-75">{Math.max(1, Math.round(attachment.size / 1024))} Ko</span>
      )}
    </button>
  );
}

export function MessagesPage() {
  const { user } = useAuthStore();
  const setUnreadMessages = useNotificationStore((s) => s.setUnreadMessages);
  const { error: toastError } = useToast();
  const [params, setParams] = useSearchParams();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [openPrescription, setOpenPrescription] = useState<string | null>(null);
  const [contacts, setContacts] = useState<MessageContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastCreatedRef = useRef<string | null>(null);

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  const loadConversations = useCallback(async (silent = false) => {
    if (!silent) setLoadingList(true);
    try {
      setConversations(await fetchConversations());
      setListError(null);
    } catch (err) {
      if (!silent) setListError(getApiErrorMessage(err, 'Impossible de charger vos conversations.'));
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadConversations(true);
    }, CONVERSATIONS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [loadConversations]);

  const markRead = useCallback(
    async (conversationId: string) => {
      try {
        setUnreadMessages(await markConversationRead(conversationId));
        setConversations((prev) => prev.map((c) => (c.id === conversationId ? { ...c, unread_count: 0 } : c)));
      } catch {
        /* non bloquant */
      }
    },
    [setUnreadMessages]
  );

  // Chargement initial du fil + rafraîchissement incrémental (curseur `after`).
  useEffect(() => {
    if (!activeId) return undefined;
    let active = true;
    lastCreatedRef.current = null;
    setMessages([]);
    setLoadingThread(true);

    const appendNew = (incoming: ChatMessage[]) => {
      if (!incoming.length) return;
      lastCreatedRef.current = incoming[incoming.length - 1].created_at;
      setMessages((prev) => {
        const known = new Set(prev.map((m) => m.id));
        return [...prev, ...incoming.filter((m) => !known.has(m.id))];
      });
      if (incoming.some((m) => m.sender_id !== user?.id)) void markRead(activeId);
    };

    void (async () => {
      try {
        const initial = await fetchConversationMessages(activeId);
        if (!active) return;
        setMessages(initial);
        lastCreatedRef.current = initial.length ? initial[initial.length - 1].created_at : null;
        void markRead(activeId);
      } catch (err) {
        if (active) toastError(getApiErrorMessage(err, 'Impossible de charger la conversation.'));
      } finally {
        if (active) setLoadingThread(false);
      }
    })();

    const timer = window.setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const incoming = await fetchConversationMessages(activeId, lastCreatedRef.current ?? undefined);
        if (active) appendNew(incoming);
      } catch {
        /* prochain tick */
      }
    }, THREAD_POLL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeId, markRead, toastError, user?.id]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, activeId]);

  const startConversation = useCallback(
    async (contactId: string) => {
      try {
        const conversation = await openConversation(contactId);
        setConversations((prev) =>
          prev.some((c) => c.id === conversation.id) ? prev : [conversation, ...prev]
        );
        setActiveId(conversation.id);
        setPickerOpen(false);
      } catch (err) {
        toastError(getApiErrorMessage(err, 'Impossible d’ouvrir cette conversation.'));
      }
    },
    [toastError]
  );

  // Lien profond : /messages?contact=<id> (ex. depuis une demande hospitalière).
  useEffect(() => {
    const contactId = params.get('contact');
    if (!contactId) return;
    void startConversation(contactId);
    const next = new URLSearchParams(params);
    next.delete('contact');
    setParams(next, { replace: true });
  }, [params, setParams, startConversation]);

  const openPicker = async () => {
    setPickerOpen(true);
    setContactsLoading(true);
    try {
      setContacts(await fetchMessageContacts());
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Impossible de charger vos contacts.'));
    } finally {
      setContactsLoading(false);
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toastError(`Le fichier dépasse ${MAX_FILE_MB} Mo.`);
      return;
    }
    setPendingFile(file);
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!activeId || sending) return;
    const text = draft.trim();
    if (!text && !pendingFile) return;
    setSending(true);
    try {
      const message = pendingFile
        ? await sendAttachmentMessage(activeId, pendingFile, text || undefined)
        : await sendTextMessage(activeId, text);
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      lastCreatedRef.current = message.created_at;
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === activeId
              ? {
                  ...c,
                  last_message: {
                    body: message.body,
                    has_attachment: Boolean(message.attachment),
                    sender_id: message.sender_id,
                    created_at: message.created_at,
                  },
                  last_message_at: message.created_at,
                }
              : c
          )
          .sort((a, b) => (b.last_message_at || '').localeCompare(a.last_message_at || ''))
      );
      setDraft('');
      setPendingFile(null);
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Message non envoyé.'));
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => c.contact.name.toLowerCase().includes(q));
  }, [conversations, search]);

  const availableContacts = useMemo(() => {
    const existing = new Set(conversations.map((c) => c.contact.id));
    return contacts.filter((c) => !existing.has(c.id));
  }, [contacts, conversations]);

  const totalUnread = conversations.reduce((sum, c) => sum + c.unread_count, 0);
  const lastMine = [...messages].reverse().find((m) => m.sender_id === user?.id);

  return (
    <div className="grid h-[calc(100dvh-140px)] min-h-[520px] gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
      {/* Liste des conversations */}
      <aside
        className={cn(
          'preclinic-card flex min-h-0 flex-col overflow-hidden rounded-[18px] p-4',
          activeId && 'hidden md:flex'
        )}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">Messages</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {totalUnread > 0 ? `${totalUnread} message(s) non lu(s)` : 'Aucun message non lu'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void openPicker()}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[var(--primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--primary-dark)]"
          >
            <Plus className="h-4 w-4" />
            Nouveau
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
          <input
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] pl-10 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
            placeholder="Rechercher une conversation"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
          {loadingList && <p className="px-2 py-6 text-center text-sm text-[var(--text-secondary)]">Chargement…</p>}
          {listError && <p className="px-2 py-6 text-center text-sm text-red-600">{listError}</p>}
          {!loadingList && !listError && filteredConversations.length === 0 && (
            <div className="rounded-xl border border-dashed border-[var(--border)] px-3 py-8 text-center">
              <MessageCircle className="mx-auto h-7 w-7 text-[#A5B1C2]" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">Aucune conversation</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">Cliquez sur « Nouveau » pour écrire.</p>
            </div>
          )}
          {filteredConversations.map((c) => {
            const preview = c.last_message
              ? c.last_message.body || (c.last_message.has_attachment ? 'Pièce jointe' : '')
              : 'Nouvelle conversation';
            const mine = c.last_message?.sender_id === user?.id;
            return (
              <button
                type="button"
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={cn(
                  'flex w-full items-start justify-between gap-2 rounded-xl border px-2.5 py-2.5 text-left transition',
                  activeId === c.id
                    ? 'border-[var(--primary-border)] bg-[var(--primary-light)]'
                    : 'border-transparent hover:bg-[var(--surface-muted)]'
                )}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <ContactAvatar contact={c.contact} />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold leading-5 text-[var(--text-primary)]">{c.contact.name}</p>
                    <p className="truncate text-[11px] leading-4 text-[var(--text-secondary)]">
                      {mine ? 'Vous : ' : ''}
                      {preview}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="pt-0.5 text-[10px] text-[#98A2B3]">{formatListTime(c.last_message_at)}</span>
                  {c.unread_count > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-semibold text-white">
                      {c.unread_count}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Fil de discussion */}
      <section
        className={cn(
          'preclinic-card min-h-0 flex-col overflow-hidden rounded-[18px]',
          activeId ? 'flex' : 'hidden md:flex'
        )}
      >
        {!activeConversation ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <MessageCircle className="h-10 w-10 text-[#A5B1C2]" />
            <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">Sélectionnez une conversation</p>
            <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
              Échangez avec {user?.role === 'hospital' ? 'les spécialistes' : 'les établissements'} au sujet de vos
              patients, en toute confidentialité.
            </p>
          </div>
        ) : (
          <>
            <header className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
              <button
                type="button"
                aria-label="Retour aux conversations"
                onClick={() => setActiveId(null)}
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] md:hidden"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <ContactAvatar contact={activeConversation.contact} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold leading-5 text-[var(--text-primary)]">
                  {activeConversation.contact.name}
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">{activeConversation.contact.subtitle}</p>
              </div>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-[var(--bg-main)] px-4 py-5 sm:px-5">
              {loadingThread && (
                <p className="flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
                </p>
              )}
              {!loadingThread && messages.length === 0 && (
                <p className="text-center text-sm text-[var(--text-secondary)]">Aucun message. Écrivez le premier !</p>
              )}
              {messages.map((m, index) => {
                const mine = m.sender_id === user?.id;
                const showDay = index === 0 || dayLabel(messages[index - 1].created_at) !== dayLabel(m.created_at);
                return (
                  <div key={m.id}>
                    {showDay && (
                      <p className="my-2 text-center text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                        {dayLabel(m.created_at)}
                      </p>
                    )}
                    <div
                      className={cn(
                        'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-[1.5] shadow-[0_4px_14px_rgba(17,24,39,0.05)] sm:max-w-[460px]',
                        mine ? 'ml-auto bg-[var(--primary)] text-white' : 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                      )}
                    >
                      {m.attachment && <AttachmentView message={m} mine={mine} />}
                      {m.prescription_id && (
                        <button
                          type="button"
                          onClick={() => setOpenPrescription(m.prescription_id!)}
                          className={cn(
                            'mb-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-transform hover:scale-[1.01]',
                            mine ? 'bg-white/15 text-white' : 'bg-[var(--primary-light)] text-[var(--text-primary)]'
                          )}
                        >
                          <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', mine ? 'bg-white/20' : 'bg-[var(--primary)] text-white')}>
                            <FileText className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">Ordonnance</span>
                            <span className={cn('block text-xs', mine ? 'text-white/80' : 'text-[var(--text-secondary)]')}>Voir · imprimer · envoyer au patient</span>
                          </span>
                        </button>
                      )}
                      {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                      <p className={cn('mt-1 flex items-center justify-end gap-1 text-[10px]', mine ? 'text-white/80' : 'text-[#8E98AA]')}>
                        {formatBubbleTime(m.created_at)}
                        {mine && lastMine?.id === m.id && m.read_at && (
                          <>
                            <CheckCheck className="h-3 w-3" /> Lu
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={(e) => void send(e)} className="border-t border-[var(--border)] bg-[var(--bg-card)] px-3 py-3 sm:px-4">
              {pendingFile && (
                <div className="mb-2 inline-flex max-w-full items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs text-[var(--text-primary)]">
                  <Paperclip className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{pendingFile.name}</span>
                  <button type="button" aria-label="Retirer la pièce jointe" onClick={() => setPendingFile(null)}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Joindre un fichier"
                  className="rounded-xl p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <input
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-main)] px-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
                  placeholder="Écrire un message"
                  maxLength={4000}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={sending || (!draft.trim() && !pendingFile)}
                  className="inline-flex h-11 items-center gap-1 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--primary-dark)] disabled:opacity-50"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
                  <span className="hidden sm:inline">Envoyer</span>
                </button>
              </div>
              <input ref={fileInputRef} type="file" accept={ACCEPTED_FILES} className="hidden" onChange={onFileChange} />
            </form>
          </>
        )}
      </section>

      {openPrescription && <PrescriptionViewer prescriptionId={openPrescription} onClose={() => setOpenPrescription(null)} />}

      {/* Sélecteur de contact */}
      {pickerOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 p-4" onClick={() => setPickerOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Nouvelle conversation"
            className="preclinic-card w-full max-w-md p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Nouvelle conversation</h2>
              <button type="button" aria-label="Fermer" onClick={() => setPickerOpen(false)} className="rounded-lg p-1 hover:bg-[var(--surface-muted)]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[50vh] space-y-1 overflow-y-auto">
              {contactsLoading && <p className="py-6 text-center text-sm text-[var(--text-secondary)]">Chargement…</p>}
              {!contactsLoading && availableContacts.length === 0 && (
                <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
                  {user?.role === 'hospital'
                    ? 'Aucun autre spécialiste disponible.'
                    : 'Vous pourrez écrire à un établissement dès qu’il vous aura adressé une demande.'}
                </p>
              )}
              {availableContacts.map((contact) => (
                <button
                  type="button"
                  key={contact.id}
                  onClick={() => void startConversation(contact.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-[var(--surface-muted)]"
                >
                  <ContactAvatar contact={contact} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">{contact.name}</span>
                    <span className="block truncate text-xs text-[var(--text-secondary)]">{contact.subtitle}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
