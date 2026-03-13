import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { mockUpcomingConsultations } from '@/mocks/consultations.mock';
import { ROUTES } from '@/constants/routes';
import { getInitials } from '@/lib/utils';
import { Calendar } from 'lucide-react';
import type { Consultation } from '@/types';

const consultations = mockUpcomingConsultations.slice(0, 6);

const statusConfig: Record<
  string,
  { variant: 'success' | 'warning' | 'destructive' | 'secondary'; label: string }
> = {
  confirmed: { variant: 'success', label: 'Confirmé' },
  scheduled: { variant: 'warning', label: 'En attente' },
  in_progress: { variant: 'secondary', label: 'En cours' },
  completed: { variant: 'secondary', label: 'Terminé' },
  cancelled: { variant: 'secondary', label: 'Annulé' },
};

const typeLabels: Record<string, string> = {
  general: 'Général',
  followup: 'Suivi',
  urgent: 'Urgent',
  specialist: 'Spécialiste',
};

function getStatusConfig(status: Consultation['status']) {
  return statusConfig[status] ?? statusConfig.scheduled;
}

export function UpcomingConsultations() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      <Card className="shadow-card">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-lg font-semibold">
            Prochaines Consultations
          </CardTitle>
          <Link
            to={ROUTES.CONSULTATIONS}
            className="text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline"
          >
            Voir tout
          </Link>
        </CardHeader>
        <CardContent>
          {consultations.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Aucune consultation"
              description="Aucune consultation programmée pour le moment."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="pb-3 text-left text-xs font-medium uppercase text-gray-500">
                      Heure
                    </th>
                    <th className="pb-3 text-left text-xs font-medium uppercase text-gray-500">
                      Patient
                    </th>
                    <th className="pb-3 text-left text-xs font-medium uppercase text-gray-500">
                      Type
                    </th>
                    <th className="pb-3 text-left text-xs font-medium uppercase text-gray-500">
                      Statut
                    </th>
                    <th className="pb-3 text-right text-xs font-medium uppercase text-gray-500">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {consultations.map((consultation) => {
                    const status = getStatusConfig(consultation.status);
                    const [firstName, ...lastNameParts] =
                      consultation.patientName.split(' ');
                    const lastName = lastNameParts.join(' ');
                    return (
                      <tr
                        key={consultation.id}
                        className="border-b border-gray-100 transition-colors hover:bg-gray-50 last:border-0"
                      >
                        <td className="py-3 text-sm font-medium text-gray-900">
                          {consultation.time}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage
                                src={consultation.patientAvatar}
                                alt={consultation.patientName}
                              />
                              <AvatarFallback>
                                {getInitials(firstName, lastName)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium text-gray-900">
                              {consultation.patientName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3">
                          <Badge variant="outline">
                            {typeLabels[consultation.type] ?? consultation.type}
                          </Badge>
                        </td>
                        <td className="py-3">
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </td>
                        <td className="py-3 text-right">
                          {consultation.status === 'confirmed' ? (
                            <Button size="sm" asChild>
                              <Link
                                to={`${ROUTES.CONSULTATION_DETAIL.replace(':id', consultation.id)}`}
                              >
                                Démarrer
                              </Link>
                            </Button>
                          ) : consultation.status === 'scheduled' ? (
                            <Button size="sm" variant="outline">
                              Confirmer
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
