import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, BellRing, HeartPulse, Loader2, Lock, Mail, Shield, Sparkles, Video } from 'lucide-react';
import { consumeAuthRedirect, useAuthStore, WrongSurfaceError, homeForRole } from '@/store/authStore';
import { loginSchema, type LoginFormData } from '@/utils/validators';
import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { Button } from '@/components/ui/button';
import { AuthField } from '@/components/auth/AuthField';

export function LoginPage() {
  const [wrongSurfaceUrl, setWrongSurfaceUrl] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login, isLoading, error } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginFormData) => {
    setWrongSurfaceUrl(null);
    try {
      await login(data.email, data.password);
      const user = useAuthStore.getState().user;
      navigate(consumeAuthRedirect() ?? (user ? homeForRole(user.role) : ROUTES.DASHBOARD));
    } catch (err) {
      if (err instanceof WrongSurfaceError) {
        setWrongSurfaceUrl(err.redirectUrl || APP_CONFIG.HOSPITAL_APP_URL);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] lg:grid lg:grid-cols-2">
      <div className="relative h-44 overflow-hidden bg-[var(--primary)] lg:hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--primary)] via-[var(--primary-dark)] to-[#0c1445]" />
        <img
          src="/images/medecin7.png"
          alt=""
          className="absolute bottom-0 right-[-6%] h-[120%] object-contain drop-shadow-2xl"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--primary)] via-[var(--primary)]/75 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-center px-5 py-4 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
            Espace médecin & administration
          </p>
          <h1 className="mt-1 max-w-[16rem] font-display text-2xl font-extrabold leading-tight">
            Connexion sécurisée
          </h1>
        </div>
      </div>

      <div className="flex flex-col px-5 py-6 sm:px-10 lg:min-h-screen">
        <Link to={ROUTES.HOME} className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
            <HeartPulse className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-gray-900">
            MedIA <span className="text-[var(--primary)]">Care</span>
          </span>
        </Link>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="hidden text-xs font-semibold uppercase tracking-[0.16em] text-[var(--primary)] lg:block">
              Espace médecin & administration
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-gray-900">
              Connexion
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Saisissez vos identifiants. Votre rôle en base oriente automatiquement
              vers le bon tableau de bord.
            </p>
          </motion.div>

          <form onSubmit={handleSubmit(onSubmit)} className="login-stagger mt-8 space-y-5" noValidate>
            <AuthField
              id="email"
              type="email"
              label="Adresse e-mail"
              autoComplete="email"
              inputMode="email"
              placeholder="prenom.nom@media-care.cg"
              icon={<Mail />}
              error={errors.email?.message}
              {...register('email')}
            />

            <AuthField
              id="password"
              type="password"
              label="Mot de passe"
              autoComplete="current-password"
              placeholder="Votre mot de passe"
              icon={<Lock />}
              error={errors.password?.message}
              labelAction={
                <Link to={ROUTES.FORGOT_PASSWORD} className="text-sm font-semibold text-[var(--primary)] hover:underline">
                  Mot de passe oublié ?
                </Link>
              }
              {...register('password')}
            />

            {error && (
              <div role="alert" className="flex gap-3 rounded-[10px] border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-3 text-sm text-[#B42318]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  {error}
                  {wrongSurfaceUrl && (
                    <a href={wrongSurfaceUrl} className="mt-1.5 block font-semibold text-[#B42318] underline underline-offset-2">
                      Ouvrir l’espace établissement
                    </a>
                  )}
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="h-12 w-full gap-2 rounded-[10px] bg-[var(--primary)] text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors hover:bg-[var(--primary-dark)] focus-visible:shadow-[0_0_0_4px_rgb(var(--primary-rgb)/0.25)] focus-visible:outline-none focus-visible:ring-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Connexion…
                </>
              ) : (
                <>
                  Accéder à mon espace
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-500">
            Médecin spécialiste ?{' '}
            <Link to={ROUTES.REGISTER} className="font-semibold text-[var(--primary)] hover:underline">
              Créer un compte
            </Link>
          </p>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
          <Shield className="h-3 w-3" /> Connexion sécurisée — MedIA Care
        </p>
      </div>

      <div className="relative hidden overflow-hidden bg-[var(--primary-deep)] lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--primary)] via-[var(--primary-dark)] to-[#081a3d]" />
        {/* Halos lumineux en mouvement lent */}
        <motion.div
          aria-hidden="true"
          className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#60A5FA]/30 blur-3xl"
          animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="absolute -right-20 bottom-24 h-96 w-96 rounded-full bg-[#A78BFA]/20 blur-3xl"
          animate={{ x: [0, -30, 0], y: [0, -40, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:22px_22px]" />

        <motion.img
          src="/images/medecin7.png"
          alt=""
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          className="anim-float absolute bottom-0 right-0 h-[86%] max-w-[68%] object-contain object-bottom drop-shadow-[0_30px_60px_rgba(0,0,0,0.35)]"
        />

        {/* Badges flottants (verre dépoli) */}
        {[
          { icon: Sparkles, title: 'Résumé IA prêt', text: 'Triage 2/5 · cardiologie', className: 'left-[8%] top-[36%]', delay: 0.6, float: 'anim-float' },
          { icon: Video, title: 'Visio HD chiffrée', text: 'Salle prête en 1 clic', className: 'right-[30%] top-[22%]', delay: 0.8, float: 'anim-float-delayed' },
          { icon: BellRing, title: 'Nouvelle demande', text: 'CHU de Dolisie · il y a 2 min', className: 'left-[14%] top-[58%]', delay: 1, float: 'anim-float-delayed' },
        ].map((badge) => {
          const Icon = badge.icon;
          return (
            <motion.div
              key={badge.title}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: badge.delay, type: 'spring', stiffness: 200, damping: 18 }}
              className={`absolute z-10 ${badge.className}`}
            >
              <div className={`${badge.float} flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-white shadow-2xl backdrop-blur-md`}>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
                  <Icon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{badge.title}</span>
                  <span className="block text-xs text-white/70">{badge.text}</span>
                </span>
              </div>
            </motion.div>
          );
        })}

        <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white">
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
            Espace des spécialistes et de l’administration
          </motion.p>
          <div className="max-w-md">
            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-4xl font-extrabold leading-tight xl:text-[44px]"
            >
              Vos demandes hospitalières, prêtes avant la visio.
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="mt-4 max-w-sm text-sm text-white/75"
            >
              Résumé IA, priorités cliniques, ordonnances et téléconsultation — un seul espace médecin.
            </motion.p>
          </div>
        </div>
      </div>
    </div>
  );
}
