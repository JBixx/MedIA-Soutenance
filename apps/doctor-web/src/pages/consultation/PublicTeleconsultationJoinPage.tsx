import { FormEvent, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { VideoInterface } from './components/VideoInterface';
import { Button } from '@/components/ui/button';

export function PublicTeleconsultationJoinPage() {
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();
  const [name, setName] = useState('');
  const [joined, setJoined] = useState(false);
  const participantId = useMemo(() => `patient-${crypto.randomUUID()}`, []);

  if (!roomId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb]">
        <div className="preclinic-card p-6 text-center">
          <p className="text-sm text-[var(--text-secondary)]">Lien de consultation invalide.</p>
          <Button className="mt-4" onClick={() => navigate('/')}>Retour</Button>
        </div>
      </div>
    );
  }

  if (!joined) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (!name.trim()) return;
      setJoined(true);
    };

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4">
        <form onSubmit={submit} className="preclinic-card w-full max-w-md space-y-4 p-6">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Rejoindre la téléconsultation</h1>
          <p className="text-sm text-[var(--text-secondary)]">Salle: {roomId}</p>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Votre nom complet"
            className="h-11 w-full rounded-xl border border-[var(--border)] px-3 text-sm outline-none"
          />
          <Button type="submit" className="h-11 w-full bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
            Rejoindre maintenant
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#111827] p-3">
      <VideoInterface
        roomId={roomId}
        participantId={participantId}
        participantName={name}
        participantRole="patient"
        onLeave={() => navigate('/')}
      />
    </div>
  );
}

export default PublicTeleconsultationJoinPage;
