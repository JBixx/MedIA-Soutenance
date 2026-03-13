import React, { useState } from 'react';
import { Upload, FileText, FlaskConical, Image, Download, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export type DocumentType = 'prescription' | 'lab_result' | 'imaging' | 'other';

interface DocumentItem {
  id: string;
  name: string;
  type: DocumentType;
  date: string;
  size: string;
}

const typeConfig: Record<DocumentType, { icon: React.ElementType; label: string }> = {
  prescription: { icon: FileText, label: 'Ordonnances' },
  lab_result: { icon: FlaskConical, label: 'Résultats labo' },
  imaging: { icon: Image, label: 'Imagerie' },
  other: { icon: FileText, label: 'Autre' },
};

const mockDocuments: DocumentItem[] = [
  { id: '1', name: 'Ordonnance Metformine - 10/02/2025', type: 'prescription', date: '2025-02-10', size: '245 Ko' },
  { id: '2', name: 'Bilan sanguin complet - 05/02/2025', type: 'lab_result', date: '2025-02-05', size: '1.2 Mo' },
  { id: '3', name: 'Radiographie thoracique - 15/01/2025', type: 'imaging', date: '2025-01-15', size: '3.4 Mo' },
  { id: '4', name: 'Ordonnance Lisinopril - 01/03/2024', type: 'prescription', date: '2024-03-01', size: '198 Ko' },
  { id: '5', name: 'Glycémie à jeun - 20/01/2025', type: 'lab_result', date: '2025-01-20', size: '156 Ko' },
  { id: '6', name: 'Compte-rendu consultation - 10/02/2025', type: 'other', date: '2025-02-10', size: '89 Ko' },
];

const filterOptions: { value: string; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'prescription', label: 'Ordonnances' },
  { value: 'lab_result', label: 'Résultats labo' },
  { value: 'imaging', label: 'Imagerie' },
  { value: 'other', label: 'Autre' },
];

export function DocumentsTab() {
  const [filter, setFilter] = useState<string>('all');

  const filteredDocs =
    filter === 'all'
      ? mockDocuments
      : mockDocuments.filter((d) => d.type === filter);

  return (
    <div className="space-y-6">
      {/* Upload zone */}
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/50 p-12',
          'hover:border-primary-300 hover:bg-primary-50/30 transition-colors cursor-pointer'
        )}
      >
        <Upload className="h-12 w-12 text-gray-400" />
        <p className="mt-3 text-sm font-medium text-gray-600">
          Glissez vos fichiers ici
        </p>
        <p className="mt-1 text-xs text-gray-500">
          ou cliquez pour sélectionner
        </p>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setFilter(opt.value)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-medium transition-colors',
              filter === opt.value
                ? 'bg-primary-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Document grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredDocs.map((doc) => {
          const config = typeConfig[doc.type];
          const Icon = config.icon;

          return (
            <div
              key={doc.id}
              className="flex items-start gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-gray-900">{doc.name}</p>
                <p className="text-xs text-gray-500">
                  {doc.date} • {doc.size}
                </p>
                <div className="mt-2 flex gap-2">
                  <Button variant="ghost" size="sm" className="h-8 text-xs">
                    <Download className="mr-1 h-3.5 w-3.5" />
                    Télécharger
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-danger-600 hover:bg-danger-50"
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Supprimer
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
