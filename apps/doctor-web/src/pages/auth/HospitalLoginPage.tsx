import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Building2, Clock, HeartPulse, Loader2, Lock, ShieldCheck, Stethoscope } from 'lucide-react';
import { consumeAuthRedirect, useAuthStore, WrongSurfaceError } from '@/store/authStore';
import { loginSchema, type LoginFormData } from '@/utils/validators';
import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { Button } from '@/components/ui/button';
import { AuthField } from '@/components/auth/AuthField';

const benefits = [
  { icon: ShieldCheck, label: 'Profils spécialistes vérifiés' },
  { icon: Stethoscope, label: 'Priorité clinique et dossier complet' },
  { icon: Clock, label: 'Téléconsultation sans délai' },
];

export function HospitalLoginPage() {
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
      const redirect = consumeAuthRedirect();
      navigate(redirect?.startsWith('/hospital') ? redirect : ROUTES.HOSPITAL_DASHBOARD);
    } catch (err) {
      if (err instanceof WrongSurfaceError) {
        setWrongSurfaceUrl(err.redirectUrl || APP_CONFIG.DOCTOR_APP_URL);
      }
    }
  };

  return (
    <div className="min-h-dvh bg-white lg:grid lg:grid-cols-2">
      <aside className="relative hidden min-h-dvh overflow-hidden lg:flex lg:flex-col lg:justify-end">
        <img
          src="/images/hero-background.jpg"
          alt="Extérieur d’un hôpital"
          className="anim-kenburns absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#1e6b5f]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b2c27]/90 via-[#1e6b5f]/35 to-[#1e6b5f]/20" />
        <div className="absolute inset-x-0 bottom-0 h-[62%] backdrop-blur-[10px] [mask-image:linear-gradient(to_top,black_42%,transparent_100%)]" />

        <div className="login-stagger relative z-10 px-10 pb-14 pt-12 xl:px-14">
          <div className="mb-10 flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <HeartPulse className="h-5 w-5 text-white" />
            </span>
            <div>
              <p className="text-base font-bold text-white">MedIA Care</p>
              <p className="text-xs text-white/70">Espace établissement</p>
            </div>
          </div>

          <h1 className="max-w-lg text-4xl font-bold leading-[1.12] text-white xl:text-5xl">
            La télémédecine,
            <br />
            au cœur de l’hôpital.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">
            Réservez un avis spécialiste depuis votre centre de santé. Dossier, examens
            et priorité clinique arrivent déjà prêts avant la visio.
          </p>
          <ul className="mt-8 space-y-4">
            {benefits.map((item) => {
              const Icon = item.icon;
              return (
                <motion.li
                  key={item.label}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + benefits.indexOf(item) * 0.12 }}
                  className="flex items-center gap-3"
                >
                  <span className="inline-flex rounded-full bg-white/15 p-2">
                    <Icon className="h-4 w-4 text-sky-200" />
                  </span>
                  <span className="text-sm font-medium text-sky-200">{item.label}</span>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </aside>

      <main className="flex min-h-dvh flex-col bg-white">
        <div className="relative h-48 overflow-hidden lg:hidden">
          <img
            src="/images/hero-background.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#1e6b5f]/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b2c27]/90 via-[#1e6b5f]/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-24 backdrop-blur-[8px] [mask-image:linear-gradient(to_top,black,transparent)]" />
          <div className="relative z-10 flex h-full flex-col justify-end px-6 pb-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">
              Espace établissement
            </p>
            <h1 className="mt-1 max-w-xs text-2xl font-bold leading-tight">
              La télémédecine, au cœur de l’hôpital.
            </h1>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-[420px] space-y-6"
          >
            <div>
              <h2 className="text-2xl font-bold text-[#1a2332]">Bon retour !</h2>
              <p className="mt-1.5 text-sm text-gray-500">
                Entrez vos identifiants pour accéder à votre compte établissement.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="login-stagger space-y-5" noValidate>
              <AuthField
                id="hospital-email"
                type="email"
                label="E-mail de l’établissement"
                autoComplete="email"
                inputMode="email"
                placeholder="hopital.demo@media-care.cg"
                icon={<Building2 />}
                accent="hospital"
                error={errors.email?.message}
                {...register('email')}
              />

              <AuthField
                id="hospital-password"
                type="password"
                label="Mot de passe"
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                icon={<Lock />}
                accent="hospital"
                error={errors.password?.message}
                labelAction={
                  <Link to={ROUTES.FORGOT_PASSWORD} className="text-sm font-semibold text-[#1e6b5f] hover:underline">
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
                        Ouvrir l’espace médecin
                      </a>
                    )}
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="h-12 w-full gap-2 rounded-[10px] bg-[#1e6b5f] text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors hover:bg-[#164f46] focus-visible:shadow-[0_0_0_4px_rgba(30,107,95,0.25)] focus-visible:outline-none focus-visible:ring-0"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Connexion…
                  </>
                ) : (
                  'Se connecter'
                )}
              </Button>
            </form>

            <p className="flex items-center justify-center gap-1.5 text-xs text-[#667085]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Accès réservé aux établissements partenaires de MedIA Care
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
