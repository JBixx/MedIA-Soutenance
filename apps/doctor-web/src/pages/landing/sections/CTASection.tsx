import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Send,
  User,
  Mail,
  Phone,
  MessageSquare,
  Briefcase,
  Clock,
  MapPin,
  PhoneCall,
  Zap,
  Shield,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { submitContactRequest } from '@/services/api/contact';

const bulletPoints = [
  { icon: Zap, text: 'Réservation spécialiste avec priorité médicale' },
  { icon: Shield, text: 'Résumé IA + pré-diagnostic pour le spécialiste' },
  { icon: Lock, text: 'Données hospitalières sécurisées et confidentielles' },
];

export function CTASection() {
  const { success, error } = useToast();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const resetForm = () =>
    setForm({ firstName: '', lastName: '', email: '', phone: '', subject: '', message: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.firstName || !form.message || !form.subject) {
      error('Veuillez compléter les champs obligatoires.');
      return;
    }

    try {
      setIsSubmitting(true);
      await submitContactRequest({
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim() || undefined,
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject,
        message: form.message.trim(),
      });
      success('Message envoyé avec succès. Notre équipe vous répond rapidement.');
      resetForm();
    } catch {
      error("Impossible d'envoyer le message pour le moment. Réessayez dans quelques minutes.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 pl-11 text-sm text-white placeholder:text-white/50 focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-white/20 backdrop-blur-sm transition-all';

  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-gradient-to-br from-[#0c1445] via-[#1a3a8a] to-[#0e1a50] py-24 lg:py-32"
    >
      {/* Gradient orbs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full bg-blue-500/15 blur-[140px]" />
        <div className="absolute -bottom-32 -left-32 h-[400px] w-[400px] rounded-full bg-cyan-400/10 blur-[120px]" />
        <div className="absolute left-1/2 top-1/3 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-[100px]" />
      </div>

      {/* Dot pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Independent conversion CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.5 }}
          className="mb-12 rounded-3xl border border-white/10 bg-white/[0.06] p-8 text-center backdrop-blur-md lg:p-10"
        >
          <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
            Prêt à connecter votre
            <span className="block bg-gradient-to-r from-cyan-300 to-blue-300 bg-clip-text text-transparent">
              établissement ?
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-white/65">
            Spécialistes : inscrivez-vous. Centres de santé : contactez-nous pour
            activer l’espace hôpital et démarrer les demandes priorisées.
          </p>
          <Button
            type="button"
            onClick={() => document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="mt-7 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-8 py-3.5 font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:from-cyan-500 hover:to-blue-600"
          >
            Nous contacter maintenant
          </Button>
        </motion.div>

        {/* Contact header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.5 }}
          className="mb-16 text-center"
        >
          <span className="mb-4 inline-block rounded-full bg-white/10 px-5 py-1.5 text-sm font-semibold text-white/80 ring-1 ring-white/15 backdrop-blur-sm">
            Contactez-nous
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl">
            Contact & accompagnement
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/60">
            Une question sur la plateforme, un besoin de support ou une demande de partenariat ?
            Notre équipe vous répond rapidement.
          </p>
        </motion.div>

        <div className="grid items-start gap-14 lg:grid-cols-2 lg:gap-20">
          {/* ── Left column: info ── */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5 }}
          >
            <ul className="space-y-5">
              {bulletPoints.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-white/15 to-white/5 ring-1 ring-white/10">
                    <Icon className="h-5 w-5 text-cyan-300" />
                  </div>
                  <span className="text-base font-medium text-white/90">{text}</span>
                </li>
              ))}
            </ul>

            {/* Contact details */}
            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              {[
                { icon: PhoneCall, title: 'Téléphone', info: '+242 06 500 00 00' },
                { icon: Mail, title: 'Email', info: 'contact@media-care.cg' },
                { icon: MapPin, title: 'Adresse', info: 'Centre-ville, Brazzaville, Congo' },
                { icon: Clock, title: 'Disponibilité', info: '24h/24 — 7j/7' },
              ].map(({ icon: Icon, title, info }) => (
                <div
                  key={title}
                  className="rounded-xl bg-white/[0.06] p-5 ring-1 ring-white/10 transition-colors hover:bg-white/[0.1]"
                >
                  <Icon className="mb-2.5 h-5 w-5 text-cyan-400/80" />
                  <p className="text-xs font-medium text-white/40">{title}</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{info}</p>
                </div>
              ))}
            </div>

            {/* Trust numbers */}
            <div className="mt-12 flex gap-12 border-t border-white/10 pt-8">
              {[
                { n: '80+', label: 'Établissements' },
                { n: '120+', label: 'Spécialistes' },
                { n: '4.8/5', label: 'Note' },
              ].map(({ n, label }) => (
                <div key={label}>
                  <p className="font-display text-2xl font-extrabold text-white">{n}</p>
                  <p className="text-xs text-white/40">{label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* ── Right column: form ── */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div id="contact-form" className="rounded-3xl bg-white/[0.07] p-8 ring-1 ring-white/15 backdrop-blur-md lg:p-10">
                  <h3 className="text-xl font-bold text-white">
                    Envoyez-nous un message
                  </h3>
                  <p className="mt-1.5 text-sm text-white/40">
                    * champs obligatoires
                  </p>

                  <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                        <input
                          type="text"
                          value={form.firstName}
                          onChange={(e) => updateField('firstName', e.target.value)}
                          placeholder="Prénom *"
                          required
                          className={inputCls}
                        />
                      </div>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                        <input
                          type="text"
                          value={form.lastName}
                          onChange={(e) => updateField('lastName', e.target.value)}
                          placeholder="Nom"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="Email *"
                        required
                        className={inputCls}
                      />
                    </div>

                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        placeholder="Téléphone"
                        className={inputCls}
                      />
                    </div>

                    <div className="relative">
                      <Briefcase className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                      <select
                        value={form.subject}
                        onChange={(e) => updateField('subject', e.target.value)}
                        required
                        className={`${inputCls} appearance-none`}
                      >
                        <option value="" className="text-gray-900">Sujet *</option>
                        <option value="consultation" className="text-gray-900">Demande de consultation</option>
                        <option value="partenariat" className="text-gray-900">Partenariat médecin</option>
                        <option value="technique" className="text-gray-900">Support technique</option>
                        <option value="facturation" className="text-gray-900">Facturation</option>
                        <option value="autre" className="text-gray-900">Autre</option>
                      </select>
                    </div>

                    <div className="relative">
                      <MessageSquare className="absolute left-3.5 top-3.5 h-4 w-4 text-white/35" />
                      <textarea
                        value={form.message}
                        onChange={(e) => updateField('message', e.target.value)}
                        placeholder="Votre message *"
                        required
                        rows={4}
                        className={inputCls}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="mt-2 w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:from-cyan-500 hover:to-blue-600 hover:shadow-xl"
                    >
                      <Send className="h-4 w-4" />
                      {isSubmitting ? 'Envoi en cours...' : 'Envoyer le message'}
                    </Button>

                    <p className="text-center text-[11px] text-white/30">
                      En soumettant, vous acceptez notre politique de confidentialité.
                    </p>
                  </form>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
