import React from 'react';
import { HealthTimeline } from './HealthTimeline';

interface HistoryTabProps {
  patientId?: string;
}

export function HistoryTab({ patientId }: HistoryTabProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6">
      <h3 className="mb-6 text-lg font-semibold text-gray-900">
        Historique médical
      </h3>
      <HealthTimeline patientId={patientId} />
    </div>
  );
}
