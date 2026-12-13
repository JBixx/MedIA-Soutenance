import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { PrescriptionItem } from '@/services/api/prescriptions';

export interface PrescriptionDocumentData {
  reference?: string;
  createdAt?: string;
  prescriber: {
    name: string;
    specialty?: string | null;
    license_number?: string | null;
    phone?: string | null;
    address?: string | null;
  };
  facility?: string | null;
  patient: { name: string; age?: number | null; gender?: string | null; weight?: string | null };
  items: PrescriptionItem[];
  recommendations?: string | null;
  isLongTermCondition: boolean;
  renewals: number;
}

const GENDER: Record<string, string> = { F: 'Femme', M: 'Homme' };

/** Caducée stylisé (bâton d'Asclépios). */
function Caduceus({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 64" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <path d="M20 4v56" />
      <circle cx="20" cy="6" r="3" fill="currentColor" stroke="none" />
      <path d="M20 14c9 0 11 7 0 9s-11 9 0 10 11 8 0 10-9 7-4 9" />
      <path d="M24 13c3-3 7-2 8 1" />
    </svg>
  );
}

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center border-[1.5px] border-[#111827] text-[9px] font-bold leading-none">
      {checked ? '✕' : ''}
    </span>
  );
}

/**
 * Ordonnance au format papier (proportions A4), inspirée du modèle fourni :
 * prescripteur en haut à gauche, cadre « Coordonnées patient » à droite, case ALD,
 * corps de prescription, pied « informé / date et signature ».
 * Couleurs fixes (noir sur blanc) : identique à l'écran et à l'impression.
 */
export function PrescriptionDocument({ data, className }: { data: PrescriptionDocumentData; className?: string }) {
  const date = data.createdAt ? new Date(data.createdAt) : new Date();
  const items = data.items.filter((item) => item.medication.trim());

  return (
    <article
      className={cn(
        'prescription-sheet relative mx-auto flex aspect-[1/1.414] w-full max-w-[640px] flex-col bg-white p-[6%] font-sans text-[#111827] shadow-[0_20px_50px_-24px_rgba(15,23,42,0.45)] ring-1 ring-[#E5E7EB]',
        className
      )}
      style={{ fontSize: 'clamp(9px, 1.55vw, 12.5px)' }}
    >
      <header className="flex items-start justify-between gap-[4%]">
        <div className="flex gap-[3%]">
          <Caduceus className="h-[4.6em] w-[2.9em] shrink-0 text-[#111827]" />
          <div className="leading-snug">
            <p className="text-[1.35em] font-bold">{data.prescriber.name}</p>
            <p>{data.prescriber.specialty || 'Médecin spécialiste'}</p>
            {data.prescriber.license_number && <p>N° d’ordre : {data.prescriber.license_number}</p>}
            {data.prescriber.address && <p>{data.prescriber.address}</p>}
            {data.prescriber.phone && <p>Téléphone : {data.prescriber.phone}</p>}
            <p className="mt-[0.8em]">Téléconsultation MedIA Care{data.facility ? ` · ${data.facility}` : ''}</p>
          </div>
        </div>
        <div className="min-h-[9em] w-[38%] shrink-0 border-[1.5px] border-[#111827] px-[0.8em] py-[0.5em]">
          <p className="mb-[0.4em] text-center text-[#1D4ED8] underline underline-offset-2">Coordonnées Patient</p>
          <p className="font-semibold">{data.patient.name || '—'}</p>
          {data.patient.age != null && <p>{data.patient.age} ans</p>}
          {data.patient.gender && <p>{GENDER[data.patient.gender] ?? data.patient.gender}</p>}
          {data.patient.weight && <p>Poids : {data.patient.weight}</p>}
        </div>
      </header>

      <p className="mt-[1.6em] flex items-center gap-[0.6em] text-[0.85em]">
        <Checkbox checked={data.isLongTermCondition} />
        Prescription relative au traitement de l’Affection de Longue Durée
      </p>

      <div className="mt-[2em] flex-1">
        <p className="text-center text-[1.45em] font-bold tracking-[0.35em]">ORDONNANCE</p>
        <p className="mt-[0.4em] text-right">Le {format(date, 'd MMMM yyyy', { locale: fr })}</p>

        <ol className="mt-[1.2em] space-y-[1em]">
          {items.length === 0 && <li className="italic text-[#9CA3AF]">Ajoutez un médicament…</li>}
          {items.map((item, index) => (
            <li key={`${item.medication}-${index}`} className="flex gap-[0.8em]">
              <span className="font-bold text-[#1D4ED8]">{index + 1}.</span>
              <div>
                <p className="font-bold">
                  {item.medication}
                  {item.dosage ? ` — ${item.dosage}` : ''}
                </p>
                {(item.posology || item.duration) && (
                  <p>
                    {item.posology}
                    {item.duration ? `${item.posology ? ' · ' : ''}pendant ${item.duration}` : ''}
                  </p>
                )}
                {item.instructions && <p className="italic text-[#4B5563]">{item.instructions}</p>}
              </div>
            </li>
          ))}
        </ol>

        {data.recommendations && (
          <div className="mt-[1.4em]">
            <p className="font-semibold">Recommandations :</p>
            <p className="whitespace-pre-line text-[#374151]">{data.recommendations}</p>
          </div>
        )}
        {data.renewals > 0 && <p className="mt-[1em]">À renouveler {data.renewals} fois.</p>}
      </div>

      <footer className="mt-[1.5em] flex items-end justify-between gap-[4%] text-[0.9em]">
        <div className="space-y-[0.4em]">
          <p>Établissement informé</p>
          <p className="flex items-center gap-[0.6em] pl-[1em]">
            <Checkbox checked /> par messagerie MedIA Care
          </p>
          <p className="flex items-center gap-[0.6em] pl-[1em]">
            <Checkbox checked={false} /> par oral
          </p>
          {data.reference && <p className="pt-[0.4em] text-[0.85em] text-[#6B7280]">Réf. {data.reference}</p>}
        </div>
        <div className="text-right">
          <p>Date et signature</p>
          <p className="mt-[0.3em] font-['Brush_Script_MT',cursive] text-[1.9em] leading-none text-[#1D4ED8]">{data.prescriber.name}</p>
          <p className="text-[0.8em] text-[#6B7280]">Signature électronique · {format(date, 'dd/MM/yyyy')}</p>
        </div>
      </footer>
    </article>
  );
}
