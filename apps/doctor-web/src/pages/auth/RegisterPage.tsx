import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { LandingNavbar, Footer } from '@/components/layout';
import {
  ArrowRight,
  Award,
  ChevronDown,
  ClipboardCheck,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';

const faqItems = [
  {
    q: 'Combien de temps dure la validation de mon compte ?',
    a: 'Un administrateur examine votre dossier sous 24 à 48h ouvrées. Vous recevez un email dès que votre compte est validé ou si un document doit être complété.',
  },
  {
    q: 'Quels documents dois-je fournir ?',
    a: 'Un CV à jour et une copie de votre diplôme sont obligatoires. Les fichiers acceptés sont PDF, JPG ou PNG, dans la limite de 5 Mo chacun.',
  },
  {
    q: 'Puis-je consulter avant la validation ?',
    a: 'Non. L’accès au dashboard, aux demandes hôpital et à la téléconsultation n’est ouvert qu’après validation administrative de votre profil.',
  },
  {
    q: 'Comment sont protégées mes données ?',
    a: 'Vos informations et documents sont chiffrés, accessibles uniquement à l’équipe de validation, et traités conformément aux règles de confidentialité médicale de MedIA Care.',
  },
];

const processSteps = [
  {
    icon: UserPlus,
    title: 'Inscription',
    desc: 'Remplissez le formulaire avec vos informations personnelles et professionnelles.',
  },
  {
    icon: ClipboardCheck,
    title: 'Vérification',
    desc: 'Votre numéro d\'ordre et vos qualifications sont vérifiés par notre équipe.',
  },
  {
    icon: ShieldCheck,
    title: 'Validation',
    desc: 'Un administrateur valide votre compte sous 24 à 48h ouvrées.',
  },
  {
    icon: Award,
    title: 'Accès complet',
    desc: 'Vous recevez vos accès et pouvez commencer vos téléconsultations.',
  },
];

export function RegisterPage() {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLElement>(null);
  const [openFaq, setOpenFaq] = useState(0);

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroY = useTransform(heroProgress, [0, 1], ['0%', '28%']);
  const heroScale = useTransform(heroProgress, [0, 1], [1, 1.14]);

  const { scrollYProgress: ctaProgress } = useScroll({
    target: ctaRef,
    offset: ['start end', 'end start'],
  });
  const ctaY = useTransform(ctaProgress, [0, 1], ['-12%', '18%']);
  const ctaScale = useTransform(ctaProgress, [0, 1], [1.08, 1]);

  const goToApply = () => navigate(ROUTES.REGISTER_APPLY);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#faf9f7]">
      <LandingNavbar />

      <section ref={heroRef} className="relative overflow-hidden pt-[72px]">
        <div className="absolute inset-0">
          <motion.img
            src="/images/deco_background3.webp"
            alt=""
            style={{ y: heroY, scale: heroScale }}
            className="absolute inset-0 h-[125%] w-full object-cover will-change-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#0c3c7c]/90 via-[#1a5bb5]/85 to-[#0c3c7c]/90" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-1.5 text-sm font-semibold text-white/90 ring-1 ring-white/20 backdrop-blur-sm">
              <Sparkles className="h-4 w-4" />
              Inscriptions ouvertes
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-5 font-display text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl"
          >
            Rejoignez MedIA Care
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg"
          >
            Intégrez le réseau des médecins vérifiés. Le dossier se complète en
            {' '}<strong className="text-white">4 étapes</strong>, environ
            {' '}<strong className="text-white">15 minutes</strong>.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mx-auto mt-8 flex max-w-md items-center justify-center gap-6 text-sm text-white/60 sm:gap-8"
          >
            <span className="flex items-center gap-1.5">
              <span className="font-bold text-white">4</span> étapes
            </span>
            <span className="h-4 w-px bg-white/20" />
            <span className="flex items-center gap-1.5">
              <span className="font-bold text-white">100%</span> gratuit
            </span>
            <span className="h-4 w-px bg-white/20" />
            <span className="flex items-center gap-1.5">
              <span className="font-bold text-white">48h</span> de validation
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.28 }}
            className="mt-10"
          >
            <Button
              type="button"
              onClick={goToApply}
              className="h-12 gap-2 rounded-xl bg-white px-8 text-sm font-semibold text-[#0c3c7c] shadow-lg shadow-black/15 hover:bg-white/95"
            >
              Créer mon compte médecin
              <ArrowRight className="h-4 w-4" />
            </Button>
          </motion.div>
        </div>
      </section>

      <section className="border-b border-gray-100 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[90rem] min-[1920px]:max-w-[110rem]">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6 }}
              className="relative hidden lg:block"
            >
              <div className="relative">
                <div className="absolute -left-8 -top-8 h-[420px] w-[420px] rounded-full border-2 border-dashed border-orange-200/60" />
                <div className="absolute -left-4 -top-4 h-[420px] w-[420px] rounded-full bg-orange-50/50" />
                <img
                  src="/images/medecin14.png"
                  alt="Médecin professionnel"
                  className="relative z-10 mx-auto max-h-[480px] w-auto object-contain drop-shadow-lg"
                />
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="absolute bottom-16 left-0 z-20 flex items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-lg shadow-gray-200/60"
                >
                  <span className="text-2xl font-extrabold text-[#0c3c7c]">20+</span>
                  <div>
                    <p className="text-xs font-bold text-gray-900">Années</p>
                    <p className="text-[10px] text-gray-500">d'Expérience</p>
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5, duration: 0.5 }}
                  className="absolute -right-4 bottom-4 z-20 flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5 shadow-lg shadow-gray-200/60"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0c3c7c]/10">
                    <Award className="h-5 w-5 text-[#0c3c7c]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">MedIA Care 2026</p>
                    <p className="text-[10px] text-gray-500">Plateforme certifiée</p>
                    <p className="text-[10px] font-semibold text-[#e8601c]">Médecins vérifiés</p>
                  </div>
                </motion.div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <span className="mb-3 inline-block rounded-full bg-[#e8601c]/10 px-4 py-1 text-xs font-bold text-[#e8601c]">
                Processus d'inscription
              </span>
              <h2 className="font-display text-3xl font-extrabold leading-tight text-[#0c1e3a] lg:text-4xl">
                Comment devenir médecin
                <br />
                <span className="text-[#0c3c7c]">sur MedIA Care ?</span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-500">
                Le processus d'inscription est simple et sécurisé. Chaque médecin congolais
                est vérifié par notre équipe avant d'accéder à la plateforme.
              </p>
              <div className="mt-8 space-y-5">
                {processSteps.map(({ icon: Icon, title, desc }, i) => (
                  <div key={title} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0c3c7c] text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      {i < 3 && <div className="my-1 h-5 w-px bg-gray-200" />}
                    </div>
                    <div className="pb-1 pt-1">
                      <p className="text-sm font-bold text-gray-900">{title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section ref={ctaRef} className="relative min-h-[44vh] overflow-hidden sm:min-h-[46vh] lg:min-h-[48vh]">
        <div className="absolute inset-0">
          <motion.img
            src="/images/parallax.png"
            alt=""
            style={{ y: ctaY, scale: ctaScale }}
            className="absolute inset-0 h-[140%] w-full object-cover object-center will-change-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#061428]/70 via-[#0c3c7c]/62 to-[#04101f]/74" />
        </div>

        <div className="relative mx-auto flex min-h-[44vh] max-w-2xl flex-col items-center justify-center px-4 py-12 text-center sm:min-h-[46vh] sm:px-6 sm:py-14 lg:min-h-[48vh]">
          <motion.span
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white/80 ring-1 ring-white/20 backdrop-blur-sm"
          >
            Dossier d'inscription
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.05 }}
            className="font-display text-3xl font-extrabold text-white sm:text-4xl lg:text-[2.75rem]"
          >
            Créer votre compte médecin
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg"
          >
            Complétez chaque étape pour finaliser votre inscription. Informations personnelles,
            profil professionnel, sécurité du compte, puis documents de vérification.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.22 }}
            className="mt-10 flex justify-center"
          >
            <Button
              type="button"
              onClick={goToApply}
              className="h-14 gap-2 rounded-xl bg-white px-10 text-sm font-semibold text-[#0c3c7c] shadow-xl shadow-black/20 hover:bg-white/95"
            >
              Commencer l'inscription
              <ArrowRight className="h-4 w-4" />
            </Button>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#faf9f7] py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 2xl:max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-8 text-center"
          >
            <span className="mb-3 inline-block rounded-full bg-[#0c3c7c]/10 px-4 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#0c3c7c]">
              FAQ
            </span>
            <h2 className="font-display text-3xl font-extrabold text-[#0c1e3a] lg:text-4xl">
              Questions fréquentes
            </h2>
            <p className="mt-3 text-sm text-gray-500">
              Tout ce qu’il faut savoir avant de créer votre compte médecin.
            </p>
          </motion.div>
          <div className="space-y-3">
            {faqItems.map((item, index) => {
              const open = openFaq === index;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_8px_24px_rgba(12,30,58,0.04)]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#0c1e3a] sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#0c3c7c] transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="border-t border-gray-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-gray-500">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
