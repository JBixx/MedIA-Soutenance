import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { z } from 'zod';
import { Mail, ArrowLeft, HeartPulse, Shield } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { requestPasswordReset, getApiErrorMessage } from '@/services/api/auth';

const forgotPasswordSchema = z.object({
  email: z.string().min(1, "L'email est requis").email("Format d'email invalide"),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const loginHref = APP_CONFIG.APP_SURFACE === 'hospital' ? '/' : ROUTES.LOGIN;
  const homeHref = APP_CONFIG.APP_SURFACE === 'hospital' ? '/' : ROUTES.HOME;

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setServerError(null);
    setIsSending(true);
    try {
      await requestPasswordReset(data.email.trim());
      setSuccess(true);
    } catch (err) {
      setServerError(getApiErrorMessage(err, "Impossible d'envoyer l'email. Réessayez."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f7f6f3] lg:h-dvh lg:overflow-hidden">
      <header className="z-40 shrink-0 border-b border-gray-100 bg-white">
        <div className="flex h-[72px] items-center justify-between px-4 sm:px-8">
          <Link to={homeHref} className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0c3c7c] shadow-md shadow-[#0c3c7c]/20">
              <HeartPulse className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-lg font-bold text-[#0c1e3a]">
              MedIA <span className="text-[#0c3c7c]">Care</span>
            </span>
          </Link>
          <Button asChild variant="outline" className="h-10 rounded-xl">
            <Link to={loginHref}>Connexion</Link>
          </Button>
        </div>
      </header>

      <div className="relative h-40 shrink-0 overflow-hidden bg-[#0c3c7c] lg:hidden">
        <img src="/images/medecin7.png" alt="" className="absolute bottom-0 right-[-8%] h-[130%] object-contain" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c3c7c] via-[#0c3c7c]/80 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-center px-5 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">Sécurité du compte</p>
          <h1 className="mt-1 font-display text-xl font-extrabold">Mot de passe oublié</h1>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(280px,38%)_minmax(0,1fr)] lg:overflow-hidden">
        <aside className="relative hidden overflow-hidden bg-[#0c3c7c] lg:block">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0c3c7c] via-[#1a5bb5] to-[#071a38]" />
          <img
            src="/images/medecin7.png"
            alt=""
            className="absolute bottom-0 right-0 h-[72%] max-w-[88%] object-contain object-bottom drop-shadow-2xl"
          />
          <div className="relative z-10 p-8 xl:p-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90 ring-1 ring-white/20">
              Accès sécurisé
            </span>
            <h1 className="mt-5 max-w-[17rem] font-display text-3xl font-extrabold leading-tight text-white">
              Récupérez l’accès à votre espace
            </h1>
            <p className="mt-3 max-w-[18rem] text-sm leading-relaxed text-white/75">
              Un lien de réinitialisation est envoyé sur votre email professionnel.
              Il expire au bout de 60 minutes.
            </p>
          </div>
        </aside>

        <section className="flex items-start justify-center bg-[#faf9f7] px-4 py-8 sm:px-8 lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl shadow-gray-200/50 ring-1 ring-gray-100 sm:p-8"
          >
            <h2 className="font-display text-2xl font-extrabold text-gray-900">
              {success ? 'Email envoyé' : 'Mot de passe oublié ?'}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {success
                ? `Si un compte existe pour ${getValues('email')}, un lien vient d’être envoyé.`
                : 'Saisissez l’email de votre compte médecin, hôpital ou administration.'}
            </p>

            {success ? (
              <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                Consultez votre boîte de réception (et les spams), puis suivez le lien pour choisir un nouveau mot de passe.
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
                <div>
                  <Label htmlFor="email">Email professionnel</Label>
                  <div className="relative mt-1.5">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="prenom.nom@media-care.cg"
                      className="h-12 rounded-xl pl-11"
                      {...register('email')}
                    />
                  </div>
                  {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
                </div>
                {serverError && (
                  <div className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{serverError}</div>
                )}
                <Button
                  type="submit"
                  disabled={isSending}
                  className="h-12 w-full rounded-xl bg-[#0c3c7c] font-semibold text-white hover:bg-[#0a3268]"
                >
                  {isSending ? 'Envoi en cours...' : 'Envoyer le lien'}
                </Button>
              </form>
            )}

            <Link
              to={loginHref}
              className="mt-6 flex items-center justify-center gap-2 text-sm text-[#0c3c7c] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour à la connexion
            </Link>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
              <Shield className="h-3 w-3" /> Lien unique, valable 60 minutes
            </p>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
