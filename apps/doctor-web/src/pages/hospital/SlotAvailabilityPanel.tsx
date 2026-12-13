import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { AlertTriangle, CalendarClock, CheckCircle2, Loader2, UserRound } from 'lucide-react';
import type { SlotAvailability, SlotSuggestion } from '@/services/api/hospital';

interface Props {
  mode: 'auto' | 'manual';
  loading: boolean;
  data: SlotAvailability | null;
  /** Nom du spécialiste choisi (mode manuel). */
  specialistName?: string;
  onPickSlot: (slot: SlotSuggestion) => void;
  onPickSpecialist: (id: string) => void;
}

function dayLabel(localDate: string) {
  try {
    return format(parseISO(localDate), 'EEE d MMM', { locale: fr });
  } catch {
    return localDate;
  }
}

/** État du créneau choisi et alternatives (créneaux proposés, confrères disponibles). */
export function SlotAvailabilityPanel({ mode, loading, data, specialistName, onPickSlot, onPickSpecialist }: Props) {
  if (loading && !data) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-[#F9FAFB] px-4 py-3 text-sm text-[#6B7280]">
        <Loader2 className="h-4 w-4 animate-spin" /> Vérification des disponibilités…
      </p>
    );
  }
  if (!data) return null;

  const chosenStatus = mode === 'manual' ? data.specialist?.status : undefined;
  const ok = mode === 'manual' ? chosenStatus === 'available' : data.available_count > 0;

  if (ok) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-[#B7E4D9] bg-[#E8F6F3] px-4 py-3 text-sm text-[#1E6B5F]">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          {mode === 'manual'
            ? `${specialistName ?? 'Le spécialiste'} est disponible sur ce créneau.`
            : `${data.available_count} spécialiste${data.available_count > 1 ? 's' : ''} disponible${
                data.available_count > 1 ? 's' : ''
              } sur ce créneau : la demande sera envoyée au moins chargé.`}
        </p>
      </div>
    );
  }

  // Le créneau ne convient pas : message clair + propositions.
  const message =
    mode === 'manual'
      ? `${specialistName ?? 'Ce spécialiste'} n’est pas disponible sur ce créneau${
          chosenStatus === 'busy' ? ' (consultation déjà prévue)' : ' (hors de son planning)'
        }. Veuillez contacter un autre spécialiste ou choisir un autre horaire.`
      : 'Aucun spécialiste n’est disponible sur ce créneau. Choisissez l’un des créneaux ci-dessous.';
  const alternatives = mode === 'manual' ? data.available.filter((a) => a.id !== data.specialist?.id) : [];

  return (
    <div role="alert" className="space-y-3 rounded-xl border border-[#F5C2CF] bg-[#FFF5F7] px-4 py-3">
      <p className="flex items-start gap-2 text-sm font-medium text-[#B4234A]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        {message}
      </p>

      {alternatives.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Disponibles à cette heure</p>
          <div className="flex flex-wrap gap-2">
            {alternatives.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => onPickSpecialist(alt.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
              >
                <UserRound className="h-3.5 w-3.5" />
                {alt.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {data.suggestions.length > 0 ? (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
            {mode === 'manual' ? `Prochaines disponibilités de ${specialistName ?? 'ce spécialiste'}` : 'Créneaux proposés'}
          </p>
          <div className="flex flex-wrap gap-2">
            {data.suggestions.map((slot) => (
              <button
                key={slot.date}
                type="button"
                onClick={() => onPickSlot(slot)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                <span className="capitalize">{dayLabel(slot.local_date)}</span> · {slot.start_time}
                {mode === 'auto' && (
                  <span className="text-[#6B7280]">
                    ({slot.available_count} dispo.)
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      ) : (
        alternatives.length === 0 && (
          <p className="text-xs text-[#6B7280]">Aucune disponibilité trouvée sur les 7 prochains jours pour cette spécialité.</p>
        )
      )}
    </div>
  );
}
