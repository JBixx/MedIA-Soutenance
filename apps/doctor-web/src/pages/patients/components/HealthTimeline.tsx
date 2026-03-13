import React, { useState } from 'react';
import {
  Stethoscope,
  AlertCircle,
  Building2,
  FileSearch,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { formatDateTime } from '@/utils/formatters';
import { cn } from '@/lib/utils';

export type TimelineEventType = 'consultation' | 'emergency' | 'hospitalization' | 'exam';

interface TimelineEvent {
  id: string;
  date: string;
  type: TimelineEventType;
  title: string;
  doctor: string;
  notes: string;
}

const typeConfig: Record<
  TimelineEventType,
  { icon: React.ElementType; color: string; bgColor: string }
> = {
  consultation: {
    icon: Stethoscope,
    color: 'text-blue-600',
    bgColor: 'bg-blue-500',
  },
  emergency: {
    icon: AlertCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-500',
  },
  hospitalization: {
    icon: Building2,
    color: 'text-purple-600',
    bgColor: 'bg-purple-500',
  },
  exam: {
    icon: FileSearch,
    color: 'text-green-600',
    bgColor: 'bg-green-500',
  },
};

const mockTimelineEvents: TimelineEvent[] = [
  {
    id: '1',
    date: '2025-02-10T10:00:00',
    type: 'consultation',
    title: 'Consultation de suivi',
    doctor: 'Dr. Martin',
    notes: 'Contrôle glycémie et tension. Adaptation posologie Metformine. Patient stable.',
  },
  {
    id: '2',
    date: '2025-02-05T14:30:00',
    type: 'exam',
    title: 'Bilan sanguin complet',
    doctor: 'Labo Central',
    notes: 'HbA1c: 6.8%, créatinine normale. Cholestérol LDL à surveiller.',
  },
  {
    id: '3',
    date: '2025-01-28T09:00:00',
    type: 'consultation',
    title: 'Consultation cardiologie',
    doctor: 'Dr. Lefebvre',
    notes: 'ECG normal. Fibrillation auriculaire contrôlée sous traitement.',
  },
  {
    id: '4',
    date: '2025-01-15T16:00:00',
    type: 'emergency',
    title: 'Passage aux urgences',
    doctor: 'Dr. Dubois',
    notes: 'Douleur thoracique. Bilan cardiaque négatif. Probable anxiété.',
  },
  {
    id: '5',
    date: '2024-12-20T08:00:00',
    type: 'hospitalization',
    title: 'Hospitalisation courte',
    doctor: 'Dr. Simon',
    notes: 'Surveillance post-ajustement anticoagulant. Sortie à J2.',
  },
  {
    id: '6',
    date: '2024-12-10T11:00:00',
    type: 'exam',
    title: 'Échographie abdominale',
    doctor: 'Dr. Garnier',
    notes: 'Foie et vésicule normaux. Pas de lithiase.',
  },
  {
    id: '7',
    date: '2024-11-25T10:30:00',
    type: 'consultation',
    title: 'Consultation générale',
    doctor: 'Dr. Martin',
    notes: 'Renouvellement ordonnance. Bilan annuel diabète.',
  },
  {
    id: '8',
    date: '2024-11-05T15:00:00',
    type: 'exam',
    title: 'Radiographie thoracique',
    doctor: 'Dr. Vincent',
    notes: 'Poumons clairs. Pas d\'anomalie.',
  },
];

interface HealthTimelineProps {
  patientId?: string;
}

export function HealthTimeline({ patientId }: HealthTimelineProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const events = mockTimelineEvents;

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
      <div className="space-y-0">
        {events.map((event) => {
          const config = typeConfig[event.type];
          const Icon = config.icon;
          const isExpanded = expandedId === event.id;

          return (
            <div key={event.id} className="relative flex gap-4 pb-8 last:pb-0">
              <div
                className={cn(
                  'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white',
                  config.bgColor,
                  config.color
                )}
              >
                <Icon className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1 min-w-0 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-gray-500">
                      {formatDateTime(event.date)}
                    </p>
                    <h4 className="font-medium text-gray-900">{event.title}</h4>
                    <p className="text-sm text-gray-600">{event.doctor}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : event.id)
                    }
                    className="shrink-0 rounded p-1 text-gray-500 hover:bg-gray-100"
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {isExpanded && (
                  <p className="mt-3 border-t border-gray-100 pt-3 text-sm text-gray-600">
                    {event.notes}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
