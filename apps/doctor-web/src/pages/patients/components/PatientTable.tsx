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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface PatientTableProps {
  patients: Patient[];
  onViewDetail: (patient: Patient) => void;
  onConsult: (patient: Patient) => void;
}

const statusConfig = {
  active: { label: 'Actif', className: 'bg-success-500 text-white' },
  urgent: { label: 'Urgent', className: 'bg-danger-500 text-white' },
  inactive: { label: 'Inactif', className: 'bg-gray-400 text-white' },
} as const;

function PatientTableComponent({ patients, onViewDetail, onConsult }: PatientTableProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="cursor-pointer hover:text-gray-900">Avatar + Nom</TableHead>
            <TableHead className="cursor-pointer hover:text-gray-900">Âge</TableHead>
            <TableHead className="cursor-pointer hover:text-gray-900">Genre</TableHead>
            <TableHead className="cursor-pointer hover:text-gray-900">Dernier RDV</TableHead>
            <TableHead className="cursor-pointer hover:text-gray-900">Prochain RDV</TableHead>
            <TableHead className="cursor-pointer hover:text-gray-900">Statut</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((patient) => {
            const fullName = `${patient.firstName} ${patient.lastName}`;
            const genderLabel = patient.gender === 'M' ? 'Homme' : 'Femme';
            const status = statusConfig[patient.status];

            return (
              <TableRow
                key={patient.id}
                className="hover:bg-gray-50"
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarImage src={patient.avatar} alt={fullName} />
                      <AvatarFallback className="text-xs">
                        {getInitials(patient.firstName, patient.lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{fullName}</span>
                  </div>
                </TableCell>
                <TableCell>{patient.age} ans</TableCell>
                <TableCell>{genderLabel}</TableCell>
                <TableCell>{formatRelative(patient.lastVisit)}</TableCell>
                <TableCell>
                  {patient.nextAppointment
                    ? formatDateTime(patient.nextAppointment)
                    : '—'}
                </TableCell>
                <TableCell>
                  <Badge className={cn('text-xs', status.className)}>
                    {status.label}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onViewDetail(patient)}>
                        <FileText className="mr-2 h-4 w-4" />
                        Voir dossier
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onConsult(patient)}>
                        <Video className="mr-2 h-4 w-4" />
                        Consulter
                      </DropdownMenuItem>
                      <DropdownMenuItem>Modifier</DropdownMenuItem>
                      <DropdownMenuItem className="text-danger-600">
                        Archiver
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export const PatientTable = memo(PatientTableComponent);
