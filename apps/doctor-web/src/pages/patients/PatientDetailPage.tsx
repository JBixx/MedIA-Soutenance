import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Video, MoreHorizontal, Phone, Mail, MapPin, Activity, ShieldAlert } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { fetchDoctorPatient } from '@/services/api/patients';
import { Patient } from '@/types';
import { getInitials } from '@/lib/utils';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MedicalRecordTab } from './components/MedicalRecordTab';
import { HistoryTab } from './components/HistoryTab';
import { DocumentsTab } from './components/DocumentsTab';

const statusConfig = {
  active: { label: 'Actif', className: 'bg-success-500 text-white' },
  urgent: { label: 'Urgent', className: 'bg-danger-500 text-white' },
  inactive: { label: 'Inactif', className: 'bg-gray-400 text-white' },
} as const;

export function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        const data = await fetchDoctorPatient(id);
        if (active) setPatient(data);
      } catch {
        if (active) setError('Impossible de charger ce dossier patient.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <p className="py-16 text-center text-sm text-[var(--text-secondary)]">Chargement du dossier...</p>;
  }

  if (error || !patient) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-white p-16 text-center">
        <h2 className="text-xl font-semibold text-gray-900">Patient non trouvé</h2>
        <p className="mt-2 text-gray-500">
          Le patient demandé n'existe pas dans la base, ou l'accès est refusé.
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

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-[var(--primary)]" />
              Informations cliniques clés
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="font-semibold text-slate-700">Dernière visite:</span> {patient.lastVisit}</p>
            <p><span className="font-semibold text-slate-700">Prochain RDV:</span> {patient.nextAppointment ?? 'Non planifié'}</p>
            <p><span className="font-semibold text-slate-700">Tension:</span> {patient.vitalSigns.bloodPressure}</p>
            <p><span className="font-semibold text-slate-700">Fréquence cardiaque:</span> {patient.vitalSigns.heartRate} bpm</p>
            <p><span className="font-semibold text-slate-700">Saturation O2:</span> {patient.vitalSigns.oxygenSaturation}%</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-[var(--primary)]" />
              Contact et facteurs de risque
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-slate-400" /> {patient.phone}</p>
            <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-400" /> {patient.email}</p>
            <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {patient.address}</p>
            <p><span className="font-semibold text-slate-700">Contact d'urgence:</span> {patient.emergencyContact.name} ({patient.emergencyContact.relation}) - {patient.emergencyContact.phone}</p>
            <p><span className="font-semibold text-slate-700">Allergies:</span> {patient.allergies.length > 0 ? patient.allergies.join(', ') : 'Aucune connue'}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="summary" className="w-full">
        <TabsList className="h-auto flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-white p-1.5">
          <TabsTrigger value="summary">Résumé</TabsTrigger>
          <TabsTrigger value="history">Historique</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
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
      </Tabs>
    </div>
  );
}
