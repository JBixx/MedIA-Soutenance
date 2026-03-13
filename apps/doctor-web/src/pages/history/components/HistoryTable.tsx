import {
  Video,
  RefreshCw,
  AlertCircle,
  Stethoscope,
  MoreHorizontal,
  Eye,
  Download,
  VideoIcon,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Consultation } from '@/types';
import { cn } from '@/lib/utils';

interface HistoryTableProps {
  consultations: Consultation[];
  onViewDetails: (consultation: Consultation) => void;
}

const typeConfig = {
  general: { icon: Video, label: 'Vidéo', className: 'bg-primary-100 text-primary-700' },
  followup: { icon: RefreshCw, label: 'Suivi', className: 'bg-success-100 text-success-700' },
  urgent: { icon: AlertCircle, label: 'Urgence', className: 'bg-danger-100 text-danger-700' },
  specialist: { icon: Stethoscope, label: 'Spécialiste', className: 'bg-purple-100 text-purple-700' },
};

const statusConfig = {
  completed: { label: 'Complétée', className: 'bg-success-100 text-success-700' },
  cancelled: { label: 'Annulée', className: 'bg-danger-100 text-danger-700' },
  scheduled: { label: 'Planifiée', className: 'bg-gray-100 text-gray-700' },
  confirmed: { label: 'Confirmée', className: 'bg-primary-100 text-primary-700' },
  in_progress: { label: 'En cours', className: 'bg-warning-100 text-warning-700' },
};

export function HistoryTable({ consultations, onViewDetails }: HistoryTableProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date & Heure</TableHead>
            <TableHead>Patient</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Durée</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="w-[80px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {consultations.map((c) => {
            const typeCfg = typeConfig[c.type];
            const statusCfg = statusConfig[c.status];
            const TypeIcon = typeCfg.icon;

            return (
              <TableRow key={c.id} className="hover:bg-gray-50/80">
                <TableCell className="font-medium">
                  {c.date} à {c.time}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={c.patientAvatar} alt={c.patientName} />
                      <AvatarFallback className="text-xs">
                        {c.patientName.split(' ').map((n) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <span>{c.patientName}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className={cn('gap-1', typeCfg.className)}>
                    <TypeIcon className="h-3 w-3" />
                    {typeCfg.label}
                  </Badge>
                </TableCell>
                <TableCell>{c.duration} min</TableCell>
                <TableCell>
                  <Badge variant="secondary" className={statusCfg.className}>
                    {statusCfg.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onViewDetails(c)}>
                        <Eye className="mr-2 h-4 w-4" />
                        Voir détails
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Download className="mr-2 h-4 w-4" />
                        Télécharger rapport
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <VideoIcon className="mr-2 h-4 w-4" />
                        Re-consulter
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
