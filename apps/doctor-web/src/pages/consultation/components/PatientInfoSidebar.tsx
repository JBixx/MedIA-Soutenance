import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Patient } from '@/types';
import { cn } from '@/lib/utils';

interface PatientInfoSidebarProps {
  patient: Patient;
}

export function PatientInfoSidebar({ patient }: PatientInfoSidebarProps) {
  const [aiSummaryOpen, setAiSummaryOpen] = useState(false);

  const fullName = `${patient.firstName} ${patient.lastName}`;
  const genderLabel = patient.gender === 'M' ? 'Homme' : 'Femme';

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
        <Avatar className="h-14 w-14 shrink-0">
          <AvatarImage src={patient.avatar} alt={fullName} />
          <AvatarFallback className="text-lg">
            {patient.firstName.charAt(0)} {patient.lastName.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h3 className="font-semibold text-gray-900">{fullName}</h3>
          <p className="text-sm text-gray-500">
            {patient.age} ans • {genderLabel}
          </p>
        </div>
      </div>

      {/* Allergies */}
      {patient.allergies.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <AlertTriangle className="h-4 w-4 text-danger-500" />
            Allergies
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {patient.allergies.map((a) => (
              <Badge
                key={a}
                variant="destructive"
                className="bg-danger-100 text-danger-700 hover:bg-danger-100"
              >
                {a}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Chronic conditions */}
      {patient.chronicConditions.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Affections chroniques
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {patient.chronicConditions.map((c) => (
              <Badge key={c} variant="secondary">
                {c}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Current medications */}
      <div className="mt-4">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Traitements en cours
        </h4>
        {patient.currentMedications.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun traitement en cours</p>
        ) : (
          <ul className="space-y-1.5">
            {patient.currentMedications.map((med) => (
              <li
                key={med.name + med.dosage}
                className="text-sm text-gray-700"
              >
                <span className="font-medium">{med.name}</span>
                <span className="text-gray-500">
                  {' '} {med.dosage} - {med.frequency}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* AI Summary - collapsible */}
      <div className="mt-4">
        <button
          onClick={() => setAiSummaryOpen(!aiSummaryOpen)}
          className="flex w-full items-center justify-between rounded-lg bg-primary-50 px-3 py-2 text-left text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100"
        >
          <span>Résumé IA</span>
          {aiSummaryOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>
        {aiSummaryOpen && (
          <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
            <p>
              Patient présentant {patient.chronicConditions.length > 0 && patient.chronicConditions.join(', ')}.
              {patient.allergies.length > 0 && (
                <> Allergies notables : {patient.allergies.join(', ')}.</>
              )}
              Dernière visite : {patient.lastVisit}. Constantes vitales récentes dans les normes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
