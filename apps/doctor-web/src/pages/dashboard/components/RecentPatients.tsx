import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { mockPatients } from '@/mocks/patients.mock';
import { ROUTES } from '@/constants/routes';
import { getInitials } from '@/lib/utils';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const recentPatients = mockPatients.slice(0, 5);

const statusConfig: Record<
  string,
  { variant: 'success' | 'warning' | 'destructive' | 'secondary'; label: string }
> = {
  active: { variant: 'success', label: 'Actif' },
  urgent: { variant: 'destructive', label: 'Urgent' },
  inactive: { variant: 'secondary', label: 'Inactif' },
};

export function RecentPatients() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Patients Récents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1">
            {recentPatients.map((patient) => {
              const status = statusConfig[patient.status] ?? statusConfig.active;
              return (
                <li key={patient.id}>
                  <Link
                    to={`${ROUTES.PATIENT_DETAIL.replace(':id', patient.id)}`}
                    className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-gray-50"
                  >
                    <Avatar className="h-9 w-9">
                      <AvatarImage
                        src={patient.avatar}
                        alt={`${patient.firstName} ${patient.lastName}`}
                      />
                      <AvatarFallback>
                        {getInitials(patient.firstName, patient.lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {patient.firstName} {patient.lastName}
                      </p>
                      <p className="text-xs text-gray-500">
                        Dernière visite:{' '}
                        {format(new Date(patient.lastVisit), 'dd MMM yyyy', {
                          locale: fr,
                        })}
                      </p>
                    </div>
                    <Badge variant={status.variant} className="shrink-0">
                      {status.label}
                    </Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </motion.div>
  );
}
