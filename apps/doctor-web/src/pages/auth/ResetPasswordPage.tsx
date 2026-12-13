import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { z } from 'zod';
import { Eye, EyeOff, Lock, ArrowLeft, HeartPulse } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { resetPasswordWithToken, getApiErrorMessage } from '@/services/api/auth';

const resetSchema = z.object({
  newPassword: z.string().min(8, '8 caractères minimum').regex(/[A-Za-z]/, 'Ajoutez une lettre').regex(/\d/, 'Ajoutez un chiffre'),
  confirmPassword: z.string().min(8, 'Confirmation requise'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['confirmPassword'],
});

type ResetFormData = z.infer<typeof resetSchema>;

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token')?.trim() ?? '', [params]);
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (data: ResetFormData) => {
    if (!token) {
      setServerError('Lien invalide. Demandez un nouvel email de réinitialisation.');
      return;
    }
    setServerError(null);
    setIsSaving(true);
    try {
      await resetPasswordWithToken(token, data.newPassword, data.confirmPassword);
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Impossible de réinitialiser le mot de passe.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f7f6f3] lg:h-dvh lg:overflow-hidden">
      <header className="z-40 shrink-0 border-b border-gray-100 bg-white">
        <div className="flex h-[72px] items-center justify-between px-4 sm:px-8">
          <Link to={ROUTES.HOME} className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0c3c7c]">
              <HeartPulse className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-lg font-bold text-[#0c1e3a]">
              MedIA <span className="text-[#0c3c7c]">Care</span>
            </span>
          </Link>
          <Button asChild variant="outline" className="h-10 rounded-xl">
            <Link to={ROUTES.LOGIN}>Connexion</Link>
          </Button>
        </div>
      </header>

      <div className="relative h-40 shrink-0 overflow-hidden bg-[#0c3c7c] lg:hidden">
        <img src="/images/medecin7.png" alt="" className="absolute bottom-0 right-[-8%] h-[130%] object-contain" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c3c7c] via-[#0c3c7c]/80 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-center px-5 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">Nouveau mot de passe</p>
          <h1 className="mt-1 font-display text-xl font-extrabold">Sécurisez votre compte</h1>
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
            <span className="inline-flex rounded-full bg-white/12 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90 ring-1 ring-white/20">
              Réinitialisation
            </span>
            <h1 className="mt-5 max-w-[17rem] font-display text-3xl font-extrabold leading-tight text-white">
              Choisissez un mot de passe robuste
            </h1>
            <p className="mt-3 max-w-[18rem] text-sm leading-relaxed text-white/75">
              8 caractères minimum, avec au moins une lettre et un chiffre.
            </p>
          </div>
        </aside>

        <section className="flex items-start justify-center bg-[#faf9f7] px-4 py-8 sm:px-8 lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl shadow-gray-200/50 ring-1 ring-gray-100 sm:p-8"
          >
            <h2 className="font-display text-2xl font-extrabold text-gray-900">Nouveau mot de passe</h2>
            <p className="mt-2 text-sm text-gray-500">
              {!token ? 'Ce lien est incomplet ou expiré.' : 'Définissez votre nouveau mot de passe, puis reconnectez-vous.'}
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <div>
                <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    id="newPassword"
                    type={show ? 'text' : 'password'}
                    className="h-12 rounded-xl pl-11 pr-11"
                    {...register('newPassword')}
                  />
                  <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.newPassword && <p className="mt-1 text-xs text-red-500">{errors.newPassword.message}</p>}
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirmer</Label>
                <Input id="confirmPassword" type="password" className="mt-1.5 h-12 rounded-xl" {...register('confirmPassword')} />
                {errors.confirmPassword && <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>}
              </div>
              {serverError && <div className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{serverError}</div>}
              <Button
                type="submit"
                disabled={isSaving || !token}
                className="h-12 w-full rounded-xl bg-[#0c3c7c] font-semibold text-white hover:bg-[#0a3268]"
              >
                {isSaving ? 'Enregistrement...' : 'Enregistrer le mot de passe'}
              </Button>
            </form>

            <Link to={ROUTES.FORGOT_PASSWORD} className="mt-6 flex items-center justify-center gap-2 text-sm text-[#0c3c7c] hover:underline">
              <ArrowLeft className="h-4 w-4" />
              Demander un nouveau lien
            </Link>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
