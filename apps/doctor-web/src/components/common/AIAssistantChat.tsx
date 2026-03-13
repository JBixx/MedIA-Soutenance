import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, BrainCircuit } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

const quickSuggestions = [
  'Résumer la consultation',
  'Suggestions diagnostic',
  'Vérifier interactions',
  'Générer ordonnance',
];

const botResponses: Record<string, string> = {
  'Résumer la consultation':
    'Voici le résumé : Le patient présente des symptômes stables. Les constantes vitales sont dans les normes. Le traitement actuel est bien toléré. Aucune modification thérapeutique n\'est nécessaire à ce stade.',
  'Suggestions diagnostic':
    'Sur la base des symptômes décrits, voici les pistes diagnostiques les plus probables :\n1. Rhinopharyngite virale\n2. Allergie saisonnière\n3. Sinusite chronique\n\nJe recommande un examen ORL complémentaire pour affiner le diagnostic.',
  'Vérifier interactions':
    'Aucune interaction médicamenteuse majeure détectée entre les traitements en cours. Cependant, surveillez l\'association Metformine + Ramipril qui peut potentialiser le risque d\'hypoglycémie chez les patients âgés.',
  'Générer ordonnance':
    'Ordonnance générée avec succès. Vous pouvez la consulter et la modifier dans l\'onglet "Documents" du dossier patient avant impression.',
};

function getAutoReply(userMsg: string): string {
  for (const [key, val] of Object.entries(botResponses)) {
    if (userMsg.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return 'Merci pour votre question. Je suis en train d\'analyser les données disponibles. En tant qu\'assistant IA, je peux vous aider avec les résumés de consultation, les suggestions de diagnostic, la vérification des interactions médicamenteuses et la génération d\'ordonnances.';
}

export function AIAssistantChat() {
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      text: `Bonjour Dr. ${user?.lastName ?? 'Docteur'} ! Je suis votre assistant IA MedIA Care. Comment puis-je vous aider aujourd'hui ?`,
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const reply = getAutoReply(text);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: reply,
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
      setIsTyping(false);
    }, 1200 + Math.random() * 800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {/* Floating trigger button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#0c3c7c] text-white shadow-xl shadow-[#0c3c7c]/30 transition-all hover:scale-105 hover:shadow-2xl hover:shadow-[#0c3c7c]/40 focus:outline-none"
            aria-label="Ouvrir l'assistant IA"
          >
            <BrainCircuit className="h-6 w-6" />
            {/* Ping notification dot */}
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-500" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed bottom-6 right-6 z-50 flex h-[520px] w-[380px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/15 ring-1 ring-black/5"
          >
            {/* ── Header ── */}
            <div className="flex items-center gap-3 bg-[#0c3c7c] px-5 py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                <BrainCircuit className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-[15px] font-bold text-white">Assistant IA</h3>
                <p className="text-[11px] text-white/60">MedIA Care</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* ── Messages area ── */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" style={{ scrollbarWidth: 'thin' }}>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'bot' && (
                    <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0c3c7c]/10">
                      <BrainCircuit className="h-3.5 w-3.5 text-[#0c3c7c]" />
                    </div>
                  )}
                  <div className="max-w-[75%]">
                    <p className="mb-0.5 text-[10px] font-medium text-gray-400">
                      {msg.sender === 'user' ? 'Vous' : 'Assistant IA'}
                    </p>
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        msg.sender === 'user'
                          ? 'rounded-br-md bg-[#0c3c7c] text-white'
                          : 'rounded-bl-md bg-gray-100 text-gray-800'
                      }`}
                    >
                      {msg.text.split('\n').map((line, i) => (
                        <span key={i}>
                          {line}
                          {i < msg.text.split('\n').length - 1 && <br />}
                        </span>
                      ))}
                    </div>
                    <p className="mt-0.5 text-[9px] text-gray-300 px-1">
                      {formatTime(msg.timestamp)}
                    </p>
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0c3c7c]/10">
                    <BrainCircuit className="h-3.5 w-3.5 text-[#0c3c7c]" />
                  </div>
                  <div className="rounded-2xl rounded-bl-md bg-gray-100 px-4 py-3">
                    <div className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '0ms' }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '150ms' }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* ── Quick suggestions ── */}
            {messages.length <= 1 && (
              <div className="flex flex-wrap gap-1.5 border-t border-gray-100 px-4 py-2.5">
                {quickSuggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="rounded-full bg-[#0c3c7c]/5 px-3 py-1.5 text-[11px] font-medium text-[#0c3c7c] transition-colors hover:bg-[#0c3c7c]/10"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* ── Input area ── */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-gray-100 bg-gray-50/50 px-4 py-3"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Posez votre question..."
                className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0c3c7c] text-white transition-all hover:bg-[#0a3268] disabled:opacity-40 disabled:hover:bg-[#0c3c7c]"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
