import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Quote, Star, ChevronLeft, ChevronRight } from 'lucide-react';

const testimonials = [
  {
    text: "Depuis notre centre à Dolisie, nous obtenons un avis cardiologue en téléconsultation avec le dossier déjà résumé par l'IA. Un vrai gain pour nos patients qui ne peuvent pas se déplacer.",
    author: 'Dr. Grâce Mouanda',
    role: 'Médecin généraliste — centre de santé',
    rating: 5,
    avatar: 'GM',
  },
  {
    text: "La priorisation intégrée à la réservation remplace l'ancien SOS : on fixe la gravité au moment de la demande, et le spécialiste voit immédiatement les cas critiques.",
    author: 'Serge Malonga',
    role: 'Infirmier coordinateur — Pointe-Noire',
    rating: 5,
    avatar: 'SM',
  },
  {
    text: "En tant que spécialiste, le pré-diagnostic IA m'aide à préparer la visio avant même d'ouvrir la salle. Moins de temps perdu, meilleure qualité d'avis.",
    author: 'Dr. Béatrice Okamba',
    role: 'Spécialiste — Brazzaville',
    rating: 5,
    avatar: 'BO',
  },
  {
    text: "Nous joignons examens et antécédents directement dans la demande. Le spécialiste arrive en consultation avec un contexte clair.",
    author: 'Patrick Moukala',
    role: 'Directeur d’établissement — Owando',
    rating: 5,
    avatar: 'PM',
  },
  {
    text: "L'inscription des médecins reste simple depuis la landing, et l'admin valide les dossiers. La plateforme est pensée pour les réalités hospitalières congolaises.",
    author: 'Christelle Ngouabi',
    role: 'Responsable qualité — Brazzaville',
    rating: 5,
    avatar: 'CN',
  },
  {
    text: "Plus besoin d'une appli patient grand public : le parcours se fait à l'hôpital, là où le patient est déjà pris en charge.",
    author: 'Didier Makaya',
    role: 'Médecin chef — Impfondo',
    rating: 5,
    avatar: 'DM',
  },
];

// Duplicate for seamless infinite scroll
const allTestimonials = [...testimonials, ...testimonials];

export function TestimonialsSection() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const animationRef = useRef<number | null>(null);
  const scrollPos = useRef(0);

  // Auto-scroll carousel
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const speed = 0.5; // px per frame
    const halfWidth = el.scrollWidth / 2;

    function animate() {
      if (!isPaused && el) {
        scrollPos.current += speed;
        if (scrollPos.current >= halfWidth) {
          scrollPos.current = 0;
        }
        el.scrollLeft = scrollPos.current;
      }
      animationRef.current = requestAnimationFrame(animate);
    }

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPaused]);

  const scrollBy = (dir: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = 400;
    scrollPos.current += dir * cardWidth;
    el.scrollTo({ left: scrollPos.current, behavior: 'smooth' });
  };

  return (
    <section id="temoignages" className="relative overflow-hidden bg-gray-50 py-24 lg:py-32">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary-50/40 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-16 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5 }}
          >
            <span className="mb-4 inline-block rounded-full bg-primary-100 px-4 py-1.5 text-sm font-semibold text-primary-700">
              Témoignages
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
              Ce que disent{' '}
              <span className="text-primary-600">nos partenaires</span>
            </h2>
          </motion.div>

          {/* Nav arrows */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="flex gap-3"
          >
            <button
              onClick={() => scrollBy(-1)}
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-gray-200 text-gray-500 transition-all hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-gray-200 text-gray-500 transition-all hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        </div>
      </div>

      {/* Scrolling cards - full width overflow */}
      <div
        ref={scrollRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="no-scrollbar flex gap-6 overflow-x-hidden px-4 sm:px-6 lg:px-8"
        style={{ scrollBehavior: 'auto' }}
      >
        {allTestimonials.map(({ text, author, role, rating, avatar }, i) => (
          <motion.div
            key={`${author}-${i}`}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: (i % 6) * 0.05 }}
            className="group w-[380px] shrink-0 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-gray-100 transition-all duration-300 hover:shadow-xl hover:shadow-primary-100/40 hover:ring-primary-200"
          >
            {/* Quote + rating */}
            <div className="mb-5 flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50">
                <Quote className="h-5 w-5 text-primary-400" />
              </div>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star
                    key={j}
                    className={`h-4 w-4 ${
                      j < rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-gray-200 text-gray-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            <p className="text-[15px] leading-relaxed text-gray-600 italic">
              "{text}"
            </p>

            {/* Author */}
            <div className="mt-6 flex items-center gap-3 border-t border-gray-100 pt-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-sm font-bold text-white shadow-md shadow-primary-200/30">
                {avatar}
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-gray-900">{author}</p>
                <p className="text-xs text-gray-500">{role}</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                Vérifié ✓
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Progress dots */}
      <div className="mt-10 flex items-center justify-center gap-2">
        {testimonials.map((_, i) => (
          <div
            key={i}
            className="h-2 w-2 rounded-full bg-gray-300 transition-all"
          />
        ))}
      </div>
    </section>
  );
}
