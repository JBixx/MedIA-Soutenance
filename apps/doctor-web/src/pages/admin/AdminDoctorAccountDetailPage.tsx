import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, ShieldBan, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { deleteDoctorAccount, fetchDoctorById, updateDoctorAccount, type AdminDoctorCandidate } from '@/services/api/admin';
import { isAxiosError } from 'axios';

export function AdminDoctorAccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [doctor, setDoctor] = useState<AdminDoctorCandidate | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    specialty: '',
    city: '',
    hospital: '',
  });

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await fetchDoctorById(id);
        setDoctor(data);
        setForm({
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          specialty: data.specialty || '',
          city: data.city || '',
          hospital: data.hospital || '',
        });
      } catch (err) {
        const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Compte introuvable' : 'Compte introuvable';
        error(message);
      }
    };
    void load();
  }, [id]);

  const backendOrigin = APP_CONFIG.API_BASE_URL.replace(/\/api\/v1\/?$/, '');

  const save = async () => {
    if (!doctor) return;
    setSaving(true);
    try {
      const updated = await updateDoctorAccount(doctor.id, form);
      setDoctor(updated);
      success('Compte mis à jour');
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Mise à jour impossible' : 'Mise à jour impossible';
      error(message);
    } finally {
      setSaving(false);
    }
  };

  const toggleBlock = async () => {
    if (!doctor) return;
    setSaving(true);
    try {
      const updated = await updateDoctorAccount(doctor.id, { is_active: !doctor.is_active });
      setDoctor(updated);
      success(updated.is_active ? 'Compte débloqué' : 'Compte bloqué');
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Action impossible' : 'Action impossible';
      error(message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!doctor) return;
    setDeleting(true);
    try {
      await deleteDoctorAccount(doctor.id);
      success('Compte supprimé');
      navigate(ROUTES.ADMIN_USERS);
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Suppression impossible' : 'Suppression impossible';
      error(message);
    } finally {
      setDeleting(false);
    }
  };

  if (!doctor) return <p className="text-sm text-[var(--text-secondary)]">Chargement du compte médecin...</p>;

  return (
    <div className="space-y-5">
      <Button variant="ghost" className="-ml-2" onClick={() => navigate(ROUTES.ADMIN_USERS)}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Retour aux comptes médecins
      </Button>

      <section className="preclinic-card relative overflow-hidden border-0 px-6 py-7 md:px-8">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#2B8C7E_0%,#1E9E8E_100%)]" />
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:16px_16px]" />
        <div className="relative z-10 max-w-[66%] text-white">
          <h2 className="text-2xl font-semibold tracking-tight md:text-[30px]">Détail du compte médecin</h2>
          <p className="mt-2 max-w-[620px] text-sm leading-6 text-white/85">
            Gérez les informations complètes, l'accès et les documents du médecin.
          </p>
        </div>
        <img src="/images/medecin14.png" alt="Compte médecin" className="absolute bottom-0 right-4 hidden h-[150px] w-[150px] object-contain md:block" />
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="preclinic-card rounded-[16px] p-5">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Informations éditables</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <InputField label="Prénom" value={form.first_name} onChange={(v) => setForm((p) => ({ ...p, first_name: v }))} />
            <InputField label="Nom" value={form.last_name} onChange={(v) => setForm((p) => ({ ...p, last_name: v }))} />
            <InputField label="Email" value={form.email} onChange={(v) => setForm((p) => ({ ...p, email: v }))} />
            <InputField label="Spécialité" value={form.specialty} onChange={(v) => setForm((p) => ({ ...p, specialty: v }))} />
            <InputField label="Ville" value={form.city} onChange={(v) => setForm((p) => ({ ...p, city: v }))} />
            <InputField label="Hôpital" value={form.hospital} onChange={(v) => setForm((p) => ({ ...p, hospital: v }))} />
          </div>
          <div className="mt-4">
            <Button className="rounded-full bg-[var(--primary)] px-6 shadow-[0_10px_20px_rgba(43,140,126,0.25)] hover:bg-[var(--primary-dark)]" onClick={() => void save()} disabled={saving}>
              Enregistrer les modifications
            </Button>
          </div>
        </section>

        <section className="preclinic-card rounded-[16px] p-5">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Statut et pièces</h3>
          <div className="mt-3 flex gap-2">
            <Badge variant={doctor.status === 'validated' ? 'success' : doctor.status === 'pending' ? 'warning' : 'destructive'} className="rounded-full">
              Statut candidature: {doctor.status === 'validated' ? 'Validé' : doctor.status === 'pending' ? 'En attente' : 'Rejeté'}
            </Badge>
            <Badge variant={doctor.is_active ? 'success' : 'secondary'} className="rounded-full">
              {doctor.is_active ? 'Compte actif' : 'Compte bloqué'}
            </Badge>
          </div>
          <div className="mt-4 space-y-2">
            <DocLink label="CV" href={doctor.cv_url} backendOrigin={backendOrigin} />
            <DocLink label="Diplôme" href={doctor.diploma_url} backendOrigin={backendOrigin} />
            <DocLink label="Document d'ordre" href={doctor.license_doc_url} backendOrigin={backendOrigin} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="rounded-full border-[#d9eee9] px-4 text-[var(--primary)]"
              onClick={async () => {
                if (!doctor) return;
                setSaving(true);
                try {
                  const updated = await updateDoctorAccount(doctor.id, { status: 'validated' });
                  setDoctor(updated);
                  success('Candidature marquée validée');
                } catch (err) {
                  const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Action impossible' : 'Action impossible';
                  error(message);
                } finally {
                  setSaving(false);
                }
              }}
              disabled={saving}
            >
              Valider candidature
            </Button>
            <Button
              variant="outline"
              className="rounded-full border-[#ffd9e2] px-4 text-[#e05573]"
              onClick={async () => {
                if (!doctor) return;
                setSaving(true);
                try {
                  const updated = await updateDoctorAccount(doctor.id, { status: 'rejected' });
                  setDoctor(updated);
                  success('Candidature marquée rejetée');
                } catch (err) {
                  const message = isAxiosError(err) ? err.response?.data?.detail ?? 'Action impossible' : 'Action impossible';
                  error(message);
                } finally {
                  setSaving(false);
                }
              }}
              disabled={saving}
            >
              Rejeter candidature
            </Button>
            <Button variant="outline" className="rounded-full border-[#f2d68d] px-4 text-[#8a6a1e]" onClick={() => void toggleBlock()} disabled={saving}>
              <ShieldBan className="mr-1 h-4 w-4" />
              {doctor.is_active ? 'Bloquer' : 'Débloquer'}
            </Button>
            <Button variant="destructive" className="rounded-full bg-[#ff6b8a] px-4 hover:bg-[#e05573]" onClick={() => void remove()} disabled={deleting}>
              <Trash2 className="mr-1 h-4 w-4" />
              Supprimer le compte
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-xs text-[var(--text-secondary)]">{label}</p>
      <Input value={value} onChange={(e) => onChange(e.target.value)} className="h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD] px-3.5" />
    </div>
  );
}

function DocLink({ label, href, backendOrigin }: { label: string; href?: string; backendOrigin: string }) {
  if (!href) return <div className="rounded-xl border border-[var(--border)] bg-[#FBFCFD] px-3 py-2 text-sm text-[var(--text-secondary)]">{label}: non fourni</div>;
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
