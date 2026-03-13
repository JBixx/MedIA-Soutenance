import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Consultation } from '@/types';
import {
  Calendar,
  Clock,
  Video,
  RefreshCw,
  AlertCircle,
  Stethoscope,
  Download,
  FileText,
  BrainCircuit,
  Pill,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConsultationDetailModalProps {
  consultation: Consultation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const typeConfig: Record<string, { icon: typeof Video; label: string; color: string; bg: string }> = {
  general: { icon: Video, label: 'Vidéo', color: 'text-blue-700', bg: 'bg-blue-50' },
  followup: { icon: RefreshCw, label: 'Suivi', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  urgent: { icon: AlertCircle, label: 'Urgence', color: 'text-red-700', bg: 'bg-red-50' },
  specialist: { icon: Stethoscope, label: 'Spécialiste', color: 'text-purple-700', bg: 'bg-purple-50' },
};

export function ConsultationDetailModal({
  consultation,
  open,
  onOpenChange,
}: ConsultationDetailModalProps) {
  if (!consultation) return null;

  const typeCfg = typeConfig[consultation.type] ?? typeConfig.general;
  const TypeIcon = typeCfg.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl p-0">
        {/* Header */}
        <div className="border-b border-gray-100 px-6 pt-6 pb-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-gray-900">
              Détails de la consultation
            </DialogTitle>
          </DialogHeader>

          {/* Quick info bar */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
              <Calendar className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">{consultation.date}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
              <Clock className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">{consultation.time} &middot; {consultation.duration} min</span>
            </div>
            <Badge className={cn('gap-1.5', typeCfg.bg, typeCfg.color, 'border-0')}>
              <TypeIcon className="h-3.5 w-3.5" />
              {typeCfg.label}
            </Badge>
          </div>
        </div>

        <div className="space-y-5 px-6 py-5">
          {/* Notes */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-400" />
              <h4 className="text-sm font-bold text-gray-900">Notes cliniques</h4>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                {consultation.notes || 'Aucune note.'}
              </p>
            </div>
          </div>

          {/* Prescriptions */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Pill className="h-4 w-4 text-gray-400" />
              <h4 className="text-sm font-bold text-gray-900">Prescriptions</h4>
            </div>
            {consultation.prescriptions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50/30 px-4 py-6 text-center text-sm text-gray-400">
                Aucune prescription pour cette consultation
              </p>
            ) : (
              <div className="space-y-2">
                {consultation.prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">{rx.medication}</p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {rx.dosage} &middot; {rx.frequency} &middot; {rx.duration}
                        </p>
                      </div>
                      <Pill className="h-4 w-4 shrink-0 text-emerald-500" />
                    </div>
                    {rx.instructions && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] text-amber-700">
                        {rx.instructions}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Summary */}
          {consultation.aiSummary && (
            <div>
              <div className="mb-2 flex items-center gap-2">
                <BrainCircuit className="h-4 w-4 text-[#0c3c7c]" />
                <h4 className="text-sm font-bold text-gray-900">Résumé IA</h4>
              </div>
              <div className="rounded-xl border border-[#0c3c7c]/10 bg-[#0c3c7c]/[0.03] p-4">
                <p className="text-sm leading-relaxed text-gray-700">{consultation.aiSummary}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 text-xs"
            onClick={() => onOpenChange(false)}
          >
            Fermer
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-[#0c3c7c] text-xs hover:bg-[#0a3268]"
            onClick={() => alert('Téléchargement du rapport...')}
          >
            <Download className="h-3.5 w-3.5" />
            Télécharger rapport
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
