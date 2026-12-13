import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CelebrationDetail {
  label: string;
  value: ReactNode;
}

interface CelebrationProps {
  title: string;
  subtitle?: string;
  details?: CelebrationDetail[];
  /** Boutons d'action (liens / boutons) affichés sous le récapitulatif. */
  actions?: ReactNode;
  /** `overlay` : par-dessus la page ; `page` : écran plein (ex. fin d'inscription). */
  variant?: 'overlay' | 'page';
  footnote?: ReactNode;
}

const PALETTES = {
  doctor: ['#2563EB', '#60A5FA', '#0C3C7C', '#FBBF24', '#FFFFFF', '#A78BFA'],
  hospital: ['#2B8C7E', '#5FD3C2', '#0B2C27', '#FBBF24', '#FFFFFF', '#F472B6'],
};

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Lance la fête : explosion centrale puis salves latérales pendant ~2,5 s. */
export function launchConfetti(surface: 'doctor' | 'hospital' = 'doctor') {
  if (prefersReducedMotion()) return () => undefined;
  const colors = PALETTES[surface];
  const fire = (ratio: number, options: confetti.Options) =>
    confetti({ origin: { y: 0.65 }, colors, zIndex: 120, ...options, particleCount: Math.floor(220 * ratio) });

  fire(0.25, { spread: 26, startVelocity: 55 });
  fire(0.2, { spread: 60 });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.9 });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.25 });
  fire(0.1, { spread: 120, startVelocity: 45 });

  const end = Date.now() + 2500;
  let frame = 0;
  const sideCannons = () => {
    confetti({ particleCount: 3, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors, zIndex: 120 });
    confetti({ particleCount: 3, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors, zIndex: 120 });
    if (Date.now() < end) frame = window.requestAnimationFrame(sideCannons);
  };
  frame = window.requestAnimationFrame(sideCannons);
  return () => window.cancelAnimationFrame(frame);
}

function currentSurface(): 'doctor' | 'hospital' {
  return document.documentElement.dataset.surface === 'hospital' ? 'hospital' : 'doctor';
}

/** Coche qui se dessine, entourée d'un halo pulsé et d'éclats. */
function AnimatedCheck() {
  return (
    <div className="relative mx-auto h-28 w-28">
      <motion.span
        className="absolute inset-0 rounded-full bg-[var(--primary)]"
        initial={{ scale: 0.6, opacity: 0.5 }}
        animate={{ scale: [0.6, 1.5, 1.9], opacity: [0.45, 0.18, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
      />
      <motion.svg
        viewBox="0 0 112 112"
        className="relative h-28 w-28 drop-shadow-[0_14px_30px_rgb(var(--primary-rgb)/0.45)]"
        initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 14 }}
      >
        <defs>
          <linearGradient id="celebration-check" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--primary-deep)" />
          </linearGradient>
        </defs>
        <circle cx="56" cy="56" r="52" fill="url(#celebration-check)" />
        <motion.circle
          cx="56"
          cy="56"
          r="52"
          fill="none"
          stroke="white"
          strokeOpacity={0.35}
          strokeWidth="3"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, ease: 'easeInOut', delay: 0.15 }}
        />
        <motion.path
          d="M34 58 L49 73 L79 41"
          fill="none"
          stroke="white"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut', delay: 0.45 }}
        />
      </motion.svg>
      {[0, 60, 120, 180, 240, 300].map((angle, index) => (
        <motion.span
          key={angle}
          className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full bg-[#FBBF24]"
          initial={{ x: -4, y: -4, opacity: 0, scale: 0 }}
          animate={{
            x: Math.cos((angle * Math.PI) / 180) * 78 - 4,
            y: Math.sin((angle * Math.PI) / 180) * 78 - 4,
            opacity: [0, 1, 0],
            scale: [0, 1.3, 0.4],
          }}
          transition={{ duration: 1.1, delay: 0.6 + index * 0.04, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

export function Celebration({ title, subtitle, details, actions, variant = 'overlay', footnote }: CelebrationProps) {
  const launched = useRef(false);

  useEffect(() => {
    if (launched.current) return undefined;
    launched.current = true;
    const stop = launchConfetti(currentSurface());
    return () => {
      stop();
      confetti.reset();
    };
  }, []);

  const card = (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 40, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
      className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--bg-card)] p-7 text-center shadow-[0_40px_90px_-30px_rgba(15,23,42,0.55)] sm:p-9"
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[130%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(var(--primary-rgb)/0.22),transparent)]" />
      <AnimatedCheck />
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--primary)]"
      >
        <Sparkles className="h-3.5 w-3.5" /> Félicitations
      </motion.p>
      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl"
      >
        {title}
      </motion.h2>
      {subtitle && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]"
        >
          {subtitle}
        </motion.p>
      )}

      {details && details.length > 0 && (
        <motion.dl
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.07, delayChildren: 1 } } }}
          className="mt-6 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 text-left"
        >
          {details.map((detail) => (
            <motion.div
              key={detail.label}
              variants={{ hidden: { opacity: 0, x: -10 }, visible: { opacity: 1, x: 0 } }}
              className="flex items-start justify-between gap-4 px-4 py-2.5"
            >
              <dt className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">{detail.label}</dt>
              <dd className="text-right text-sm font-semibold text-[var(--text-primary)]">{detail.value}</dd>
            </motion.div>
          ))}
        </motion.dl>
      )}

      {actions && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center"
        >
          {actions}
        </motion.div>
      )}
      {footnote && <p className="mt-5 text-xs text-[var(--text-muted)]">{footnote}</p>}
    </motion.div>
  );

  if (variant === 'page') {
    return (
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[var(--bg-main)] px-4 py-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgb(var(--primary-rgb)/0.18),transparent)]" />
        {card}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn('fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-[#0B1220]/55 px-4 py-8 backdrop-blur-sm')}
    >
      {card}
    </motion.div>
  );
}
