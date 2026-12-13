import { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { VideoInterface } from './components/VideoInterface';
import { Button } from '@/components/ui/button';
import { RouteFallback } from '@/components/common/RouteFallback';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';

const ROOM_ID_RE = /^room-[A-Za-z0-9-]{4,64}$/;

/** Identifiant d'invité stable pour l'onglet : une reconnexion garde la même place. */
function guestIdFor(roomId: string) {
  const key = `meet-guest-${roomId}`;
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const created = `guest-${crypto.randomUUID()}`;
    sessionStorage.setItem(key, created);
    return created;
  } catch {
    return `guest-${crypto.randomUUID()}`;
  }
}

/**
 * Page ouverte via un lien d'invitation. Un compte connecté (spécialiste ou établissement)
 * entre directement en hôte ; toute autre personne passe par la salle d'attente.
 */
export function PublicTeleconsultationJoinPage() {
  const navigate = useNavigate();
  const { roomId = '' } = useParams<{ roomId: string }>();
  const { user, isAuthenticated, checkAuth, isLoading } = useAuthStore();
  const isStaff = isAuthenticated && (user?.role === 'hospital' || user?.role === 'doctor');
  const guestId = useMemo(() => guestIdFor(roomId), [roomId]);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  if (!ROOM_ID_RE.test(roomId)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-main)] px-4">
        <div className="preclinic-card p-6 text-center">
          <p className="text-sm text-[var(--text-secondary)]">Lien de consultation invalide.</p>
          <Button className="mt-4" onClick={() => navigate('/')}>Retour</Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <RouteFallback className="min-h-screen" />;
  }

  const leaveTarget = user?.role === 'hospital' ? ROUTES.HOSPITAL_REQUESTS : user?.role === 'doctor' ? ROUTES.REQUESTS : '/';

  return (
    <div className="h-[100dvh]">
      <VideoInterface
        key={isStaff ? `staff-${user?.id}` : guestId}
        roomId={roomId}
        participantId={isStaff && user ? user.id : guestId}
        participantName={isStaff && user ? `${user.firstName} ${user.lastName}`.trim() : ''}
        participantRole={isStaff && user ? (user.role === 'hospital' ? 'hospital' : 'doctor') : 'patient'}
        meetingTitle="Téléconsultation MedIA Care"
        guest={!isStaff}
        onLeave={() => navigate(leaveTarget)}
      />
    </div>
  );
}

export default PublicTeleconsultationJoinPage;
