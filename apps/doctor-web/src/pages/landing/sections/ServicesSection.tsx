import { motion } from 'framer-motion';
import {
  Stethoscope,
  Heart,
  ScanSearch,
  PhoneCall,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const services = [
  {
    icon: Stethoscope,
    title: 'Réservation hôpital → spécialiste',
    description:
      "Le personnel du centre de santé réserve directement une téléconsultation avec le spécialiste adapté au cas clinique.",
    highlights: ['Créneaux en ligne', 'Suivi du statut', 'Visio sécurisée'],
    gradient: 'from-blue-500 to-cyan-500',
  },
  {
    icon: Heart,
    title: 'Priorisation médicale',
    description:
      "Le degré d'urgence est fixé par le médecin ou l'infirmier au moment de la demande — intégré au workflow, pas un module séparé.",
    highlights: ['Faible à critique', 'File priorisée', 'Visibilité spécialiste'],
    gradient: 'from-rose-500 to-pink-500',
  },
  {
    icon: ScanSearch,
    title: 'Résumé & pré-diagnostic IA',
    description:
      "L'IA analyse le dossier transmis (antécédents, symptômes, examens) et prépare le spécialiste avant la consultation.",
    highlights: ['Résumé structuré', 'Pré-orientation', 'Gain de temps'],
    gradient: 'from-violet-500 to-purple-500',
  },
  {
    icon: PhoneCall,
    title: 'Dossier & examens joints',
    description:
      "Joignez le carnet médical et les examens réalisés ou recommandés pour un avis spécialisé éclairé à distance.",
    highlights: ['Carnet numérique', 'Notes d’examens', 'Traçabilité'],
    gradient: 'from-amber-500 to-orange-500',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export function ServicesSection() {
  return (
    <section
      id="services"
      className="relative overflow-hidden bg-gray-50 py-24 lg:py-32"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full bg-primary-100/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-[400px] w-[400px] rounded-full bg-blue-100/20 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="mx-auto mb-20 max-w-2xl text-center"
        >
          <span className="mb-4 inline-block rounded-full bg-primary-100 px-4 py-1.5 text-sm font-semibold text-primary-700">
            Nos Services
          </span>
          <h2 className="font-display text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
            Des outils adaptés aux{' '}
            <span className="text-primary-600">établissements</span>
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-gray-600">
            Une plateforme B2B pour rapprocher les centres de santé des spécialistes,
            partout au Congo-Brazzaville.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="grid gap-8 sm:grid-cols-2"
        >
          {services.map(({ icon: Icon, title, description, highlights, gradient }) => (
            <motion.div
              key={title}
              variants={cardVariants}
              whileHover={{ y: -6, transition: { duration: 0.25 } }}
              className="group relative overflow-hidden rounded-3xl bg-white p-8 shadow-sm ring-1 ring-gray-100 transition-all duration-300 hover:shadow-xl hover:shadow-gray-200/50 lg:p-10"
            >
              {/* Gradient corner */}
              <div
                className={`absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br ${gradient} opacity-10 transition-all group-hover:opacity-20`}
              />

              <div
                className={`mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg`}
              >
                <Icon className="h-7 w-7" />
              </div>

              <h3 className="font-display text-xl font-bold text-gray-900">
                {title}
              </h3>
              <p className="mt-3 leading-relaxed text-gray-600">{description}</p>

              <ul className="mt-6 space-y-2.5">
                {highlights.map((h) => (
                  <li
                    key={h}
                    className="flex items-center gap-2.5 text-sm text-gray-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    {h}
                  </li>
                ))}
              </ul>

              <a
                href="#contact"
                className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary-600 transition-colors hover:text-primary-700"
              >
                En savoir plus
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
