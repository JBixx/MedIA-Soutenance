import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface MedicationEntry {
  id: string;
  name: string;
  dosage: string;
  dosageUnit: string;
  frequency: string;
  duration: string;
  durationUnit: string;
  instructions: string;
}

const FREQUENCY_OPTIONS = [
  { value: '1x/jour', label: '1x/jour' },
  { value: '2x/jour', label: '2x/jour' },
  { value: '3x/jour', label: '3x/jour' },
  { value: 'autre', label: 'Autre' },
];

const DURATION_UNITS = [
  { value: 'jours', label: 'jours' },
  { value: 'semaines', label: 'semaines' },
  { value: 'mois', label: 'mois' },
];

export function PrescriptionForm() {
  const [medications, setMedications] = useState<MedicationEntry[]>([]);

  const addMedication = () => {
    setMedications((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: '',
        dosage: '',
        dosageUnit: 'mg',
        frequency: '1x/jour',
        duration: '',
        durationUnit: 'jours',
        instructions: '',
      },
    ]);
  };

  const removeMedication = (id: string) => {
    setMedications((prev) => prev.filter((m) => m.id !== id));
  };

  const updateMedication = (id: string, field: keyof MedicationEntry, value: string) => {
    setMedications((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const generatePDF = () => {
    // TODO: Implement PDF generation
    alert('Génération de l\'ordonnance PDF...');
  };

  return (
    <div className="flex h-full flex-col">
      <Button
        variant="outline"
        size="sm"
        onClick={addMedication}
        className="mb-4 w-fit"
      >
        <Plus className="mr-2 h-4 w-4" />
        Ajouter un médicament
      </Button>

      <div className="flex-1 space-y-4 overflow-y-auto">
        {medications.length === 0 ? (
          <p className="text-gray-500 text-sm">
            Aucun médicament ajouté. Cliquez sur « Ajouter un médicament » pour commencer.
          </p>
        ) : (
          medications.map((med) => (
            <div
              key={med.id}
              className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex-1 space-y-2">
                  <Input
                    placeholder="Nom du médicament"
                    value={med.name}
                    onChange={(e) => updateMedication(med.id, 'name', e.target.value)}
                    className="font-medium"
                  />
                  <div className="flex gap-2">
                    <Input
                      placeholder="Dosage"
                      value={med.dosage}
                      onChange={(e) => updateMedication(med.id, 'dosage', e.target.value)}
                      className="w-24"
                    />
                    <Select
                      value={med.dosageUnit}
                      onValueChange={(v) => updateMedication(med.id, 'dosageUnit', v)}
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mg">mg</SelectItem>
                        <SelectItem value="g">g</SelectItem>
                        <SelectItem value="µg">µg</SelectItem>
                        <SelectItem value="ml">ml</SelectItem>
                        <SelectItem value="UI">UI</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Select
                    value={med.frequency}
                    onValueChange={(v) => updateMedication(med.id, 'frequency', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Fréquence" />
                    </SelectTrigger>
                    <SelectContent>
                      {FREQUENCY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Durée"
                      value={med.duration}
                      onChange={(e) => updateMedication(med.id, 'duration', e.target.value)}
                      className="w-20"
                    />
                    <Select
                      value={med.durationUnit}
                      onValueChange={(v) => updateMedication(med.id, 'durationUnit', v)}
                    >
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DURATION_UNITS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <textarea
                    placeholder="Instructions spéciales"
                    value={med.instructions}
                    onChange={(e) => updateMedication(med.id, 'instructions', e.target.value)}
                    className={cn(
                      'min-h-[60px] w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm',
                      'placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500'
                    )}
                    rows={2}
                  />
                </div>
                <button
                  onClick={() => removeMedication(med.id)}
                  className="rounded p-1.5 text-danger-500 transition-colors hover:bg-danger-50"
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {medications.length > 0 && (
        <Button
          onClick={generatePDF}
          className="mt-4 w-full"
        >
          Générer ordonnance PDF
        </Button>
      )}
    </div>
  );
}
