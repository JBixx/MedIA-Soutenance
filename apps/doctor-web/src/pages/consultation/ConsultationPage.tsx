import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Copy, FileText, User, Pill } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { VideoInterface } from './components/VideoInterface';
import { ConsultationNotes } from './components/ConsultationNotes';
import { PrescriptionForm } from './components/PrescriptionForm';
import { PatientInfoSidebar } from './components/PatientInfoSidebar';
import { ConsultationTimer } from './components/ConsultationTimer';
import { ROUTES } from '@/constants/routes';
import { createTeleconsultationRoom } from '@/services/api/teleconsultation';
import { fetchDoctorPatient } from '@/services/api/patients';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/components/ui/toast';
import { MedicalLoadingScreen } from '@/components/common/MedicalLoadingScreen';
import type { Patient } from '@/types';

export function ConsultationPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const { success, error } = useToast();
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [sendReport, setSendReport] = useState(true);
  const [notesPreview] = useState('Examen clinique normal. Pas de signe d\'alerte.');
  const [roomId, setRoomId] = useState<string | null>(null);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [patientLoading, setPatientLoading] = useState(true);

  const allowedPatientId = sessionStorage.getItem('consultation_allowed_patient');
  const isAccessAllowed = Boolean(id && allowedPatientId === id);
  const doctorFullName = useMemo(() => {
    if (!user) return 'Médecin';
    return `Dr. ${user.firstName} ${user.lastName}`;
  }, [user]);

  useEffect(() => {
    if (!id || !isAccessAllowed) {
      setPatientLoading(false);
      return;
    }
    let mounted = true;
    void (async () => {
      setPatientLoading(true);
      try {
        const data = await fetchDoctorPatient(id);
        if (mounted) setPatient(data);
      } catch {
        if (mounted) setPatient(null);
      } finally {
        if (mounted) setPatientLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, isAccessAllowed]);

  useEffect(() => {
    if (!isAccessAllowed) return;
    let mounted = true;
    const bootRoom = async () => {
      setCreatingRoom(true);
      try {
        const response = await createTeleconsultationRoom();
        if (!mounted) return;
        setRoomId(response.room_id);
      } catch {
        if (!mounted) return;
        error('Impossible de créer la salle de téléconsultation.');
      } finally {
        if (mounted) setCreatingRoom(false);
      }
    };
    void bootRoom();
    return () => {
      mounted = false;
    };
  }, [error, isAccessAllowed]);

  if (!isAccessAllowed) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="preclinic-card max-w-xl p-6 text-center">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">Accès consultation restreint</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Pour demarrer une consultation, ouvrez d&apos;abord un patient depuis l&apos;onglet Patients et consultez son dossier.
          </p>
          <Button className="mt-5 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={() => navigate(ROUTES.PATIENTS)}>
            Aller vers Patients
          </Button>
        </div>
      </div>
    );
  }

  if (patientLoading) {
    return <MedicalLoadingScreen message="Chargement du dossier patient…" />;
  }

  if (!patient) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="preclinic-card max-w-xl p-6 text-center">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">Patient introuvable</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Ce dossier n&apos;existe pas dans la base ou l&apos;accès est refusé.
          </p>
          <Button className="mt-5 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={() => navigate(ROUTES.PATIENTS)}>
            Aller vers Patients
          </Button>
        </div>
      </div>
    );
  }

  const patientName = `${patient.firstName} ${patient.lastName}`;
  const prescriptionsCount = patient.currentMedications.length;

  const handleEndConsultation = () => {
    setEndModalOpen(false);
    navigate(ROUTES.DASHBOARD);
  };

  const patientJoinLink = roomId
    ? `${window.location.origin}/teleconsultation/join/${roomId}`
    : '';

  const copyPatientLink = async () => {
    if (!patientJoinLink) return;
    try {
      await navigator.clipboard.writeText(patientJoinLink);
      success('Lien patient copié.');
    } catch {
      error('Impossible de copier le lien.');
    }
  };

  return (
    <div className="flex h-screen flex-col bg-gray-100">
      {/* Top bar - no sidebar */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-6 shadow-sm">
        <div className="flex items-center gap-6">
          <img src="/images/logo.svg" alt="MedIA Care" className="h-8" />
          <ConsultationTimer />
          <span className="rounded-full bg-primary-100 px-3 py-1 text-sm font-medium text-primary-700">
            {patientName}
          </span>
          {roomId && (
            <div className="hidden items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 lg:flex">
              Salle: {roomId}
              <button
                type="button"
                onClick={() => void copyPatientLink()}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-[var(--primary)]"
              >
                <Copy className="h-3.5 w-3.5" />
                Copier lien patient
              </button>
            </div>
          )}
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setEndModalOpen(true)}
        >
          Terminer consultation
        </Button>
      </header>

      {/* Main area - 70% / 30% */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left - Video */}
        <div className="flex-[7] p-4">
          {creatingRoom || !roomId ? (
            <MedicalLoadingScreen className="h-full" message="Connexion à la téléconsultation…" />
          ) : (
            <VideoInterface
              roomId={roomId}
              participantId={user?.id ?? patient.id}
              participantName={doctorFullName}
              participantRole="doctor"
              meetingTitle={patientName}
              onLeave={() => setEndModalOpen(true)}
            />
          )}
        </div>

        {/* Right - Tabs sidebar */}
        <div className="flex w-[30%] min-w-[320px] flex-col border-l border-gray-200 bg-white">
          <Tabs defaultValue="notes" className="flex h-full flex-col">
            <TabsList className="mx-4 mt-4 shrink-0">
              <TabsTrigger value="notes" className="gap-2">
                <FileText className="h-4 w-4" />
                Notes
              </TabsTrigger>
              <TabsTrigger value="dossier" className="gap-2">
                <User className="h-4 w-4" />
                Dossier
              </TabsTrigger>
              <TabsTrigger value="prescription" className="gap-2">
                <Pill className="h-4 w-4" />
                Prescription
              </TabsTrigger>
            </TabsList>
            <div className="flex-1 overflow-y-auto p-4">
              <TabsContent value="notes" className="m-0 h-full">
                <ConsultationNotes />
              </TabsContent>
              <TabsContent value="dossier" className="m-0 h-full">
                <PatientInfoSidebar patient={patient} />
              </TabsContent>
              <TabsContent value="prescription" className="m-0 h-full">
                <PrescriptionForm />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>

      {/* End consultation modal */}
      <Dialog open={endModalOpen} onOpenChange={setEndModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Terminer la consultation</DialogTitle>
            <DialogDescription>
              Résumé de la consultation avant clôture.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="rounded-lg bg-gray-50 p-4 space-y-2">
              <p className="text-sm">
                <span className="font-medium text-gray-700">Durée :</span>{' '}
                <span className="text-gray-600">En cours...</span>
              </p>
              <p className="text-sm">
                <span className="font-medium text-gray-700">Notes :</span>{' '}
                <span className="text-gray-600 line-clamp-2">{notesPreview}</span>
              </p>
              <p className="text-sm">
                <span className="font-medium text-gray-700">Prescriptions :</span>{' '}
                <span className="text-gray-600">{prescriptionsCount} médicament(s)</span>
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="send-report"
                checked={sendReport}
                onCheckedChange={(checked) => setSendReport(checked === true)}
              />
              <label
                htmlFor="send-report"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Envoyer rapport au patient
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEndModalOpen(false)}>
              Continuer
            </Button>
            <Button variant="destructive" onClick={handleEndConsultation}>
              Confirmer et terminer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
