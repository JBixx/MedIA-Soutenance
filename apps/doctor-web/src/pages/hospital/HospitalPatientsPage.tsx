import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  AlertTriangle,
  CalendarPlus,
  Droplets,
  MapPin,
  Phone,
  Plus,
  Shield,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KPICard } from '@/components/ui/KPICard';
import { hospitalTeleconsultationPath, ROUTES } from '@/constants/routes';
import { getApiErrorMessage } from '@/services/api/auth';
import {
  fetchHospitalPatient,
  fetchHospitalPatients,
  type HospitalAppointment,
  type HospitalPatient,
} from '@/services/api/hospital';
import { useToast } from '@/components/ui/toast';
import { asChipList, PRIORITY_LABEL, PRIORITY_TONE, QUEUE_LABEL, queueState } from './hospitalQueue';
import { formatDob, initials, patientAge } from './hospitalUi';
import { NewPatientWizard, type NewPatientPrefill } from './NewPatientWizard';

type SearchForm = {
  last_name: string;
  first_name: string;
  date_of_birth: string;
  phone: string;
  insurance_number: string;
};

const emptySearch: SearchForm = {
  last_name: '',
  first_name: '',
  date_of_birth: '',
  phone: '',
  insurance_number: '',
};

export function HospitalPatientsPage() {
  const navigate = useNavigate();
  const { error: toastError } = useToast();
  const [patients, setPatients] = useState<HospitalPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [prefill, setPrefill] = useState<NewPatientPrefill | undefined>(undefined);
  const [search, setSearch] = useState<SearchForm>(emptySearch);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ patient: HospitalPatient; appointments: HospitalAppointment[] } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      setPatients(await fetchHospitalPatients());
    } catch {
      toastError('Impossible de charger les patients.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    setDetail((current) => (current?.patient.id === selectedId ? current : null));
    void (async () => {
      try {
        const data = await fetchHospitalPatient(selectedId);
        if (active) setDetail(data);
      } catch (err) {
        if (active) {
          toastError(getApiErrorMessage(err, 'Impossible d’ouvrir ce dossier.'));
          setSelectedId(null);
        }
      } finally {
        if (active) setDetailLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedId, toastError]);

  const stats = useMemo(() => {
    const withAllergies = patients.filter((p) => asChipList(p.allergies).length > 0).length;
    const chronic = patients.filter((p) => asChipList(p.chronic_conditions).length > 0).length;
    return { total: patients.length, withAllergies, chronic };
  }, [patients]);

  const runSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSearching(true);
    try {
      const results = await fetchHospitalPatients({
        first_name: search.first_name.trim() || undefined,
        last_name: search.last_name.trim() || undefined,
        phone: search.phone.trim() || undefined,
        insurance_number: search.insurance_number.trim() || undefined,
        date_of_birth: search.date_of_birth || undefined,
      });
      setPatients(results);
      // Ouverture automatique seulement si la recherche est sans ambiguïté.
      setSelectedId(results.length === 1 ? results[0].id : null);
      if (results.length === 0) {
        setPrefill({
          first_name: search.first_name,
          last_name: search.last_name,
          date_of_birth: search.date_of_birth,
          phone: search.phone,
          insurance_number: search.insurance_number,
        });
        setShowForm(true);
      }
    } catch {
      toastError('Recherche impossible pour le moment.');
    } finally {
      setSearching(false);
    }
  };

  const onCreated = async (created: HospitalPatient) => {
    setShowForm(false);
    setPrefill(undefined);
    await loadAll();
    setSelectedId(created.id);
  };

  const openNewPatient = () => {
    setPrefill(undefined);
    setShowForm(true);
  };

  const detailPanel = (
    <>
      {!selectedId && (
        <p className="text-sm text-[var(--text-secondary)]">Sélectionnez un patient pour ouvrir sa fiche et son historique.</p>
      )}
      {selectedId && (detailLoading || !detail) && (
        <p className="text-sm text-[var(--text-secondary)]">Ouverture du dossier…</p>
      )}
      {selectedId && detail && !detailLoading && (
        <PatientSheet
          patient={detail.patient}
          appointments={detail.appointments}
          onBook={() => navigate(`${ROUTES.HOSPITAL_BOOK}?patient=${detail.patient.id}`)}
          onJoin={(appointmentId) => navigate(hospitalTeleconsultationPath(appointmentId))}
        />
      )}
    </>
  );

  return (
    <div className="space-y-4 2xl:space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[var(--text-primary)]">Patients</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
            Recherchez d’abord un dossier existant pour éviter les doublons, puis créez-le seulement s’il n’existe pas.
          </p>
        </div>
        <Button className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={openNewPatient}>
          <Plus className="mr-1 h-4 w-4" />
          Nouveau patient
        </Button>
      </div>

      <div className="dashboard-kpi-grid">
        <KPICard title="Dossiers" value={stats.total} trendLabel={`${stats.total}`} icon={Users} tone="teal" />
        <KPICard title="Allergies" value={stats.withAllergies} trendLabel={`${stats.withAllergies}`} icon={AlertTriangle} tone="pink" />
        <KPICard title="Suivis chroniques" value={stats.chronic} trendLabel={`${stats.chronic}`} icon={Droplets} tone="yellow" />
        <KPICard title="Prêts pour avis" value={stats.total} trendLabel="File" icon={CalendarPlus} tone="violet" />
      </div>

      <form onSubmit={(e) => void runSearch(e)} className="preclinic-card p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[140px] flex-1">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Nom</label>
            <Input
              className="h-9"
              value={search.last_name}
              onChange={(e) => setSearch((s) => ({ ...s, last_name: e.target.value }))}
              placeholder="Nom"
            />
          </div>
          <div className="min-w-[140px] flex-1">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Prénom</label>
            <Input
              className="h-9"
              value={search.first_name}
              onChange={(e) => setSearch((s) => ({ ...s, first_name: e.target.value }))}
              placeholder="Prénom"
            />
          </div>
          <div className="w-[150px]">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Naissance</label>
            <Input
              className="h-9"
              type="date"
              value={search.date_of_birth}
              onChange={(e) => setSearch((s) => ({ ...s, date_of_birth: e.target.value }))}
            />
          </div>
          <div className="min-w-[120px] flex-1">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Tél. / N° dossier</label>
            <Input
              className="h-9"
              value={search.phone || search.insurance_number}
              onChange={(e) => {
                const v = e.target.value;
                const looksLikeFile = /[a-zA-Z-]/.test(v);
                setSearch((s) =>
                  looksLikeFile
                    ? { ...s, insurance_number: v, phone: '' }
                    : { ...s, phone: v, insurance_number: '' }
                );
              }}
              placeholder="06… ou HOP-2041"
            />
          </div>
          <Button type="submit" disabled={searching} className="h-9 bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
            {searching ? '…' : 'Rechercher'}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9"
            onClick={() => {
              setSearch(emptySearch);
              void loadAll();
            }}
          >
            Reset
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
          Recherchez avant de créer un dossier pour éviter les doublons.
        </p>
      </form>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]">
        <section className="space-y-3">
          {loading && <div className="preclinic-card px-4 py-10 text-center text-sm text-[var(--text-secondary)]">Chargement des dossiers…</div>}
          {!loading && patients.length === 0 && (
            <div className="preclinic-card px-6 py-10 text-center">
              <UserRound className="mx-auto h-8 w-8 text-[var(--primary)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">Aucun dossier trouvé</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">Créez le patient, puis alimentez son dossier médical avant toute demande.</p>
              <Button className="mt-4 bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={openNewPatient}>
                Créer ce patient
              </Button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {patients.map((p) => {
              const active = selectedId === p.id;
              const age = patientAge(p.date_of_birth);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`preclinic-card preclinic-card-hover p-4 text-left ${active ? 'ring-2 ring-[var(--primary)]' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary-light)] text-sm font-semibold text-[var(--primary)]">
                      {initials(p)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                        {p.first_name} {p.last_name}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {age != null ? `${age} ans` : 'Âge inconnu'} · {p.insurance_number || 'Sans n° dossier'}
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <Phone className="h-3 w-3" />
                        {p.phone || 'Téléphone non renseigné'}
                      </p>
                    </div>
                    {p.blood_group && (
                      <span className="rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                        {p.blood_group}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <aside className="preclinic-card hidden h-fit p-5 xl:sticky xl:top-4 xl:block">{detailPanel}</aside>
      </div>

      {selectedId && (
        <div className="fixed inset-0 z-[55] flex justify-end bg-black/35 xl:hidden" onClick={() => setSelectedId(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Dossier patient"
            className="h-full w-full max-w-md overflow-y-auto bg-[var(--bg-card)] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                aria-label="Fermer le dossier"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                onClick={() => setSelectedId(null)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {detailPanel}
          </div>
        </div>
      )}

      {showForm && (
        <NewPatientWizard prefill={prefill} onClose={() => setShowForm(false)} onCreated={(p) => void onCreated(p)} />
      )}
    </div>
  );
}

function PatientSheet({
  patient,
  appointments,
  onBook,
  onJoin,
}: {
  patient: HospitalPatient;
  appointments: HospitalAppointment[];
  onBook: () => void;
  onJoin: (appointmentId: string) => void;
}) {
  const age = patientAge(patient.date_of_birth);
  const allergies = asChipList(patient.allergies);
  const chronic = asChipList(patient.chronic_conditions);
  const meds = asChipList(patient.current_medications);
  const contact = patient.emergency_contact;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-lg font-semibold text-[var(--text-primary)]">
          {patient.first_name} {patient.last_name}
        </p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {formatDob(patient.date_of_birth)}
          {age != null ? ` · ${age} ans` : ''}
        </p>
      </div>
      <div className="space-y-2 text-sm text-[var(--text-secondary)]">
        <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{patient.phone || 'Téléphone non renseigné'}</p>
        <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" />{patient.address || 'Adresse non renseignée'}</p>
        <p className="flex items-center gap-2"><Shield className="h-3.5 w-3.5" />{patient.insurance_number || 'N° dossier non renseigné'}</p>
      </div>
      {contact?.name && (
        <div className="rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          Urgence : {contact.name} {contact.relation ? `(${contact.relation})` : ''} · {contact.phone || 'sans téléphone'}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {allergies.map((item) => (
          <span key={item} className="rounded-full bg-[#FFEAF0] px-2 py-0.5 text-[10px] font-medium text-[#E05573]">{item}</span>
        ))}
        {chronic.map((item) => (
          <span key={item} className="rounded-full bg-[#E8F6F3] px-2 py-0.5 text-[10px] font-medium text-[#2B8C7E]">{item}</span>
        ))}
        {meds.slice(0, 3).map((item) => (
          <span key={item} className="rounded-full bg-[#FFF6DC] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">{item}</span>
        ))}
        {allergies.length + chronic.length + meds.length === 0 && (
          <span className="text-xs text-[var(--text-secondary)]">Dossier médical encore incomplet</span>
        )}
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Historique des demandes</p>
        <ul className="mt-2 space-y-2">
          {appointments.length === 0 && (
            <li className="text-xs text-[var(--text-secondary)]">Aucune téléconsultation pour ce patient.</li>
          )}
          {appointments.slice(0, 5).map((item) => {
            const state = queueState(item);
            return (
              <li key={item.id} className="rounded-xl border border-[var(--border)] px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{item.title.replace(/^Téléc\.\s/, '')}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_TONE[item.priority] || PRIORITY_TONE.medium}`}>
                    {PRIORITY_LABEL[item.priority] || item.priority}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {formatShortDate(item.date)} · {item.start_time} · {QUEUE_LABEL[state]}
                  </p>
                  {(state === 'waiting' || state === 'ready') && (
                    <button
                      type="button"
                      onClick={() => onJoin(item.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)] hover:underline"
                    >
                      <Video className="h-3 w-3" />
                      Rejoindre
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <Button className="w-full bg-[var(--primary)] hover:bg-[var(--primary-dark)]" onClick={onBook}>
        <CalendarPlus className="mr-1 h-4 w-4" />
        Préparer une demande
      </Button>
    </div>
  );
}

function formatShortDate(value: string) {
  try {
    return format(parseISO(value), 'dd MMM yyyy', { locale: fr });
  } catch {
    return value;
  }
}
