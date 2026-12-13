import { motion } from 'framer-motion';
import { UserPlus, Search, Video, ArrowRight } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    number: '01',
    title: 'Le patient arrive à l’hôpital',
    description:
      'Le médecin généraliste ou l’infirmier ouvre / complète le dossier et estime qu’un avis spécialiste est nécessaire.',
  },
  {
    icon: Search,
    number: '02',
    title: 'Réservation priorisée',
    description:
      'L’établissement réserve un spécialiste, fixe le degré d’urgence et joint examens + carnet médical.',
  },
  {
    icon: Video,
    number: '03',
    title: 'Avis spécialiste en visio',
    description:
      'Le spécialiste consulte le résumé IA, confirme le créneau et réalise la téléconsultation sécurisée.',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2, delayChildren: 0.15 },
  },
};

const stepVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export function HowItWorksSection() {
  return (
    <section id="apropos" className="relative bg-white py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-20 max-w-2xl text-center"
        >
          <span className="mb-4 inline-block rounded-full bg-primary-100 px-4 py-1.5 text-sm font-semibold text-primary-700">
            Comment ça marche
          </span>
          <h2 className="font-display text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
            Trois étapes{' '}
            <span className="text-primary-600">simples</span>
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-gray-600">
            Du centre de santé au spécialiste : un parcours clair pour un avis
            médical à distance, sans application patient grand public.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="relative"
        >
          {/* Connector line (desktop) */}
          <div className="absolute left-0 right-0 top-[72px] hidden h-0.5 bg-gradient-to-r from-transparent via-primary-200 to-transparent lg:block" />

          <div className="grid gap-12 lg:grid-cols-3 lg:gap-8">
            {steps.map(({ icon: Icon, number, title, description }, index) => (
              <motion.div
                key={number}
                variants={stepVariants}
                className="relative flex flex-col items-center text-center"
              >
                {/* Number circle */}
                <div className="relative z-10 mb-8">
                  <div className="flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-br from-primary-50 to-primary-100 ring-8 ring-white">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 shadow-xl shadow-primary-500/25">
                      <span className="font-display text-3xl font-bold text-white">
                        {number}
                      </span>
                    </div>
                  </div>
                  {/* Icon badge */}
                  <div className="absolute -bottom-2 -right-2 flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-lg ring-1 ring-gray-100">
                    <Icon className="h-6 w-6 text-primary-600" />
                  </div>
                </div>

                <h3 className="font-display text-xl font-bold text-gray-900">
                  {title}
                </h3>
                <p className="mt-3 max-w-xs leading-relaxed text-gray-600">
                  {description}
                </p>

                {index < steps.length - 1 && (
                  <ArrowRight className="mt-6 h-6 w-6 text-primary-300 lg:hidden" />
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
