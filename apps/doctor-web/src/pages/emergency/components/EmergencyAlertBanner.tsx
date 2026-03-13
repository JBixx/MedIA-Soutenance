import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmergencyAlertBannerProps {
  count: number;
  onViewUrgencies?: () => void;
}

export function EmergencyAlertBanner({ count, onViewUrgencies }: EmergencyAlertBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || count === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 border-l-4 border-danger-500 bg-danger-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 shrink-0 animate-pulse text-danger-500" />
            <p className="font-medium text-danger-800">
              {count} nouvelle{count > 1 ? 's' : ''} urgence{count > 1 ? 's' : ''} nécessitent
              votre attention
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onViewUrgencies}
              className="border-danger-300 text-danger-700 hover:bg-danger-100"
            >
              Voir urgences
            </Button>
            <button
              onClick={() => setDismissed(true)}
              className="rounded p-1.5 text-danger-600 transition-colors hover:bg-danger-100"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
