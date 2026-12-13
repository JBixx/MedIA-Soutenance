import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RouteFallback } from '@/components/common/RouteFallback';
import { ROUTES } from '@/constants/routes';
import { getApiErrorMessage } from '@/services/api/auth';
import { fetchHospitalRequests, type HospitalAppointment } from '@/services/api/hospital';
import { getAppointmentTeleconsultationRoom } from '@/services/api/teleconsultation';
import { VideoInterface } from '@/pages/consultation/components/VideoInterface';
import { useAuthStore } from '@/store/authStore';

/**
 * Salle de téléconsultation côté établissement.
 * La salle (room_id) est obtenue auprès de l'API : seul l'établissement demandeur
 * et le spécialiste assigné y ont accès.
 */
export function HospitalTeleconsultationPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [roomId, setRoomId] = useState<string | null>(null);
  const [appointment, setAppointment] = useState<HospitalAppointment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [room, requests] = await Promise.all([
          getAppointmentTeleconsultationRoom(id),
          fetchHospitalRequests(),
        ]);
        if (!active) return;
        setRoomId(room.room_id);
        setAppointment(requests.find((req) => req.id === id) ?? null);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Impossible d’ouvrir cette téléconsultation.'));
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="preclinic-card mx-auto max-w-lg space-y-4 p-6 text-center">
        <Video className="mx-auto h-8 w-8 text-[var(--primary)]" />
        <p className="text-sm text-red-600">{error}</p>
        <Button asChild variant="outline">
          <Link to={ROUTES.HOSPITAL_REQUESTS}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour à la file
          </Link>
        </Button>
      </div>
    );
  }

  if (!roomId || !user) {
    return <RouteFallback className="min-h-[60vh]" />;
  }

  return (
    <div className="fixed inset-0 z-[80]">
      <VideoInterface
        key={roomId}
        roomId={roomId}
        participantId={user.id}
        participantName={`${user.firstName} ${user.lastName}`.trim()}
        participantRole="hospital"
        meetingTitle={appointment?.patient_name || 'Téléconsultation hôpital'}
        onLeave={() => navigate(ROUTES.HOSPITAL_REQUESTS)}
      />
    </div>
  );
}
