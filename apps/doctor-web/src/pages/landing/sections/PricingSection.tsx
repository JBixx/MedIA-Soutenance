import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const plans = [
  {
    name: 'Starter',
    price: '29 000 XAF',
    period: '/mois',
    featured: false,
    description: 'Pour démarrer la téléconsultation spécialiste.',
    features: [
      'Jusqu’à 50 téléconsultations/mois',
      'Agenda et demandes hospitalières',
      'Support email',
    ],
  },
  {
    name: 'Pro',
    price: '59 000 XAF',
    period: '/mois',
    featured: true,
    description: 'Le plan recommandé pour les spécialistes actifs.',
    features: [
      'Consultations illimitées',
      'File de demandes priorisées',
      'Résumé IA inclus',
      'Support prioritaire',
      'Statistiques avancées',
    ],
  },
  {
    name: 'Établissement',
    price: 'Sur devis',
    period: '',
    featured: false,
    description: 'Pour centres de santé et hôpitaux multi-praticiens.',
    features: [
      'Espace hôpital dédié',
      'Réservation spécialistes + priorité',
      'Administration centralisée',
      'Accompagnement dédié',
    ],
  },
];

export function PricingSection() {
  return (
    <section id="tarifs" className="bg-slate-50 py-24 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary-600">Tarifs</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Plans d’abonnement MedIA Care
          </h2>
          <p className="mt-4 text-sm text-slate-600">
            Choisissez le plan adapté à votre spécialité ou à votre établissement.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <motion.article
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              className={cn(
                'rounded-2xl border bg-white p-6 shadow-sm',
                plan.featured ? 'border-primary-500 ring-2 ring-primary-100' : 'border-slate-200'
              )}
            >
              <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
              <p className="mt-2 text-sm text-slate-600">{plan.description}</p>
              <div className="mt-5 flex items-end gap-1">
                <span className="text-3xl font-extrabold text-slate-900">{plan.price}</span>
                {plan.period && <span className="pb-1 text-sm text-slate-500">{plan.period}</span>}
              </div>

              <ul className="mt-6 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button variant={plan.featured ? 'default' : 'outline'} className="mt-7 w-full">
                Demander ce plan
              </Button>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
