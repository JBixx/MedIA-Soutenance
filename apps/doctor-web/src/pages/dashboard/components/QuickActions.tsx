import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Video,
  UserPlus,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

const actions = [
  {
    label: 'Nouvelle Consultation',
    icon: Video,
    href: ROUTES.CONSULTATIONS,
    color: 'bg-primary-50 text-primary-600 hover:bg-primary-100',
  },
  {
    label: 'Ajouter Patient',
    icon: UserPlus,
    href: ROUTES.PATIENTS,
    color: 'bg-success-50 text-success-600 hover:bg-success-100',
  },
  {
    label: 'Voir Urgences',
    icon: AlertCircle,
    href: ROUTES.EMERGENCY,
    color: 'bg-danger-50 text-danger-600 hover:bg-danger-100',
  },
  {
    label: 'Résumé IA',
    icon: Sparkles,
    href: ROUTES.DASHBOARD,
    color: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
  },
];

export function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Actions Rapides
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  to={action.href}
                  className={cn(
                    'flex flex-col items-center justify-center gap-2 rounded-lg p-4 transition-colors',
                    action.color
                  )}
                >
                  <Icon className="h-6 w-6" />
                  <span className="text-center text-sm font-medium">
                    {action.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
