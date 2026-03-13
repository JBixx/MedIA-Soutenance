import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { fetchDoctorById, updateDoctorReviewStatus, type AdminDoctorCandidate } from '@/services/api/admin';
import { isAxiosError } from 'axios';

export function AdminDoctorReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<AdminDoctorCandidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { success, error } = useToast();

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        setDoctor(await fetchDoctorById(id));
      } catch (err) {
        const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Candidature introuvable' : 'Candidature introuvable';
        error(message);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const handleDecision = async (status: 'validated' | 'rejected') => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await updateDoctorReviewStatus(id, status);
      setDoctor(updated);
      success(status === 'validated' ? 'Candidature validée' : 'Candidature rejetée');
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Action impossible' : 'Action impossible';
      error(message);
    } finally {
      setSaving(false);
    }
  };

  const backendOrigin = APP_CONFIG.API_BASE_URL.replace(/\/api\/v1\/?$/, '');

  if (loading) return <p className="text-sm text-[var(--text-secondary)]">Chargement du dossier candidature...</p>;
  if (!doctor) return <p className="text-sm text-[var(--text-secondary)]">Candidature introuvable.</p>;

  return (
    <div className="space-y-5">
      <Button variant="ghost" className="-ml-2" onClick={() => navigate(ROUTES.ADMIN_DOCTORS)}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Retour aux candidatures
      </Button>

      <section className="preclinic-card relative overflow-hidden border-0 px-6 py-7 md:px-8">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#2B8C7E_0%,#1E9E8E_100%)]" />
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:16px_16px]" />
        <div className="relative z-10 max-w-[66%] text-white">
          <h2 className="text-2xl font-semibold tracking-tight md:text-[30px]">Dossier de candidature</h2>
          <p className="mt-2 max-w-[620px] text-sm leading-6 text-white/85">
            Analyse détaillée de Dr. {doctor.first_name} {doctor.last_name} avant décision finale.
          </p>
        </div>
        <img src="/images/medecin11.png" alt="Candidature" className="absolute bottom-0 right-4 hidden h-[150px] w-[150px] object-contain md:block" />
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="preclinic-card rounded-[16px] p-5">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Informations du médecin</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Info label="Nom" value={`Dr. ${doctor.first_name} ${doctor.last_name}`} />
            <Info label="Email" value={doctor.email} />
            <Info label="Spécialité" value={doctor.specialty || 'Non précisée'} />
            <Info label="Hôpital" value={doctor.hospital || 'Non précisé'} />
            <Info label="Ville" value={doctor.city || 'Non précisée'} />
            <Info label="Téléphone" value={doctor.phone || 'Non renseigné'} />
          </div>
        </section>

        <section className="preclinic-card rounded-[16px] p-5">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Documents & conformité</h3>
          <div className="mt-4 space-y-2">
            <DocRow label="CV" href={doctor.cv_url} backendOrigin={backendOrigin} />
            <DocRow label="Lettre de motivation" href={doctor.motivation_letter_url} backendOrigin={backendOrigin} />
            <DocRow label="Diplôme" href={doctor.diploma_url} backendOrigin={backendOrigin} />
            <DocRow label="Document d'ordre" href={doctor.license_doc_url} backendOrigin={backendOrigin} />
          </div>
          <div className="mt-4">
            <Badge variant={doctor.status === 'validated' ? 'success' : doctor.status === 'pending' ? 'warning' : 'destructive'} className="rounded-full">
              Statut: {doctor.status === 'validated' ? 'Validé' : doctor.status === 'pending' ? 'En attente' : 'Rejeté'}
            </Badge>
          </div>
        </section>
      </div>

      <section className="preclinic-card rounded-[16px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Décision administrative</h3>
            <p className="text-sm text-[var(--text-secondary)]">Validez ou rejetez la candidature après revue complète.</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="rounded-full border-[#ffd9e2] px-5 text-[#e05573] hover:bg-[#fff2f5]"
              disabled={saving}
              onClick={() => void handleDecision('rejected')}
            >
              <XCircle className="mr-1 h-4 w-4" />
              Rejeter
            </Button>
            <Button
              className="rounded-full bg-[var(--primary)] px-5 shadow-[0_10px_20px_rgba(43,140,126,0.25)] hover:bg-[var(--primary-dark)]"
              disabled={saving}
              onClick={() => void handleDecision('validated')}
            >
              <CheckCircle2 className="mr-1 h-4 w-4" />
              Valider
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[#FBFCFD] px-3 py-2">
      <p className="text-xs text-[var(--text-secondary)]">{label}</p>
      <p className="text-sm font-semibold text-[var(--text-primary)]">{value}</p>
    </div>
  );
}

function DocRow({ label, href, backendOrigin }: { label: string; href?: string; backendOrigin: string }) {
  if (!href) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[#FBFCFD] px-3 py-2">
        <span className="text-sm text-[var(--text-primary)]">{label}</span>
        <span className="text-xs text-[var(--text-secondary)]">Non fourni</span>
      </div>
    );
  }
  return (
    <a
      href={`${backendOrigin}${href}`}
      target="_blank"
      rel="noreferrer"
      className="flex items-center justify-between rounded-xl border border-[#d9eee9] bg-[#f6fcfa] px-3 py-2 transition hover:bg-[#effaf6]"
    >
      <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)]">
        Ouvrir <ExternalLink className="h-3 w-3" />
      </span>
    </a>
  );
}
