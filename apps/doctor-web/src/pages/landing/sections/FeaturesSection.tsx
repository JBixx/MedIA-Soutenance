import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Phone as PhoneIcon,
  Mic,
  Monitor,
  Camera,
  CalendarCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const services = [
  'Réservation hôpital → spécialiste',
  'Priorités médicales intégrées',
  'Résumé & pré-diagnostic IA',
  'Téléconsultation vidéo sécurisée',
  'Dossier patient & examens',
  'Planning spécialistes',
  'Validation admin des médecins',
  'Suivi des demandes',
  'Zones rurales & urbaines',
  'Données confidentielles',
];


export function FeaturesSection() {
  return (
    <section id="fonctionnalites" className="relative overflow-hidden bg-white py-24 lg:py-32">
      {/* Subtle BG pattern */}
      <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 opacity-[0.03]">
        <svg viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="100" fill="#2563EB" />
        </svg>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          {/* ====== Left – Image composite ====== */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            {/* Main doctor image */}
            <div className="relative z-10 overflow-hidden rounded-3xl">
              <img
                src="/images/medecin4.webp"
                alt="Médecin MedIA Care"
                className="h-auto w-full object-cover"
                style={{ maxHeight: '560px' }}
              />
            </div>

            {/* Video Call Sidebar */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="absolute -left-4 top-8 z-20 w-[110px] overflow-hidden rounded-2xl bg-[#0c1445] shadow-2xl lg:-left-6"
            >
              {/* Small doctor video */}
              <div className="relative h-28 overflow-hidden bg-gradient-to-b from-primary-400 to-primary-600">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-16 w-16 rounded-full bg-white/20" />
                </div>
              </div>
              {/* Label */}
              <div className="-rotate-0 bg-[#0c1445] px-2 py-3 text-center">
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/80">
                  Appel Vidéo
                </p>
                <p className="text-[8px] font-semibold uppercase tracking-wider text-cyan-400">
                  Support
                </p>
              </div>
              {/* Controls */}
              <div className="flex items-center justify-center gap-2 bg-[#0c1445] px-2 pb-3">
                {[Camera, Mic, PhoneIcon, Monitor].map((Icon, i) => (
                  <div
                    key={i}
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${
                      i === 2
                        ? 'bg-red-500'
                        : 'bg-white/10'
                    }`}
                  >
                    <Icon className="h-3 w-3 text-white" />
                  </div>
                ))}
              </div>
            </motion.div>

          </motion.div>

          {/* ====== Right – Content ====== */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#0c1445] sm:text-4xl lg:text-[2.75rem]">
              Une plateforme conçue
              <br />
              pour les hôpitaux
              <br />
              <span className="text-primary-600">et les spécialistes</span>
            </h2>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-gray-600">
              MedIA Care rapproche les centres de santé des spécialistes congolais :
              priorisation clinique, dossier joint, IA de préparation et téléconsultation
              vidéo — sans dépendre d’une appli patient à domicile.
            </p>

            {/* Services grid */}
            <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-3">
              {services.map((service) => (
                <div key={service} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-primary-500" />
                  <span className="text-sm font-medium text-gray-800">
                    {service}
                  </span>
                </div>
              ))}
            </div>

            {/* Bottom actions */}
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <Button
                asChild
                size="lg"
                className="gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-primary-600 px-8 font-semibold shadow-lg shadow-primary-400/25 hover:from-cyan-600 hover:to-primary-700"
              >
                <a href="#contact">
                  <CalendarCheck className="h-4 w-4" />
                  Contacter MedIA Care
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>

              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100">
                  <PhoneIcon className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Contactez-nous</p>
                  <p className="text-sm font-bold text-gray-900">+242 06 500 00 00</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
