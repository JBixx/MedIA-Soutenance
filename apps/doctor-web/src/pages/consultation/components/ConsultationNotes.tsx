import { useState, useRef, useEffect } from 'react';

const TEMPLATES = [
  {
    label: 'Examen clinique normal',
    text: 'Examen clinique normal. Pas de signe d\'alerte. Pas de modification thérapeutique nécessaire.',
  },
  {
    label: 'Symptômes observés',
    text: 'Symptômes observés : [À compléter]. Évolution : [À compléter]. Traitement en cours : [À compléter].',
  },
  {
    label: 'Diagnostic',
    text: 'Diagnostic : [À compléter]. Étiologie : [À compléter]. Diagnostic différentiel éliminé : [À compléter].',
  },
  {
    label: 'Plan de traitement',
    text: 'Plan de traitement : 1) [À compléter]. 2) [À compléter]. 3) Suivi prévu dans [X] semaines/mois. Conseils hygiéno-diététiques : [À compléter].',
  },
];

export function ConsultationNotes() {
  const [notes, setNotes] = useState('');
  const [lastSaved, setLastSaved] = useState(5);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 300)}px`;
    }
  }, [notes]);

  // Simulated save indicator
  useEffect(() => {
    const interval = setInterval(() => {
      setLastSaved((prev) => (prev > 0 ? prev - 1 : 5));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const insertTemplate = (text: string) => {
    setNotes((prev) => (prev ? `${prev}\n\n${text}` : text));
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex flex-wrap gap-2">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.label}
            onClick={() => insertTemplate(tpl.text)}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:border-primary-300"
          >
            {tpl.label}
          </button>
        ))}
      </div>

      <textarea
        ref={textareaRef}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Rédigez vos notes de consultation..."
        className="min-h-[120px] flex-1 resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        rows={6}
      />

      <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
        <span>{notes.length} caractères</span>
        <span>Enregistré il y a {lastSaved}s</span>
      </div>
    </div>
  );
}
