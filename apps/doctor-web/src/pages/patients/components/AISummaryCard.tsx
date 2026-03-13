import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { formatDateTime } from '@/utils/formatters';
import { Patient } from '@/types';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface AISummaryCardProps {
  patient: Patient;
}

function generateAISummary(patient: Patient): string {
  const conditions = patient.chronicConditions.join(', ') || 'Aucune';
  const allergies = patient.allergies.length > 0
    ? `Allergies connues: ${patient.allergies.join(', ')}. `
    : '';
  const meds = patient.currentMedications.length;
  const bp = patient.vitalSigns?.bloodPressure || 'N/A';

  return `Patient ${patient.gender === 'M' ? 'suivi' : 'suivie'} pour ${conditions}. ${allergies}Traitement actif avec ${meds} médicament(s). Tension artérielle récente: ${bp}. Dernière visite ${patient.lastVisit}. Surveillance recommandée selon protocole.`;
}

function getKeyPoints(patient: Patient): string[] {
  const points: string[] = [];
  if (patient.chronicConditions.length > 0) {
    points.push(`Pathologies chroniques: ${patient.chronicConditions.join(', ')}`);
  }
  if (patient.allergies.length > 0) {
    points.push(`Allergies: ${patient.allergies.join(', ')}`);
  }
  if (patient.currentMedications.length > 0) {
    points.push(`${patient.currentMedications.length} traitement(s) en cours`);
  }
  if (patient.vitalSigns) {
    points.push(`Signes vitaux: TA ${patient.vitalSigns.bloodPressure}, FC ${patient.vitalSigns.heartRate}/min`);
  }
  return points;
}

export function AISummaryCard({ patient }: AISummaryCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const summary = generateAISummary(patient);
  const keyPoints = getKeyPoints(patient);
  const confidenceScore = 87;
  const generatedDate = new Date().toISOString();

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="preclinic-card overflow-hidden border-[#d8eee9] bg-[linear-gradient(180deg,#f4fbf9_0%,#ffffff_55%)] p-0"
      >
        <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              Résumé IA du Dossier Médical
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {summary}
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {keyPoints.map((point, i) => (
                <li key={i} className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--text-secondary)]">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500"
                    aria-hidden
                  />
                  {point}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1 rounded-lg border border-[var(--border)] bg-white px-3 py-2">
                <p className="text-xs text-[var(--text-secondary)]">
                  Score de confiance: {confidenceScore}%
                </p>
                <Progress value={confidenceScore} className="h-2 w-32" />
                <p className="text-xs text-[var(--text-secondary)]">
                  Généré le {formatDateTime(generatedDate)}
                </p>
              </div>
              <Button
                variant="default"
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]"
              >
                Voir pré-diagnostic IA
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pré-diagnostic IA - {patient.firstName} {patient.lastName}</DialogTitle>
            <DialogDescription>
              Analyse générée par l'assistant IA MedIA Care. Ce pré-diagnostic est indicatif et doit être validé par le médecin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Résumé détaillé</h4>
              <p className="text-sm text-gray-700">{summary}</p>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Points clés</h4>
              <ul className="space-y-1">
                {keyPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500 mt-1.5" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs text-gray-500">
                Score de confiance: {confidenceScore}% • Généré le {formatDateTime(generatedDate)}
              </p>
              <Progress value={confidenceScore} className="mt-2 h-2" />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
