import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Activity,
  Star,
  UserRound,
  Stethoscope,
  ShieldCheck,
  HeartPulse,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.15 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

const floatVariants = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: (delay: number) => ({
    opacity: 1,
    scale: 1,
    transition: { delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  }),
};

export function HeroSection() {
  return (
    <section
      id="accueil"
      className="relative overflow-hidden bg-white pb-16 pt-24 sm:pb-20 lg:pb-24 lg:pt-32 2xl:pb-28 2xl:pt-36 min-[1920px]:pb-32 min-[1920px]:pt-40"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-primary-50/50 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-[300px] w-[300px] rounded-full bg-gray-100/50 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[92rem] min-[1920px]:max-w-[110rem]">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20 2xl:gap-24">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col"
          >
            <motion.div variants={itemVariants} className="mb-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-1.5 text-sm font-semibold text-gray-700">
                <Activity className="h-4 w-4 animate-pulse text-primary-600" />
                Espace médecins spécialistes — Congo-Brazzaville
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="font-display text-[2rem] font-extrabold leading-[1.12] tracking-tight text-gray-900 sm:text-5xl lg:text-[3.5rem] xl:text-6xl 2xl:text-7xl"
            >
              Rejoignez le réseau
              <br />
              des{' '}
              <span className="relative inline-block text-primary-600">
                spécialistes
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none">
                  <path d="M2 8C50 2 120 2 150 6C180 10 250 4 298 8" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.3"/>
                </svg>
              </span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-6 max-w-lg text-base leading-relaxed text-gray-600 sm:text-xl 2xl:max-w-xl 2xl:text-2xl"
            >
              MedIA Care est l’espace des médecins spécialistes : recevez les demandes
              des établissements, consultez le résumé IA et réalisez vos téléconsultations
              vidéo en toute sécurité.
            </motion.p>

            <motion.div variants={itemVariants} className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <Button
                asChild
                size="lg"
                className="h-12 w-full gap-2 rounded-xl bg-primary-600 px-8 text-base font-semibold shadow-lg shadow-primary-600/25 transition-all hover:bg-primary-700 sm:h-14 sm:w-auto"
              >
                <Link to={ROUTES.REGISTER}>
                  Créer mon compte médecin
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 w-full gap-2 rounded-xl border-gray-200 px-6 text-base font-semibold text-gray-800 hover:bg-gray-50 sm:h-14 sm:w-auto"
              >
                <Link to={ROUTES.LOGIN}>
                  <LogIn className="h-5 w-5" />
                  Se connecter
                </Link>
              </Button>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-md lg:max-w-lg 2xl:max-w-xl"
          >
            <div className="absolute left-1/2 top-1/2 -z-10 h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 sm:h-[420px] sm:w-[420px] lg:h-[480px] lg:w-[480px]">
              <div className="h-full w-full rounded-full bg-gradient-to-br from-primary-100 to-primary-50 opacity-80" />
              <div className="landing-spin-slow absolute inset-4 rounded-full border-2 border-dashed border-primary-200/50" />
              <div className="absolute inset-12 animate-pulse rounded-full border border-primary-200/40" />
            </div>

            <motion.div
              className="relative z-10 px-4 sm:px-0"
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <img
                src="/images/medecin5.png"
                alt="Médecin spécialiste MedIA Care"
                className="mx-auto h-auto max-h-[320px] w-full max-w-[280px] rounded-3xl object-contain sm:max-h-[420px] sm:max-w-md lg:max-h-none 2xl:max-w-lg"
                style={{ filter: 'drop-shadow(0 20px 40px rgba(37,99,235,0.15))' }}
              />
            </motion.div>

            <motion.div
              custom={0.5}
              variants={floatVariants}
              initial="hidden"
              animate="visible"
              className="absolute left-0 top-[28%] z-20 hidden sm:block"
            >
              <div className="landing-float-slow flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl shadow-gray-200/60 ring-1 ring-gray-100/50">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100">
                <Stethoscope className="h-4 w-4 text-primary-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Demandes hôpital</p>
                <p className="text-xs text-gray-500">priorisées + résumé IA</p>
              </div>
              </div>
            </motion.div>

            <motion.div
              custom={0.7}
              variants={floatVariants}
              initial="hidden"
              animate="visible"
              className="absolute right-0 top-[12%] z-20 hidden sm:block"
            >
              <div className="landing-float rounded-2xl bg-white px-4 py-3 shadow-xl shadow-gray-200/60 ring-1 ring-gray-100/50">
              <p className="text-xl font-bold text-gray-900">120+</p>
              <div className="mt-1 flex -space-x-2">
                {[
                  { bg: 'bg-blue-500', Icon: UserRound },
                  { bg: 'bg-emerald-500', Icon: Stethoscope },
                  { bg: 'bg-violet-500', Icon: ShieldCheck },
                  { bg: 'bg-rose-500', Icon: HeartPulse },
                ].map(({ bg, Icon }, i) => (
                  <div key={i} className={`flex h-6 w-6 items-center justify-center rounded-full ${bg} ring-2 ring-white`}>
                    <Icon className="h-3 w-3 text-white" />
                  </div>
                ))}
              </div>
              <p className="mt-1 text-xs text-gray-500">spécialistes inscrits</p>
              </div>
            </motion.div>

            <motion.div
              custom={0.9}
              variants={floatVariants}
              initial="hidden"
              animate="visible"
              className="absolute bottom-[8%] left-2 z-20 sm:left-0"
            >
              <div className="landing-float-slow flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-xl shadow-gray-200/60 ring-1 ring-gray-100/50 sm:gap-3 sm:px-5 sm:py-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-yellow-100 sm:h-10 sm:w-10">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400 sm:h-5 sm:w-5" />
              </div>
              <div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-[11px] text-gray-500">Plateforme médecins</p>
              </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
