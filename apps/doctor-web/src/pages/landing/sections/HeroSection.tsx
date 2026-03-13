import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Play,
  Activity,
  Star,
  TrendingUp,
  Heart,
  UserRound,
  Stethoscope,
  ShieldCheck,
  HeartPulse,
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

/* ── 5 Partner logos (SVG inline, larger sizes) ── */
const partnerLogos = [
  {
    name: 'Google',
    svg: (
      <svg viewBox="0 0 272 92" className="h-10 w-auto">
        <path d="M115.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18C71.25 34.32 81.24 25 93.5 25s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44S80.99 39.2 80.99 47.18c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z" fill="#EA4335"/>
        <path d="M163.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18C119.25 34.32 129.24 25 141.5 25s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44s-12.51 5.46-12.51 13.44c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z" fill="#FBBC05"/>
        <path d="M209.75 26.34v39.82c0 16.38-9.66 23.07-21.08 23.07-10.75 0-17.22-7.19-19.66-13.07l8.48-3.53c1.51 3.61 5.21 7.87 11.17 7.87 7.31 0 11.84-4.51 11.84-13v-3.19h-.34c-2.18 2.69-6.38 5.04-11.68 5.04-11.09 0-21.25-9.66-21.25-22.09 0-12.52 10.16-22.26 21.25-22.26 5.29 0 9.49 2.35 11.68 4.96h.34v-3.61h9.25zm-8.56 20.92c0-7.81-5.21-13.52-11.84-13.52-6.72 0-12.35 5.71-12.35 13.52 0 7.73 5.63 13.36 12.35 13.36 6.63 0 11.84-5.63 11.84-13.36z" fill="#4285F4"/>
        <path d="M225 3v65h-9.5V3h9.5z" fill="#34A853"/>
        <path d="M262.02 54.48l7.56 5.04c-2.44 3.61-8.32 9.83-18.48 9.83-12.6 0-22.01-9.74-22.01-22.18 0-13.2 9.49-22.18 20.92-22.18 11.51 0 17.14 9.16 18.98 14.11l1.01 2.52-29.65 12.28c2.27 4.45 5.8 6.72 10.75 6.72 4.96 0 8.4-2.44 10.92-6.14zm-23.27-7.98l19.82-8.23c-1.09-2.77-4.37-4.7-8.23-4.7-4.95 0-11.84 4.37-11.59 12.93z" fill="#EA4335"/>
        <path d="M35.29 41.19V32H67c.31 1.64.47 3.58.47 5.68 0 7.06-1.93 15.79-8.15 22.01-6.05 6.3-13.78 9.66-24.02 9.66C16.32 69.35.36 53.89.36 34.91.36 15.93 16.32.47 35.3.47c10.5 0 17.98 4.12 23.6 9.49l-6.64 6.64c-4.03-3.78-9.49-6.72-16.97-6.72-13.86 0-24.7 11.17-24.7 25.03 0 13.86 10.84 25.03 24.7 25.03 8.99 0 14.11-3.61 17.39-6.89 2.66-2.66 4.41-6.46 5.1-11.65l-22.49-.01z" fill="#4285F4"/>
      </svg>
    ),
  },
  {
    name: 'Microsoft',
    svg: (
      <svg viewBox="0 0 23 23" className="h-9 w-auto">
        <rect x="1" y="1" width="10" height="10" fill="#F25022"/>
        <rect x="12" y="1" width="10" height="10" fill="#7FBA00"/>
        <rect x="1" y="12" width="10" height="10" fill="#00A4EF"/>
        <rect x="12" y="12" width="10" height="10" fill="#FFB900"/>
      </svg>
    ),
  },
  {
    name: 'Apple',
    svg: (
      <svg viewBox="0 0 170 170" className="h-10 w-auto">
        <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.2-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.52 3.24-12.68 3.35-4.93.21-9.84-1.96-14.75-6.52-3.13-2.73-7.05-7.41-11.76-14.04-5.05-7.14-9.2-15.42-12.43-24.87C18.91 110.3 17 100.52 17 91.03c0-10.92 2.36-20.34 7.07-28.22 3.71-6.33 8.64-11.33 14.83-14.99 6.19-3.66 12.88-5.53 20.09-5.64 3.92 0 9.06 1.21 15.43 3.59 6.35 2.39 10.43 3.6 12.22 3.6 1.34 0 5.87-1.42 13.56-4.24 7.27-2.61 13.41-3.7 18.44-3.26 13.62 1.1 23.85 6.47 30.63 16.15-12.19 7.38-18.22 17.72-18.1 31 .11 10.34 3.86 18.95 11.24 25.8 3.34 3.17 7.07 5.62 11.22 7.36-.9 2.61-1.85 5.11-2.86 7.51zM119.11 7.24c0 8.1-2.96 15.67-8.86 22.67-7.12 8.32-15.73 13.13-25.07 12.37a25.17 25.17 0 01-.19-3.07c0-7.78 3.39-16.1 9.4-22.9 3-3.44 6.82-6.31 11.45-8.6 4.62-2.26 8.99-3.51 13.1-3.71.12 1.1.17 2.2.17 3.24z" fill="#555"/>
      </svg>
    ),
  },
  {
    name: 'Samsung',
    svg: (
      <svg viewBox="0 0 546 80" className="h-8 w-auto">
        <path d="M75.57 42.43c-5.37-2.26-8.18-3.64-8.18-6.52 0-2.26 2.07-4.14 6.19-4.14 4.63 0 8.37 1.7 8.37 1.7l2.96-9.2s-3.26-2.04-11.11-2.04c-11.56 0-19.55 6.64-19.55 15.98 0 5.28 3.74 9.34 8.71 12.24 4.02 2.34 5.44 3.98 5.44 6.42 0 2.56-2.04 4.62-5.88 4.62-5.66 0-10.78-2.94-10.78-2.94l-3.16 9.28s4.82 3.26 12.94 3.26c11.88 0 20.22-5.86 20.22-16.38 0-5.72-4.28-9.78-10.17-12.28zm67.86-19.58h-14.02l.01 21.26c0 1.42-.18 2.86-.56 3.96-1.16 3.06-3.86 6.22-8.16 6.22-5.68 0-7.86-4.34-7.86-10.74V22.85h-14.04v22.36c0 14.56 7.76 21.18 18.06 21.18 8.78 0 12.54-4.8 14.48-8.06h.3l.72 6.96h12.44c-.2-4.28-.38-9.28-.38-15.08V22.85zm45.62 0h-14.02l.01 21.26c0 1.42-.18 2.86-.56 3.96-1.16 3.06-3.86 6.22-8.16 6.22-5.68 0-7.86-4.34-7.86-10.74V22.85h-14.04v22.36c0 14.56 7.76 21.18 18.06 21.18 8.78 0 12.54-4.8 14.48-8.06h.3l.72 6.96h12.44c-.2-4.28-.38-9.28-.38-15.08V22.85zm84.08 42.44h13.74V39.67c0-1.56.12-3.12.48-4.22 1.16-3.76 4.26-7.66 9.24-7.66 6.52 0 9.12 4.98 9.12 12.28v25.22h13.74V38.73c0-1.24.22-2.96.56-4.08 1.26-3.54 4.22-7.4 9.04-7.4 6.56 0 9.32 4.98 9.32 13.62v24.42h13.74V39.15c0-16.1-9.44-22.18-19.22-22.18-4.52 0-8.16 1.26-11.28 3.22-2.4 1.52-4.52 3.6-6.28 6.24h-.2c-2.48-5.68-7.56-9.46-14.42-9.46-9.02 0-13.18 4.92-15.36 8.52h-.28l-.66-7.42h-12.3c.2 4.62.24 9.66.24 15.7v31.52zM485.35 3.73h-13.88v22.76h-.24c-2.74-4.26-7.88-7.52-15-7.52-10.84 0-21.52 8.66-21.38 26.76 0 15.74 9.52 25.38 20.42 25.38 7.46 0 13.14-3.64 16.1-9.08h.32l.62 7.98h12.38c-.18-3.66-.34-10-.34-16.22V3.73zm-13.88 42.16c0 1.32-.1 2.62-.36 3.72-1.22 4.36-5.02 7.46-9.68 7.46-6.84 0-11.38-5.54-11.38-14.3 0-8.2 3.74-14.96 11.44-14.96 4.96 0 8.52 3.42 9.66 7.42.26 1.02.32 2.14.32 3.18v7.48zm-220.7-1.26c0-2.9.14-5.12.56-7.14 1.56-7.38 6.28-10.86 11.18-10.86 7.84 0 10.64 7.38 10.64 16.04 0 11.18-4.62 16.66-10.82 16.66-5.5 0-9.86-3.76-11.14-10.4-.24-1.22-.42-3.04-.42-4.3zm-13.58 1.82c0 17.1 11.52 24.66 22.94 24.66 8.7 0 14-3.18 17.14-6.92h.22l.86 5.82h12.16c-.34-4.06-.52-10.5-.52-16.6V3.73h-13.86v18.78h-.22c-2.82-4.16-7.9-6.34-14.28-6.34-12.34 0-24.44 9.9-24.44 30.28zm288.79-9.22c0-11.04 3.56-16.68 10.42-16.68 3.98 0 6.88 2.42 8.06 4.34.42.72.72 1.68.72 2.78V49.4c0 .82-.14 1.74-.48 2.56-1.22 2.86-4.22 5.54-8.42 5.54-6.84 0-10.3-5.76-10.3-15.48v-4.79zm32.86-15.08c-.2 2.96-.34 7.44-.34 13.02v26.98c0 10.84-2.12 17.48-6.66 21.58-4.56 4.24-11.12 5.6-17.04 5.6-5.58 0-11.76-1.36-15.48-3.86l2.14-10.22c3.02 1.94 7.74 3.66 13.66 3.66 8.66 0 15-4.52 15-16.34V60.5h-.22c-2.6 4.32-7.62 7.8-14.86 7.8-11.58 0-19.84-9.84-19.84-22.78 0-15.82 10.32-24.84 21.04-24.84 8.08 0 12.52 4.24 14.56 8.08h.28l.56-6.91h13.2z" fill="#666"/>
      </svg>
    ),
  },
  {
    name: 'Philips',
    svg: (
      <svg viewBox="0 0 200 40" className="h-9 w-auto">
        <text x="0" y="32" fontFamily="Arial, sans-serif" fontSize="36" fontWeight="bold" fill="#666" letterSpacing="2">PHILIPS</text>
      </svg>
    ),
  },
];

// Duplicate for seamless loop
const marqueeLogos = [...partnerLogos, ...partnerLogos];

export function HeroSection() {
  return (
    <section
      id="accueil"
      className="relative overflow-hidden bg-white pb-8 pt-24 lg:pb-16 lg:pt-32"
    >
      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-primary-50/50 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-[300px] w-[300px] rounded-full bg-gray-100/50 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* ====== Left Column – Copy ====== */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col"
          >
            <motion.div variants={itemVariants} className="mb-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-1.5 text-sm font-semibold text-gray-700">
                <Activity className="h-4 w-4" />
                Télémédecine au Congo-Brazzaville
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-gray-900 sm:text-5xl lg:text-[3.5rem] xl:text-6xl"
            >
              Téléconsultation
              <br />
              Médicale{' '}
              <span className="relative inline-block text-primary-600">
                Intelligente
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none">
                  <path d="M2 8C50 2 120 2 150 6C180 10 250 4 298 8" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.3"/>
                </svg>
              </span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-6 max-w-lg text-lg leading-relaxed text-gray-600 sm:text-xl"
            >
              Accédez aux meilleurs médecins congolais depuis chez vous. Diagnostics assistés par IA, consultations vidéo sécurisées, partout au Congo-Brazzaville.
            </motion.p>

            {/* CTA buttons */}
            <motion.div variants={itemVariants} className="mt-10 flex flex-wrap items-center gap-4">
              <Button
                asChild
                size="lg"
                className="h-14 gap-2 rounded-xl bg-primary-600 px-8 text-base font-semibold shadow-lg shadow-primary-600/25 transition-all hover:bg-primary-700 hover:shadow-xl hover:shadow-primary-600/30"
              >
                <Link to={ROUTES.REGISTER}>
                  Démarrer une consultation
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <button
                type="button"
                className="group flex items-center gap-3 rounded-xl px-5 py-3.5 font-medium text-gray-700 transition-colors hover:bg-gray-100"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-gray-100 transition-transform group-hover:scale-110">
                  <Play className="h-4 w-4 fill-primary-600 text-primary-600" />
                </span>
                Voir la démo
              </button>
            </motion.div>
          </motion.div>

          {/* ====== Right Column – Image + Floating Cards ====== */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto hidden w-full max-w-lg lg:block"
          >
            <div className="absolute left-1/2 top-1/2 -z-10 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2">
              <div className="h-full w-full rounded-full bg-gradient-to-br from-primary-100 to-primary-50 opacity-80" />
              <div className="absolute inset-4 rounded-full border-2 border-dashed border-primary-200/50" />
            </div>

            <div className="relative z-10">
              <motion.img
                src="/images/medecin5.png"
                alt="Médecin MedIA Care"
                className="mx-auto h-auto w-full max-w-md rounded-3xl object-cover"
                style={{ filter: 'drop-shadow(0 20px 40px rgba(37,99,235,0.15))' }}
                animate={{ y: [0, -8, 0, 8, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>

            {/* Floating cards */}
            <motion.div custom={0.7} variants={floatVariants} initial="hidden" animate="visible"
              className="absolute -left-6 top-[30%] z-20 flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5 shadow-xl shadow-gray-200/60 ring-1 ring-gray-100/50">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100">
                <Activity className="h-5 w-5 text-primary-600" />
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900">4 460 FCFA</p>
                <p className="text-xs text-gray-500">par consultation</p>
              </div>
            </motion.div>

            <motion.div custom={0.9} variants={floatVariants} initial="hidden" animate="visible"
              className="absolute -right-4 top-[15%] z-20 rounded-2xl bg-white px-5 py-4 shadow-xl shadow-gray-200/60 ring-1 ring-gray-100/50">
              <p className="text-2xl font-bold text-gray-900">250+</p>
              <div className="mt-1 flex -space-x-2">
                {[
                  { bg: 'bg-blue-500', Icon: UserRound },
                  { bg: 'bg-emerald-500', Icon: Stethoscope },
                  { bg: 'bg-violet-500', Icon: ShieldCheck },
                  { bg: 'bg-rose-500', Icon: HeartPulse },
                  { bg: 'bg-amber-500', Icon: Activity },
                ].map(({ bg, Icon }, i) => (
                  <div key={i} className={`flex h-7 w-7 items-center justify-center rounded-full ${bg} ring-2 ring-white`}>
                    <Icon className="h-3.5 w-3.5 text-white" />
                  </div>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-gray-500">Nouveaux patients ce mois</p>
            </motion.div>

            <motion.div custom={1.1} variants={floatVariants} initial="hidden" animate="visible"
              className="absolute -left-2 bottom-[18%] z-20 flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5 shadow-xl shadow-gray-200/60 ring-1 ring-gray-100/50">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-100">
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map((s) => (<Star key={s} className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />))}
                </div>
                <p className="text-xs text-gray-500">4.9/5 (2 847 avis)</p>
              </div>
            </motion.div>

            <motion.div custom={1.3} variants={floatVariants} initial="hidden" animate="visible"
              className="absolute bottom-[5%] right-0 z-20 flex items-center gap-3 rounded-full bg-white px-5 py-3 shadow-xl shadow-gray-200/60 ring-1 ring-gray-100/50">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">847+</span>
              <span className="text-sm font-medium text-gray-700">Appels patients</span>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}
              className="absolute right-[15%] top-[5%] z-20">
              <div className="relative flex h-12 w-12 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-20" />
                <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-red-500 shadow-lg">
                  <Heart className="h-4 w-4 fill-white text-white" />
                </span>
              </div>
            </motion.div>

            <motion.div custom={1.5} variants={floatVariants} initial="hidden" animate="visible"
              className="absolute -right-6 bottom-[35%] z-20 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 ring-1 ring-emerald-200/50">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              <span className="text-sm font-semibold text-emerald-700">+32% ce mois</span>
            </motion.div>
          </motion.div>
        </div>

        {/* ====== Partners Marquee ====== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.6 }}
          className="mt-20 border-t border-gray-100 pt-10"
        >
          <p className="mb-8 text-center text-sm font-medium uppercase tracking-widest text-gray-400">
            Futurs partenaires
          </p>
          <div className="relative overflow-hidden py-2">
            <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-28 bg-gradient-to-r from-white to-transparent" />
            <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-28 bg-gradient-to-l from-white to-transparent" />
            <div className="marquee-track flex items-center gap-20">
              {marqueeLogos.map((logo, i) => (
                <div
                  key={`${logo.name}-${i}`}
                  className="flex shrink-0 items-center gap-3 opacity-40 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0"
                >
                  {logo.svg}
                  <span className="text-base font-semibold text-gray-400">{logo.name}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
