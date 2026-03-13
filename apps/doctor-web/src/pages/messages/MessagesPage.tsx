import { type ChangeEvent, useMemo, useRef, useState } from 'react';
import { ImagePlus, MoreVertical, Paperclip, Search, SendHorizontal, Smile } from 'lucide-react';

interface ContactItem {
  id: string;
  name: string;
  preview: string;
  time: string;
  avatar: string;
}

interface ChatMessage {
  id: string;
  author: 'me' | 'contact';
  text?: string;
  imageUrl?: string;
  time: string;
}

const CONTACTS: ContactItem[] = [
  { id: '1', name: 'Kathryn Murphy', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin11.png' },
  { id: '2', name: 'James Michael', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin12.png' },
  { id: '3', name: 'Russell Lucas', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin13.webp' },
  { id: '4', name: 'Caleb Bradley', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin14.png' },
  { id: '5', name: 'Bobby Roy', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin11.png' },
  { id: '6', name: 'Vincent Liam', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin12.png' },
  { id: '7', name: 'Randy Mason', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin13.webp' },
  { id: '8', name: 'Albert Wayne', preview: "hey! here's i'm...", time: '12:30 PM', avatar: '/images/medecin14.png' },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    author: 'contact',
    text: 'It is a long established fact that a reader will be distracted by the readable content of a page.',
    time: '6:30 pm',
  },
  {
    id: 'm2',
    author: 'me',
    text: 'It is a long established fact that a reader will be distracted by the readable content of a page.',
    time: '6:30 pm',
  },
  {
    id: 'm3',
    author: 'contact',
    text: 'The point of using Lorem Ipsum is that it has a more-or-less normal distribution of letters.',
    time: '6:30 pm',
  },
];

export function MessagesPage() {
  const [activeContactId, setActiveContactId] = useState(CONTACTS[0].id);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [messagesByContact, setMessagesByContact] = useState<Record<string, ChatMessage[]>>(
    CONTACTS.reduce((acc, contact) => ({ ...acc, [contact.id]: INITIAL_MESSAGES }), {} as Record<string, ChatMessage[]>)
  );
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredContacts = useMemo(
    () => CONTACTS.filter((c) => c.name.toLowerCase().includes(search.toLowerCase())),
    [search]
  );
  const activeContact = CONTACTS.find((contact) => contact.id === activeContactId) ?? CONTACTS[0];
  const activeMessages = messagesByContact[activeContact.id] ?? [];

  const nowTime = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).replace(':', '.').toLowerCase();

  const sendMessage = () => {
    if (!draft.trim() && !pendingImage) return;
    setMessagesByContact((prev) => ({
      ...prev,
      [activeContact.id]: [
        ...(prev[activeContact.id] ?? []),
        { id: `m-${Date.now()}`, author: 'me', text: draft.trim() || undefined, imageUrl: pendingImage || undefined, time: nowTime() },
      ],
    }));
    setDraft('');
    setPendingImage(null);
  };

  const handleImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPendingImage(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[34px] font-semibold text-[var(--text-primary)]">Message</h1>
        <p className="text-sm text-[var(--text-secondary)]">Dashboard / Message</p>
      </div>

      <section className="overflow-x-auto">
        <div className="grid min-w-[980px] grid-cols-[304px_minmax(640px,1fr)] gap-4">
          <aside className="preclinic-card h-[calc(100vh-210px)] min-h-[620px] overflow-hidden rounded-[18px] p-3.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
              <input
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-white pl-10 pr-3 text-sm text-[var(--text-primary)] outline-none"
                placeholder="Search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="mt-3 h-[calc(100%-52px)] space-y-1 overflow-y-auto pr-1">
              {filteredContacts.map((contact) => (
                <div
                  key={contact.id}
                  className={`flex cursor-pointer items-start justify-between rounded-xl px-2.5 py-2.5 transition ${
                    activeContact.id === contact.id
                      ? 'border border-[#d9eee9] bg-[#EBF6F4] shadow-[0_4px_16px_rgba(43,140,126,0.08)]'
                      : 'border border-transparent hover:bg-[#F5F7FB]'
                  }`}
                  onClick={() => setActiveContactId(contact.id)}
                >
                  <div className="flex items-start gap-2.5">
                    <img src={contact.avatar} alt={contact.name} className="h-9 w-9 rounded-full object-cover ring-2 ring-white" />
                    <div>
                      <p className="text-[13.5px] font-semibold leading-5 text-[var(--text-primary)]">{contact.name}</p>
                      <p className="line-clamp-1 text-[11px] leading-4 text-[var(--text-secondary)]">{contact.preview}</p>
                    </div>
                  </div>
                  <span className="pt-0.5 text-[10px] text-[#98A2B3]">{contact.time}</span>
                </div>
              ))}
            </div>
          </aside>

          <div className="preclinic-card flex h-[calc(100vh-210px)] min-h-[620px] flex-col overflow-hidden rounded-[18px]">
            <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <img src={activeContact.avatar} alt={activeContact.name} className="h-10 w-10 rounded-full object-cover ring-2 ring-[#E8F5F3]" />
                <div>
                  <p className="text-[14px] font-semibold leading-5 text-[var(--text-primary)]">{activeContact.name}</p>
                  <p className="text-[11px] text-[#4CAF82]">En ligne</p>
                </div>
              </div>
              <button type="button" className="rounded-xl border border-transparent p-2 text-[var(--text-secondary)] hover:border-[var(--border)] hover:bg-[#F4F6F9]">
                <MoreVertical className="h-4 w-4" />
              </button>
            </header>

            <div className="flex-1 space-y-5 overflow-y-auto bg-[#FBFCFD] px-5 py-6">
              {activeMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`max-w-[460px] rounded-2xl px-4 py-3.5 text-[14px] leading-[1.55] shadow-[0_6px_20px_rgba(17,24,39,0.06)] ${
                    msg.author === 'me' ? 'ml-auto bg-[#2B8C7E] text-white' : 'bg-[#EEF1F5] text-[#424C5A]'
                  }`}
                >
                  {msg.imageUrl && (
                    <img
                      src={msg.imageUrl}
                      alt="Pièce jointe"
                      className={`mb-2 max-h-[280px] w-full rounded-lg object-cover ${msg.author === 'me' ? 'border border-white/25' : ''}`}
                    />
                  )}
                  {msg.text}
                  <p className={`mt-2 text-[10px] tracking-wide ${msg.author === 'me' ? 'text-white/80' : 'text-[#8E98AA]'}`}>{msg.time}</p>
                </div>
              ))}
            </div>

            <footer className="border-t border-[var(--border)] bg-white px-5 py-3.5">
              {pendingImage && (
                <div className="relative mb-3 inline-flex rounded-xl border border-[var(--border)] bg-[#F8FAFC] p-2">
                  <img src={pendingImage} alt="Aperçu" className="h-20 w-20 rounded-md object-cover" />
                  <button
                    type="button"
                    className="absolute -right-2 -top-2 rounded-full bg-[#ff6b8a] px-1.5 py-0.5 text-xs text-white"
                    onClick={() => setPendingImage(null)}
                  >
                    ×
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[#FCFDFE] px-3.5 text-sm text-[var(--text-primary)] outline-none"
                  placeholder="Write message"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') sendMessage();
                  }}
                />
                <button type="button" className="rounded-xl border border-transparent p-2 text-[var(--text-secondary)] hover:border-[var(--border)] hover:bg-[#F4F6F9]" onClick={() => fileInputRef.current?.click()}>
                  <Paperclip className="h-4 w-4" />
                </button>
                <button type="button" className="rounded-xl border border-transparent p-2 text-[var(--text-secondary)] hover:border-[var(--border)] hover:bg-[#F4F6F9]" onClick={() => imageInputRef.current?.click()}>
                  <ImagePlus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="rounded-xl border border-transparent p-2 text-[var(--text-secondary)] hover:border-[var(--border)] hover:bg-[#F4F6F9]"
                  onClick={() => setDraft((prev) => `${prev} 🙂`)}
                >
                  <Smile className="h-4 w-4" />
                </button>
                <button type="button" className="inline-flex h-11 items-center gap-1 rounded-xl bg-[#2B8C7E] px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(43,140,126,0.28)] transition hover:bg-[#1f7e71]" onClick={sendMessage}>
                  Send <SendHorizontal className="h-4 w-4" />
                </button>
              </div>
              <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
              <input ref={fileInputRef} type="file" accept="image/*,.pdf,.doc,.docx" className="hidden" onChange={handleImageSelect} />
            </footer>
          </div>
        </div>
      </section>
    </div>
  );
}
