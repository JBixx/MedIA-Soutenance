import React, { memo } from 'react';
import { MoreHorizontal, FileText, Video } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInitials } from '@/lib/utils';
import { formatRelative } from '@/utils/formatters';
import { formatDateTime } from '@/utils/formatters';
import { Patient } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface PatientCardProps {
  patient: Patient;
  onViewDetail: (patient: Patient) => void;
  onConsult: (patient: Patient) => void;
}

const statusConfig = {
  active: { label: 'Actif', className: 'bg-success-500 text-white' },
  urgent: { label: 'Urgent', className: 'bg-danger-500 text-white animate-pulse' },
  inactive: { label: 'Inactif', className: 'bg-gray-400 text-white' },
} as const;

function PatientCardComponent({ patient, onViewDetail, onConsult }: PatientCardProps) {
  const fullName = `${patient.firstName} ${patient.lastName}`;
  const genderLabel = patient.gender === 'M' ? 'Homme' : 'Femme';
  const status = statusConfig[patient.status];

  return (
    <div
      className={cn(
        'group rounded-lg border border-gray-200 bg-white p-6 shadow-card transition-all duration-200',
        'hover:shadow-card-hover hover:-translate-y-0.5'
      )}
    >
      {/* Top: Avatar + Status */}
      <div className="flex items-start justify-between gap-3">
        <Avatar className="h-16 w-16 shrink-0">
          <AvatarImage src={patient.avatar} alt={fullName} />
          <AvatarFallback className="text-lg">
            {getInitials(patient.firstName, patient.lastName)}
          </AvatarFallback>
        </Avatar>
        <Badge className={cn('shrink-0', status.className)}>{status.label}</Badge>
      </div>

      {/* Body */}
      <div className="mt-4 space-y-2">
        <h3 className="font-bold text-gray-900">{fullName}</h3>
        <p className="text-sm text-gray-500">
          {patient.age} ans {genderLabel}
        </p>
        <p className="text-sm text-gray-500">
          Dernière visite: {formatRelative(patient.lastVisit)}
        </p>
        {patient.nextAppointment && (
          <p className="text-sm text-primary-600 font-medium">
            Prochain RDV: {formatDateTime(patient.nextAppointment)}
          </p>
        )}
      </div>

      {/* Tags row */}
      <div className="mt-4 flex flex-wrap gap-2">
        {patient.chronicConditions.map((condition) => (
          <Badge key={condition} variant="secondary" className="text-xs">
            {condition}
          </Badge>
        ))}
        {patient.allergies.map((allergy) => (
          <Badge key={allergy} variant="destructive" className="text-xs">
            {allergy}
          </Badge>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-6 flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => onViewDetail(patient)}
        >
          <FileText className="mr-2 h-4 w-4" />
          Voir dossier
        </Button>
        <Button variant="default" size="sm" onClick={() => onConsult(patient)}>
          <Video className="mr-2 h-4 w-4" />
          Consulter
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <MoreHorizontal className="h-4 w-4" />
              <span className="sr-only">Menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>
              Modifier
            </DropdownMenuItem>
            <DropdownMenuItem className="text-danger-600">
              Archiver
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export const PatientCard = memo(PatientCardComponent);
