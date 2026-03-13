import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Video, MoreHorizontal, Download } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { mockPatients } from '@/mocks/patients.mock';
import { getInitials } from '@/lib/utils';
import { Patient } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AISummaryCard } from './components/AISummaryCard';
import { MedicalRecordTab } from './components/MedicalRecordTab';
import { HistoryTab } from './components/HistoryTab';
import { DocumentsTab } from './components/DocumentsTab';
import { cn } from '@/lib/utils';

interface LabResultItem {
  id: string;
  date: string;
  type: string;
  value: string;
  reference: string;
  status: 'normal' | 'abnormal';
}

const mockLabResults: LabResultItem[] = [
  { id: '1', date: '2025-02-05', type: 'Glycémie à jeun', value: '6.2 mmol/L', reference: '4.0 - 6.1', status: 'abnormal' },
  { id: '2', date: '2025-02-05', type: 'Cholestérol total', value: '5.1 mmol/L', reference: '< 5.2', status: 'normal' },
  { id: '3', date: '2025-02-05', type: 'HDL cholestérol', value: '1.2 mmol/L', reference: '> 1.0', status: 'normal' },
  { id: '4', date: '2025-02-05', type: 'LDL cholestérol', value: '3.0 mmol/L', reference: '< 3.4', status: 'normal' },
  { id: '5', date: '2025-02-05', type: 'Créatinine', value: '85 µmol/L', reference: '60 - 110', status: 'normal' },
  { id: '6', date: '2025-02-05', type: 'HbA1c', value: '6.8%', reference: '< 7.0', status: 'normal' },
];

const statusConfig = {
  active: { label: 'Actif', className: 'bg-success-500 text-white' },
  urgent: { label: 'Urgent', className: 'bg-danger-500 text-white' },
  inactive: { label: 'Inactif', className: 'bg-gray-400 text-white' },
} as const;

export function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const patient = mockPatients.find((p) => p.id === id);

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-white p-16 text-center">
        <h2 className="text-xl font-semibold text-gray-900">Patient non trouvé</h2>
        <p className="mt-2 text-gray-500">
          Le patient demandé n'existe pas ou a été archivé.
        </p>
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => navigate(ROUTES.PATIENTS)}
        >
          ← Retour aux patients
        </Button>
      </div>
    );
  }

  const fullName = `${patient.firstName} ${patient.lastName}`;
  const genderLabel = patient.gender === 'M' ? 'Homme' : 'Femme';
  const status = statusConfig[patient.status];
  const patientDetailKey = `patient_detail_access_${patient.id}`;

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button
        variant="ghost"
        onClick={() => navigate(ROUTES.PATIENTS)}
        className="-ml-2"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Retour aux patients
      </Button>

      {/* Header */}
      <div className="flex flex-col gap-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <Avatar className="h-20 w-20 shrink-0">
            <AvatarImage src={patient.avatar} alt={fullName} />
            <AvatarFallback className="text-2xl">
              {getInitials(patient.firstName, patient.lastName)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{fullName}</h1>
            <p className="text-gray-600">
              {patient.age} ans • {genderLabel}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="outline">Groupe sanguin: {patient.bloodGroup}</Badge>
              <Badge variant="outline">N° SS: {patient.insuranceNumber}</Badge>
              <Badge className={status.className}>{status.label}</Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              sessionStorage.setItem('consultation_allowed_patient', patient.id);
              sessionStorage.setItem(patientDetailKey, 'true');
              navigate(`/consultation/${patient.id}`);
            }}
          >
            <Video className="mr-2 h-4 w-4" />
            Démarrer consultation
          </Button>
          <Button variant="outline">Modifier</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Modifier</DropdownMenuItem>
              <DropdownMenuItem>Archiver</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* AI Summary */}
      <AISummaryCard patient={patient} />

      {/* Tabs */}
      <Tabs defaultValue="summary" className="w-full">
        <TabsList className="h-auto flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-white p-1.5">
          <TabsTrigger value="summary">Résumé</TabsTrigger>
          <TabsTrigger value="history">Historique</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
          <TabsTrigger value="lab">Résultats Labo</TabsTrigger>
        </TabsList>
        <TabsContent value="summary" className="mt-6">
          <MedicalRecordTab patient={patient} />
        </TabsContent>
        <TabsContent value="history" className="mt-6">
          <HistoryTab patientId={patient.id} />
        </TabsContent>
        <TabsContent value="documents" className="mt-6">
          <DocumentsTab />
        </TabsContent>
        <TabsContent value="prescriptions" className="mt-6">
          <div className="space-y-4">
            {patient.currentMedications.length > 0 ? (
              patient.currentMedications.map((med, idx) => (
                <Card key={idx}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{med.name}</CardTitle>
                      <Badge variant="success">Active</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Posologie: {med.dosage} • {med.frequency}
                    </p>
                    <p className="text-sm text-gray-500">
                      Prescrit par {med.prescribedBy} • Début: {med.startDate}
                    </p>
                    <Button variant="outline" size="sm" className="mt-2">
                      <Download className="mr-2 h-4 w-4" />
                      Télécharger ordonnance
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <p className="text-gray-500">Aucune prescription active</p>
            )}
          </div>
        </TabsContent>
        <TabsContent value="lab" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Résultats de laboratoire</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Analyse</TableHead>
                    <TableHead>Valeur</TableHead>
                    <TableHead>Référence</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockLabResults.map((result) => (
                    <TableRow key={result.id}>
                      <TableCell>{result.date}</TableCell>
                      <TableCell>{result.type}</TableCell>
                      <TableCell>{result.value}</TableCell>
                      <TableCell>{result.reference}</TableCell>
                      <TableCell>
                        <Badge
                          variant={result.status === 'normal' ? 'success' : 'destructive'}
                          className="text-xs"
                        >
                          {result.status === 'normal' ? 'Normal' : 'Anormal'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
