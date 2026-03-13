import React from 'react';
import {
  Mail,
  Phone,
  MapPin,
  User,
  Heart,
  Activity,
  Thermometer,
  Scale,
  Droplets,
} from 'lucide-react';
import { Patient } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface MedicalRecordTabProps {
  patient: Patient;
}

const mockSurgeries = ['Appendicectomie (2010)', 'Chirurgie cataracte droite (2022)'];
const mockVaccinations = ['COVID-19 (3 doses)', 'Grippe 2024', 'DTP'];

function VitalSignItem({
  icon: Icon,
  label,
  value,
  unit,
  isAbnormal,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  unit?: string;
  isAbnormal?: boolean;
}) {
  return (
    <div className="preclinic-card preclinic-card-hover flex items-center gap-3 p-3 shadow-none">
      <div
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-lg',
          isAbnormal ? 'bg-danger-100 text-danger-600' : 'bg-primary-50 text-primary-600'
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className={cn('font-medium', isAbnormal && 'text-danger-600')}>
          {value} {unit}
        </p>
      </div>
    </div>
  );
}

export function MedicalRecordTab({ patient }: MedicalRecordTabProps) {
  const vs = patient.vitalSigns;
  const isBpAbnormal = vs && (parseInt(vs.bloodPressure.split('/')[0]) >= 140 || parseInt(vs.bloodPressure.split('/')[1]) >= 90);
  const isO2Abnormal = vs && vs.oxygenSaturation < 95;

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {/* Left column */}
      <div className="space-y-4">
        <Card className="preclinic-card border-[var(--border)] shadow-none">
          <CardHeader>
            <CardTitle>Informations Personnelles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Contact</p>
                <p className="font-medium">{patient.firstName} {patient.lastName}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Adresse</p>
                <p className="font-medium">{patient.address}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Téléphone</p>
                <p className="font-medium">{patient.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="font-medium">{patient.email}</p>
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[#fbfcfd] p-3">
              <p className="text-xs text-gray-500">Contact d'urgence</p>
              <p className="font-medium">{patient.emergencyContact.name}</p>
              <p className="text-sm text-gray-600">{patient.emergencyContact.phone}</p>
              <p className="text-sm text-gray-500">{patient.emergencyContact.relation}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="preclinic-card border-[var(--border)] shadow-none">
          <CardHeader>
            <CardTitle>Antécédents Médicaux</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="mb-2 text-xs text-gray-500">Pathologies chroniques</p>
              <div className="flex flex-wrap gap-2">
                {patient.chronicConditions.length > 0 ? (
                  patient.chronicConditions.map((c) => (
                    <Badge key={c} variant="secondary">
                      {c}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-gray-500">Aucune</span>
                )}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs text-gray-500">Allergies</p>
              <div className="flex flex-wrap gap-2">
                {patient.allergies.length > 0 ? (
                  patient.allergies.map((a) => (
                    <Badge key={a} variant="destructive">
                      {a}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-gray-500">Aucune connue</span>
                )}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs text-gray-500">Chirurgies</p>
              <ul className="list-inside list-disc text-sm text-gray-700">
                {mockSurgeries.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-xs text-gray-500">Vaccinations</p>
              <ul className="list-inside list-disc text-sm text-gray-700">
                {mockVaccinations.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right column */}
      <div className="space-y-4">
        <Card className="preclinic-card border-[var(--border)] shadow-none">
          <CardHeader>
            <CardTitle>Traitements Actuels</CardTitle>
          </CardHeader>
          <CardContent>
            {patient.currentMedications.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Médicament</TableHead>
                    <TableHead>Posologie</TableHead>
                    <TableHead>Fréquence</TableHead>
                    <TableHead>Prescripteur</TableHead>
                    <TableHead>Début</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {patient.currentMedications.map((med) => (
                    <TableRow key={med.name}>
                      <TableCell className="font-medium">{med.name}</TableCell>
                      <TableCell>{med.dosage}</TableCell>
                      <TableCell>{med.frequency}</TableCell>
                      <TableCell>{med.prescribedBy}</TableCell>
                      <TableCell>{med.startDate}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-gray-500">Aucun traitement en cours</p>
            )}
          </CardContent>
        </Card>

        <Card className="preclinic-card border-[var(--border)] shadow-none">
          <CardHeader>
            <CardTitle>Signes Vitaux Récents</CardTitle>
          </CardHeader>
          <CardContent>
            {vs ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <VitalSignItem
                  icon={Activity}
                  label="Tension artérielle"
                  value={vs.bloodPressure}
                  isAbnormal={isBpAbnormal}
                />
                <VitalSignItem
                  icon={Heart}
                  label="Fréquence cardiaque"
                  value={vs.heartRate}
                  unit="bpm"
                />
                <VitalSignItem
                  icon={Thermometer}
                  label="Température"
                  value={vs.temperature}
                  unit="°C"
                />
                <VitalSignItem
                  icon={Scale}
                  label="Poids"
                  value={vs.weight}
                  unit="kg"
                />
                <VitalSignItem
                  icon={Droplets}
                  label="Saturation O2"
                  value={vs.oxygenSaturation}
                  unit="%"
                  isAbnormal={isO2Abnormal}
                />
              </div>
            ) : (
              <p className="text-sm text-gray-500">Données non disponibles</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
