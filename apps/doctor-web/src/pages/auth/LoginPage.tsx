import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  ArrowRight,
  Heart,
  Activity,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { loginSchema, type LoginFormData } from '@/utils/validators';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const images = ['/images/medecin7.png', '/images/docteur3.png'];

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [currentImg, setCurrentImg] = useState(0);
  const [loginRole, setLoginRole] = useState<'doctor' | 'admin'>('doctor');
  const navigate = useNavigate();
  const { login, isLoading, error } = useAuthStore();

  // Auto-switch image every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentImg((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data.email, data.password, loginRole);
      navigate(loginRole === 'admin' ? ROUTES.ADMIN_DASHBOARD : ROUTES.DASHBOARD);
    } catch {
      // Error handled by store
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* ══════════ Left — Form ══════════ */}
      <div className="flex w-full flex-col justify-between bg-white px-6 py-4 sm:px-8 lg:w-[44%] lg:px-10 xl:px-14">
        <div className="h-8" />

        {/* Form — centered */}
        <div className="mx-auto w-full max-w-[340px]">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
              Bon retour !
            </h1>
            <p className="mt-1 text-[13px] text-gray-500">
              Simplifiez votre pratique avec <strong className="text-gray-700">MedIA Care</strong>.
            </p>
          </motion.div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-3">
            <div className="grid grid-cols-2 rounded-xl border border-gray-200 bg-gray-50 p-1">
              <button
                type="button"
                onClick={() => setLoginRole('doctor')}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  loginRole === 'doctor' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                }`}
              >
                Médecin
              </button>
              <button
                type="button"
                onClick={() => setLoginRole('admin')}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  loginRole === 'admin' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                }`}
              >
                Administration
              </button>
            </div>

            {/* Email */}
            <div>
              <Label htmlFor="email" className="text-xs font-medium text-gray-600">Email</Label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="docteur@media-care.com"
                  className="h-10 rounded-xl border-gray-200 bg-white pl-10 text-sm focus:border-gray-900 focus:ring-1 focus:ring-gray-900/10"
                  {...register('email')}
                />
              </div>
              {errors.email && <p className="mt-0.5 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password" className="text-xs font-medium text-gray-600">Mot de passe</Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="h-10 rounded-xl border-gray-200 bg-white pl-10 pr-10 text-sm focus:border-gray-900 focus:ring-1 focus:ring-gray-900/10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-0.5 text-xs text-red-500">{errors.password.message}</p>}
            </div>

            {/* Forgot */}
            <div className="flex justify-end pt-0.5">
              <Link to={ROUTES.FORGOT_PASSWORD} className="text-xs font-semibold text-gray-900 hover:underline">
                Mot de passe oublié ?
              </Link>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 p-2 text-xs text-red-600">{error}</div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              disabled={isLoading}
              className="h-10 w-full gap-2 rounded-xl bg-gray-900 text-sm font-bold text-white hover:bg-gray-800"
            >
              {isLoading ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Connexion...
                </>
              ) : (
                <>
                  Se connecter
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            {/* Divider */}
            <div className="relative py-0.5">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100" /></div>
              <div className="relative flex justify-center"><span className="bg-white px-3 text-[11px] text-gray-400">ou continuer avec</span></div>
            </div>

            {/* Social buttons */}
            <div className="flex justify-center gap-3">
              {[
                <svg key="g" viewBox="0 0 24 24" className="h-4 w-4"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>,
                <svg key="a" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.32 2.32-2.12 4.45-3.74 4.25z"/></svg>,
                <svg key="f" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>,
              ].map((icon, i) => (
                <button
                  key={i}
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-900 text-white transition-transform hover:scale-105"
                >
                  {icon}
                </button>
              ))}
            </div>

            {/* Register */}
            <p className="text-center text-xs text-gray-500">
              Pas encore membre ?{' '}
              <Link to={ROUTES.REGISTER} className="font-semibold text-primary-600 hover:underline">
                Créer un compte
              </Link>
            </p>
          </form>
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between text-[10px] text-gray-400">
          <div className="flex items-center gap-1">
            <Shield className="h-3 w-3" />
            <span>SSL 256-bit</span>
          </div>
          <span>Connectez-vous selon votre rôle</span>
        </div>
      </div>

      {/* ══════════ Right — Image card ══════════ */}
      <div className="hidden flex-1 items-center justify-center p-5 lg:flex">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[28px] bg-gradient-to-br from-emerald-50 via-teal-50/80 to-cyan-50/60"
        >
          {/* Decorative curves */}
          <svg className="pointer-events-none absolute right-6 top-6 opacity-15" width="90" height="70" viewBox="0 0 100 80" fill="none">
            <path d="M10 10 C30 10, 30 40, 50 40 S70 70, 90 70" stroke="#059669" strokeWidth="2" fill="none" />
            <path d="M20 5 C40 5, 40 35, 60 35 S80 65, 100 65" stroke="#059669" strokeWidth="1.5" fill="none" />
          </svg>

          {/* Image carousel — centered vertically & horizontally */}
          <div className="relative z-10 flex flex-1 items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.img
                key={currentImg}
                src={images[currentImg]}
                alt="Médecin MedIA Care"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.6 }}
                className="max-h-[60vh] w-auto max-w-[90%] object-contain drop-shadow-2xl"
                style={{ margin: '0 auto' }}
              />
            </AnimatePresence>
          </div>

          {/* Floating cards */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="absolute left-5 top-[20%] z-20 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-lg shadow-gray-200/50"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50">
              <Heart className="h-3.5 w-3.5 fill-red-500 text-red-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Santé</p>
              <p className="text-[10px] text-gray-500">Suivi 24/7</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="absolute right-5 top-[32%] z-20 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-lg shadow-gray-200/50"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50">
              <Activity className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Consultations</p>
              <div className="mt-0.5 flex items-center gap-1">
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full w-[84%] rounded-full bg-emerald-500" />
                </div>
                <span className="text-[9px] font-semibold text-emerald-600">84%</span>
              </div>
            </div>
          </motion.div>

          {/* Pagination dots */}
          <div className="relative z-10 mb-4 flex items-center justify-center gap-1.5">
            {images.map((_, i) => (
              <div
                key={i}
                className={`rounded-full transition-all duration-300 ${
                  i === currentImg
                    ? 'h-2 w-5 bg-gray-900'
                    : 'h-2 w-2 bg-gray-300'
                }`}
              />
            ))}
          </div>

          {/* Tagline */}
          <div className="relative z-10 pb-6 text-center">
            <p className="text-base font-bold text-gray-900">
              La télémédecine au Congo
            </p>
            <p className="text-xs text-gray-500">
              avec <strong className="text-gray-700">MedIA Care</strong>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
