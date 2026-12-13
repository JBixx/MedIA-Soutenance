import { type ChangeEvent, type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Save,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { cn, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { changeDoctorPassword, getApiErrorMessage, logoutAllDevices } from '@/services/api/auth';
import {
  fetchDoctorProfile,
  fetchNotificationPreferences,
  updateDoctorProfile,
  updateNotificationPreferences,
  uploadDoctorAvatar,
  type DoctorProfile,
  type NotificationPreferences,
} from '@/services/api/doctors';
import { formatXaf } from '@/services/api/billing';
import { parseAvailableDays } from '@/utils/availableDays';

type SectionId = 'profile' | 'practice' | 'notifications' | 'appearance' | 'security';

const WEEKDAYS = [
  { id: 'lun', label: 'Lun' },
  { id: 'mar', label: 'Mar' },
  { id: 'mer', label: 'Mer' },
  { id: 'jeu', label: 'Jeu' },
  { id: 'ven', label: 'Ven' },
  { id: 'sam', label: 'Sam' },
  { id: 'dim', label: 'Dim' },
];

const CONSULTATION_TYPES = ['Téléconsultation', 'Avis sur dossier', 'Second avis', 'Suivi'];

const inputClass =
  'h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:text-[var(--text-secondary)]';

function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
      {children}
      {hint && <span className="block text-xs text-[var(--text-secondary)]">{hint}</span>}
    </label>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
        checked ? 'bg-[var(--primary)]' : 'bg-[#CBD5E1] dark:bg-[#475569]'
      )}
    >
      <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  );
}

function SectionCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="preclinic-card overflow-hidden">
      <header className="border-b border-[var(--border)] px-6 py-4">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{description}</p>}
      </header>
      <div className="space-y-5 px-6 py-5">{children}</div>
      {footer && <footer className="flex justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface-muted)]/40 px-6 py-3">{footer}</footer>}
    </section>
  );
}

function passwordStrength(value: string) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  const levels = [
    { label: 'Trop faible', tone: 'bg-red-500' },
    { label: 'Faible', tone: 'bg-red-500' },
    { label: 'Moyen', tone: 'bg-amber-500' },
    { label: 'Bon', tone: 'bg-lime-500' },
    { label: 'Fort', tone: 'bg-emerald-500' },
    { label: 'Excellent', tone: 'bg-emerald-600' },
  ];
  return { score, ...levels[score] };
}

export function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const { isDark, setDark, sidebarCollapsed, setSidebarCollapsed } = useThemeStore();
  const { success, error: toastError } = useToast();
  const isHospital = user?.role === 'hospital';
  const isAdmin = user?.role === 'admin';

  const sections = useMemo(
    () =>
      [
        { id: 'profile', label: isHospital ? 'Établissement' : 'Profil', icon: isHospital ? Building2 : User },
        ...(!isHospital ? [{ id: 'practice', label: 'Activité & tarifs', icon: Briefcase }] : []),
        { id: 'notifications', label: 'Notifications', icon: Bell },
        { id: 'appearance', label: 'Apparence', icon: Palette },
        { id: 'security', label: 'Sécurité', icon: ShieldCheck },
      ] as Array<{ id: SectionId; label: string; icon: LucideIcon }>,
    [isHospital]
  );
  const [active, setActive] = useState<SectionId>('profile');

  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [practice, setPractice] = useState({
    consultation_fee: '',
    consultation_types: [] as string[],
    accepts_emergency: false,
    available_days: [] as string[],
    start_time: '08:00',
    end_time: '17:00',
  });
  const [prefs, setPrefs] = useState<NotificationPreferences>({ requests: true, payments: true, messages: true });
  const [savingSection, setSavingSection] = useState<SectionId | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );

  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const strength = passwordStrength(pwd.next);

  useEffect(() => {
    if (isAdmin) return;
    let activeReq = true;
    void (async () => {
      try {
        const [p, n] = await Promise.all([fetchDoctorProfile(), fetchNotificationPreferences().catch(() => null)]);
        if (!activeReq) return;
        setProfile(p);
        setForm({
          phone: p.phone ?? '',
          city: p.city ?? '',
          address: p.address ?? '',
          bio: p.bio ?? '',
          languages: p.languages ?? '',
          experience_years: p.experience_years != null ? String(p.experience_years) : '',
          hospital: p.hospital ?? '',
        });
        setPractice({
          consultation_fee: p.consultation_fee != null ? String(p.consultation_fee) : '',
          consultation_types: (p.consultation_types ?? '').split(',').map((t) => t.trim()).filter(Boolean),
          accepts_emergency: Boolean(p.accepts_emergency),
          available_days: parseAvailableDays(p.available_days),
          start_time: p.start_time?.slice(0, 5) || '08:00',
          end_time: p.end_time?.slice(0, 5) || '17:00',
        });
        if (n) setPrefs(n);
      } catch (err) {
        toastError(getApiErrorMessage(err, 'Impossible de charger vos paramètres.'));
      }
    })();
    return () => {
      activeReq = false;
    };
  }, [isAdmin, toastError]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSection('profile');
    try {
      const updated = await updateDoctorProfile({
        phone: form.phone,
        city: form.city,
        address: form.address,
        ...(isHospital
          ? { hospital: form.hospital }
          : {
              bio: form.bio,
              languages: form.languages,
              experience_years: form.experience_years ? Number(form.experience_years) : undefined,
            }),
      });
      setProfile(updated);
      updateUser({ phone: updated.phone ?? undefined, hospital: updated.hospital ?? undefined });
      success('Profil mis à jour.');
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Enregistrement impossible.'));
    } finally {
      setSavingSection(null);
    }
  };

  const savePractice = async (e: FormEvent) => {
    e.preventDefault();
    if (practice.end_time <= practice.start_time) {
      toastError('L’heure de fin doit être après l’heure de début.');
      return;
    }
    setSavingSection('practice');
    try {
      const updated = await updateDoctorProfile({
        consultation_fee: practice.consultation_fee ? Number(practice.consultation_fee) : undefined,
        consultation_types: practice.consultation_types.join(', '),
        accepts_emergency: practice.accepts_emergency,
        available_days: practice.available_days.join(','),
        start_time: practice.start_time,
        end_time: practice.end_time,
      });
      setProfile(updated);
      success('Activité et disponibilités enregistrées.');
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Enregistrement impossible.'));
    } finally {
      setSavingSection(null);
    }
  };

  const savePrefs = async (next: NotificationPreferences) => {
    const previous = prefs;
    setPrefs(next);
    try {
      await updateNotificationPreferences(next);
    } catch (err) {
      setPrefs(previous);
      toastError(getApiErrorMessage(err, 'Préférence non enregistrée.'));
    }
  };

  const onAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toastError('L’image dépasse 2 Mo.');
      return;
    }
    setUploading(true);
    try {
      const updated = await uploadDoctorAvatar(file);
      setProfile(updated);
      updateUser({ avatar: updated.avatar ?? undefined });
      success('Photo mise à jour.');
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Envoi de la photo impossible.'));
    } finally {
      setUploading(false);
    }
  };

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pwd.next.length < 8) return toastError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
    if (strength.score < 3) return toastError('Choisissez un mot de passe plus robuste (majuscules, chiffres, symboles).');
    if (pwd.next !== pwd.confirm) return toastError('La confirmation ne correspond pas.');
    setSavingSection('security');
    try {
      await changeDoctorPassword(pwd.current, pwd.next);
      setPwd({ current: '', next: '', confirm: '' });
      success('Mot de passe modifié. Vos autres appareils ont été déconnectés.');
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Modification impossible.'));
    } finally {
      setSavingSection(null);
    }
  };

  const signOutOthers = async () => {
    if (!window.confirm('Déconnecter tous vos autres appareils ? Cet appareil restera connecté.')) return;
    try {
      await logoutAllDevices();
      success('Tous vos autres appareils ont été déconnectés.');
    } catch (err) {
      toastError(getApiErrorMessage(err, 'Opération impossible.'));
    }
  };

  const toggleListItem = (list: string[], item: string) =>
    list.includes(item) ? list.filter((value) => value !== item) : [...list, item];

  const displayName = isHospital
    ? profile?.hospital || `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()
    : `Dr. ${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();

  const saveButton = (section: SectionId, label = 'Enregistrer') => (
    <Button type="submit" disabled={savingSection === section} className="gap-2 bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
      {savingSection === section ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
      {label}
    </Button>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold text-[var(--text-primary)]">Paramètres</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {isHospital
            ? 'Informations de l’établissement, notifications et sécurité de l’espace hôpital.'
            : 'Profil, activité, notifications et sécurité de votre espace médecin.'}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Navigation des sections */}
        <nav aria-label="Sections des paramètres" className="lg:sticky lg:top-4 lg:self-start">
          <div className="preclinic-card mb-3 hidden items-center gap-3 p-4 lg:flex">
            <Avatar className="h-11 w-11">
              <AvatarImage src={profile?.avatar ?? user?.avatar} alt="" />
              <AvatarFallback>{user ? getInitials(user.firstName, user.lastName) : '?'}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{displayName}</p>
              <p className="truncate text-xs text-[var(--text-secondary)]">{user?.email}</p>
            </div>
          </div>
          <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <li key={section.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setActive(section.id)}
                    aria-current={active === section.id ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      active === section.id
                        ? 'bg-[var(--primary-light)] text-[var(--primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {section.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-5">
          {active === 'profile' && (
            <form onSubmit={saveProfile}>
              <SectionCard
                title={isHospital ? 'Informations de l’établissement' : 'Profil professionnel'}
                description={
                  isHospital
                    ? 'Ces informations apparaissent sur vos demandes de téléconsultation.'
                    : 'Visible par les établissements qui vous adressent des patients.'
                }
                footer={!isAdmin && saveButton('profile')}
              >
                <div className="flex flex-wrap items-center gap-5">
                  <div className="relative">
                    <Avatar className="h-20 w-20 ring-4 ring-[var(--primary-light)]">
                      <AvatarImage src={profile?.avatar ?? user?.avatar} alt="" />
                      <AvatarFallback className="text-xl">{user ? getInitials(user.firstName, user.lastName) : '?'}</AvatarFallback>
                    </Avatar>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading || isAdmin}
                      aria-label="Changer la photo"
                      className="absolute -bottom-1 -right-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow ring-2 ring-[var(--bg-card)]"
                    >
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                    </button>
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => void onAvatarChange(e)} />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-[var(--text-primary)]">{displayName}</p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {isHospital ? 'Compte établissement' : profile?.specialty || 'Spécialiste'}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">PNG, JPEG ou WebP · 2 Mo max.</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {isHospital ? (
                    <Field label="Nom de l’établissement" className="sm:col-span-2">
                      <input className={inputClass} value={form.hospital ?? ''} maxLength={200} onChange={(e) => setForm((f) => ({ ...f, hospital: e.target.value }))} />
                    </Field>
                  ) : (
                    <>
                      <Field label="Nom complet" hint="Vérifié par l’administration.">
                        <input className={inputClass} value={displayName} disabled />
                      </Field>
                      <Field label="Spécialité" hint="Vérifiée par l’administration.">
                        <input className={inputClass} value={profile?.specialty ?? ''} disabled />
                      </Field>
                    </>
                  )}
                  <Field label="Adresse e-mail" hint="Identifiant de connexion.">
                    <input className={inputClass} value={user?.email ?? ''} disabled />
                  </Field>
                  <Field label="Téléphone">
                    <input className={inputClass} type="tel" value={form.phone ?? ''} maxLength={30} placeholder="+242 06 123 45 67" onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
                  </Field>
                  <Field label="Ville">
                    <input className={inputClass} value={form.city ?? ''} maxLength={100} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
                  </Field>
                  <Field label="Adresse">
                    <input className={inputClass} value={form.address ?? ''} maxLength={500} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
                  </Field>
                  {!isHospital && (
                    <>
                      <Field label="Années d’expérience">
                        <input className={inputClass} type="number" min={0} max={70} value={form.experience_years ?? ''} onChange={(e) => setForm((f) => ({ ...f, experience_years: e.target.value }))} />
                      </Field>
                      <Field label="Langues parlées">
                        <input className={inputClass} value={form.languages ?? ''} maxLength={300} placeholder="Français, Lingala, Anglais" onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))} />
                      </Field>
                      <Field label="Présentation" className="sm:col-span-2" hint={`${(form.bio ?? '').length}/2000`}>
                        <textarea
                          className={cn(inputClass, 'h-auto min-h-[110px] py-2.5')}
                          value={form.bio ?? ''}
                          maxLength={2000}
                          placeholder="Parcours, domaines d’expertise…"
                          onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                        />
                      </Field>
                    </>
                  )}
                </div>
              </SectionCard>
            </form>
          )}

          {active === 'practice' && !isHospital && (
            <form onSubmit={savePractice}>
              <SectionCard
                title="Activité & tarifs"
                description="Ces réglages déterminent quand et à quel tarif les établissements peuvent vous solliciter."
                footer={saveButton('practice')}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Tarif d’une téléconsultation (FCFA)" hint={practice.consultation_fee ? formatXaf(Number(practice.consultation_fee)) : 'Montant facturé à l’établissement.'}>
                    <input className={inputClass} type="number" min={0} max={1000000} step={500} value={practice.consultation_fee} onChange={(e) => setPractice((p) => ({ ...p, consultation_fee: e.target.value }))} />
                  </Field>
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">Demandes urgentes</p>
                      <p className="text-xs text-[var(--text-secondary)]">Recevoir les demandes de priorité critique.</p>
                    </div>
                    <Toggle label="Demandes urgentes" checked={practice.accepts_emergency} onChange={(v) => setPractice((p) => ({ ...p, accepts_emergency: v }))} />
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium text-[var(--text-primary)]">Types de consultation proposés</p>
                  <div className="flex flex-wrap gap-2">
                    {CONSULTATION_TYPES.map((type) => {
                      const on = practice.consultation_types.includes(type);
                      return (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setPractice((p) => ({ ...p, consultation_types: toggleListItem(p.consultation_types, type) }))}
                          className={cn(
                            'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors',
                            on ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--primary)]/50'
                          )}
                        >
                          {on && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-sm font-medium text-[var(--text-primary)]">Disponibilités hebdomadaires</p>
                  <p className="mb-3 text-xs text-[var(--text-secondary)]">
                    L’assignation automatique vous propose en priorité sur ces créneaux ; votre planning reste la référence.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAYS.map((day) => {
                      const on = practice.available_days.includes(day.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setPractice((p) => ({ ...p, available_days: toggleListItem(p.available_days, day.id) }))}
                          className={cn(
                            'h-10 w-14 rounded-lg text-sm font-semibold transition-colors',
                            on ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          )}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 grid max-w-sm grid-cols-2 gap-3">
                    <Field label="De">
                      <input className={inputClass} type="time" value={practice.start_time} onChange={(e) => setPractice((p) => ({ ...p, start_time: e.target.value }))} />
                    </Field>
                    <Field label="À">
                      <input className={inputClass} type="time" value={practice.end_time} onChange={(e) => setPractice((p) => ({ ...p, end_time: e.target.value }))} />
                    </Field>
                  </div>
                </div>
              </SectionCard>
            </form>
          )}

          {active === 'notifications' && (
            <SectionCard title="Notifications" description="Choisissez ce qui vous est signalé dans la cloche et par alerte.">
              {(
                [
                  {
                    key: 'requests',
                    title: isHospital ? 'Réponses des spécialistes' : 'Nouvelles demandes',
                    text: isHospital ? 'Acceptation, refus ou reprogrammation de vos demandes.' : 'Demande de téléconsultation d’un établissement.',
                  },
                  {
                    key: 'payments',
                    title: 'Paiements',
                    text: isHospital ? 'Rappels de paiement des spécialistes.' : 'Paiement reçu d’un établissement.',
                  },
                  { key: 'messages', title: 'Messages', text: 'Nouveaux messages dans votre messagerie.' },
                ] as Array<{ key: keyof NotificationPreferences; title: string; text: string }>
              ).map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{item.title}</p>
                    <p className="text-xs text-[var(--text-secondary)]">{item.text}</p>
                  </div>
                  <Toggle label={item.title} checked={prefs[item.key]} onChange={(v) => void savePrefs({ ...prefs, [item.key]: v })} />
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--surface-muted)] px-4 py-3">
                <div className="flex items-center gap-3">
                  <BellRing className="h-5 w-5 text-[var(--primary)]" />
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">Alertes du navigateur</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {browserPermission === 'granted'
                        ? 'Activées : vous êtes alerté même quand l’onglet est en arrière-plan.'
                        : browserPermission === 'denied'
                          ? 'Bloquées dans les réglages du navigateur.'
                          : browserPermission === 'unsupported'
                            ? 'Non prises en charge par ce navigateur.'
                            : 'Recevez une alerte même quand l’onglet est en arrière-plan.'}
                    </p>
                  </div>
                </div>
                {browserPermission === 'default' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => setBrowserPermission(await window.Notification.requestPermission())}
                  >
                    Activer
                  </Button>
                )}
              </div>
            </SectionCard>
          )}

          {active === 'appearance' && (
            <SectionCard title="Apparence" description="Ces réglages sont propres à cet appareil.">
              <div>
                <p className="mb-2 text-sm font-medium text-[var(--text-primary)]">Thème</p>
                <div className="grid max-w-md grid-cols-2 gap-3">
                  {([
                    { dark: false, label: 'Clair', icon: Sun },
                    { dark: true, label: 'Sombre', icon: Moon },
                  ] as const).map((option) => {
                    const Icon = option.icon;
                    const on = isDark === option.dark;
                    return (
                      <button
                        key={option.label}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setDark(option.dark)}
                        className={cn(
                          'flex items-center gap-3 rounded-xl border p-4 text-left transition-colors',
                          on ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[var(--border)] hover:border-[var(--primary)]/50'
                        )}
                      >
                        <Icon className={cn('h-5 w-5', on ? 'text-[var(--primary)]' : 'text-[var(--text-secondary)]')} />
                        <span className="text-sm font-medium text-[var(--text-primary)]">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Monitor className="h-5 w-5 text-[var(--text-secondary)]" />
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">Menu latéral compact</p>
                    <p className="text-xs text-[var(--text-secondary)]">N’afficher que les icônes pour gagner de la place.</p>
                  </div>
                </div>
                <Toggle label="Menu latéral compact" checked={sidebarCollapsed} onChange={setSidebarCollapsed} />
              </div>
            </SectionCard>
          )}

          {active === 'security' && (
            <>
              <form onSubmit={submitPassword}>
                <SectionCard
                  title="Mot de passe"
                  description="Changer de mot de passe déconnecte vos autres appareils."
                  footer={!isAdmin && saveButton('security', 'Mettre à jour le mot de passe')}
                >
                  {isAdmin ? (
                    <p className="text-sm text-[var(--text-secondary)]">Le mot de passe administrateur se gère depuis « Mon compte admin ».</p>
                  ) : (
                    <div className="grid max-w-xl gap-4">
                      <Field label="Mot de passe actuel">
                        <input className={inputClass} type={showPwd ? 'text' : 'password'} autoComplete="current-password" value={pwd.current} onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))} required />
                      </Field>
                      <Field label="Nouveau mot de passe">
                        <div className="relative">
                          <input className={cn(inputClass, 'pr-11')} type={showPwd ? 'text' : 'password'} autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))} required />
                          <button type="button" onClick={() => setShowPwd((v) => !v)} aria-label={showPwd ? 'Masquer' : 'Afficher'} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {pwd.next && (
                          <span className="mt-2 flex items-center gap-3">
                            <span className="flex h-1.5 flex-1 gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <span key={n} className={cn('h-full flex-1 rounded-full', n <= strength.score ? strength.tone : 'bg-[var(--surface-muted)]')} />
                              ))}
                            </span>
                            <span className="w-20 text-right text-xs text-[var(--text-secondary)]">{strength.label}</span>
                          </span>
                        )}
                      </Field>
                      <Field label="Confirmer le nouveau mot de passe">
                        <input className={inputClass} type={showPwd ? 'text' : 'password'} autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))} required />
                      </Field>
                    </div>
                  )}
                </SectionCard>
              </form>
              {!isAdmin && (
                <SectionCard title="Sessions" description="Vous avez perdu un appareil ou utilisé un poste partagé ?">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-[var(--text-secondary)]">Déconnecter tous les autres appareils connectés à ce compte.</p>
                    <Button type="button" variant="outline" className="gap-2 text-[#d93025]" onClick={() => void signOutOthers()}>
                      <LogOut className="h-4 w-4" />
                      Déconnecter les autres appareils
                    </Button>
                  </div>
                </SectionCard>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
