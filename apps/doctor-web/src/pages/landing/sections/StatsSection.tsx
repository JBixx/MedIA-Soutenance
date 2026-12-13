import { useRef, useEffect, useState } from 'react';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import { Users, Award, Clock, HeartHandshake } from 'lucide-react';

const stats = [
  { value: 80, suffix: '+', label: 'Établissements partenaires', icon: Users },
  { value: 120, suffix: '+', label: 'Médecins spécialistes', icon: Award },
  { value: 97, suffix: '%', label: 'Satisfaction établissements', icon: HeartHandshake },
  { value: 24, suffix: '/7', label: 'Accès plateforme', icon: Clock },
];

function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const steps = 80;
    const inc = value / steps;
    const stepDuration = 2000 / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += inc;
      if (current >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(Math.floor(current));
    }, stepDuration);
    return () => clearInterval(timer);
  }, [isInView, value]);

  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={isInView ? { opacity: 1, scale: 1 } : {}}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      {display.toLocaleString()}{suffix}
    </motion.span>
  );
}

export function StatsSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '25%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-4%']);

  return (
    <section
      id="chiffres"
      ref={sectionRef}
      className="relative overflow-hidden py-14 lg:py-18"
    >
      {/* Parallax background image */}
      <motion.div
        style={{ y: bgY }}
        className="absolute -bottom-32 -top-32 left-0 right-0"
      >
        <img
          src="/images/deco_background2.webp"
          alt=""
          className="h-full w-full object-cover"
        />
        {/* Dark overlay — neutral, no blue tint */}
        <div className="absolute inset-0 bg-black/75" />
      </motion.div>

      {/* Content */}
      <motion.div
        style={{ y: contentY }}
        className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center"
        >
          <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Des chiffres qui parlent
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-white/50">
            La confiance des établissements et spécialistes au quotidien
          </p>
        </motion.div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          {stats.map(({ value, suffix, label, icon: Icon }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="rounded-xl bg-white/[0.07] px-4 py-5 text-center backdrop-blur-sm ring-1 ring-white/10 transition-all hover:bg-white/[0.12]"
            >
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
                <Icon className="h-5 w-5 text-white/80" />
              </div>
              <p className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                <AnimatedCounter value={value} suffix={suffix} />
              </p>
              <p className="mt-1 text-xs font-medium text-white/55">{label}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
