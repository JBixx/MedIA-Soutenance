import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { HeroBanner } from '@/components/ui/HeroBanner';
import { KPICard } from '@/components/ui/KPICard';
import { useToast } from '@/components/ui/toast';
import { fetchDoctorsForReview, type AdminDoctorCandidate } from '@/services/api/admin';
import { isAxiosError } from 'axios';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { ROUTES } from '@/constants/routes';

const statusLabel: Record<string, string> = {
  pending: 'En attente',
  validated: 'Validé',
  rejected: 'Rejeté',
};

export function AdminDoctorsValidationPage() {
  const [doctors, setDoctors] = useState<AdminDoctorCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'pending' | 'validated' | 'rejected'>('pending');
  const { error } = useToast();
  const navigate = useNavigate();

  const loadDoctors = async () => {
    setLoading(true);
    try {
      const response = await fetchDoctorsForReview(selectedStatus === 'all' ? undefined : selectedStatus);
      setDoctors(response);
    } catch (err) {
      const message = isAxiosError(err)
        ? err.response?.data?.detail ?? "Impossible de charger les validations d'administration"
        : "Impossible de charger les validations d'administration";
      error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDoctors();
  }, [selectedStatus]);

  const pendingCount = useMemo(() => doctors.filter((doctor) => doctor.status === 'pending').length, [doctors]);

  const goToReview = (doctorId: string) => {
    navigate(ROUTES.ADMIN_DOCTOR_REVIEW.replace(':id', doctorId));
  };

  return (
    <div className="space-y-5">
      <HeroBanner
        title="Validation des comptes médecins"
        subtitle="Analysez chaque candidature en détail avant de valider ou rejeter."
        actionLabel="Rafraîchir"
        onAction={() => void loadDoctors()}
        imageSrc="/images/medecin13.webp"
        imageAlt="Illustration validation"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KPICard title="En attente" value={pendingCount} icon={ShieldCheck} trendLabel={`${pendingCount} dossiers`} tone="teal" />
        <KPICard
          title="Validés"
          value={doctors.filter((d) => d.status === 'validated').length}
          icon={CheckCircle2}
          trendLabel="+12%"
          tone="pink"
          chartType="bar"
        />
        <KPICard
          title="Rejetés"
          value={doctors.filter((d) => d.status === 'rejected').length}
          icon={XCircle}
          trendLabel="-3%"
          trendPositive={false}
          tone="yellow"
        />
      </div>

      <section className="preclinic-card overflow-hidden rounded-[16px]">
        <header className="flex flex-row items-center justify-between border-b border-[var(--border)] bg-[#FCFDFE] px-5 py-4">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">Liste des candidatures</h3>
          <Badge className="rounded-full bg-[#FFF6DC] px-3 py-1 text-[#D5A620] hover:bg-[#FFF6DC]">{pendingCount} en attente</Badge>
        </header>
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending', 'validated', 'rejected'] as const).map((status) => (
              <Button
                key={status}
                type="button"
                size="sm"
                variant={selectedStatus === status ? 'default' : 'outline'}
                onClick={() => setSelectedStatus(status)}
                className={selectedStatus === status ? 'rounded-full bg-[var(--primary)] px-4 hover:bg-[var(--primary-dark)]' : 'rounded-full px-4'}
              >
                {status === 'all' ? 'Tous' : statusLabel[status]}
              </Button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-gray-500">Chargement des candidatures...</p>
          ) : doctors.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune candidature trouvée.</p>
          ) : (
            <div className="overflow-x-auto rounded-[14px] border border-[var(--border)]">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[#fbfcfd]">
                    <th className="py-3 pl-4 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Médecin</th>
                    <th className="py-3 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Spécialité</th>
                    <th className="py-3 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Ville</th>
                    <th className="py-3 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Statut</th>
                    <th className="py-3 pr-4 text-right text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doctor) => (
                    <tr
                      key={doctor.id}
                      className="cursor-pointer border-b border-[var(--border)] last:border-0 hover:bg-[#F8FBFB]"
                      onClick={() => goToReview(doctor.id)}
                    >
                      <td className="py-3 pl-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            Dr. {doctor.first_name} {doctor.last_name}
                          </span>
                          <span className="text-xs text-[var(--text-secondary)]">{doctor.email}</span>
                        </div>
                      </td>
                      <td className="py-3 text-sm text-[var(--text-secondary)]">{doctor.specialty || 'Non précisée'}</td>
                      <td className="py-3 text-sm text-[var(--text-secondary)]">{doctor.city || '—'}</td>
                      <td className="py-3">
                        <Badge variant={doctor.status === 'validated' ? 'success' : doctor.status === 'pending' ? 'warning' : 'destructive'}>
                          {statusLabel[doctor.status] ?? doctor.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full border-[var(--border)] px-4"
                          onClick={(e) => {
                            e.stopPropagation();
                            goToReview(doctor.id);
                          }}
                        >
                          Voir
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
