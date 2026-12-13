import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface HeroBannerProps {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  imageSrc?: string;
  imageAlt?: string;
  flushTop?: boolean;
}

export function HeroBanner({
  title,
  subtitle,
  actionLabel,
  onAction,
  actionHref,
  imageSrc = '/images/main2.png',
  imageAlt = 'Médecin',
  flushTop = false,
}: HeroBannerProps) {
  const actionClass =
    'mt-5 inline-flex rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[var(--primary)] shadow-sm transition hover:bg-white/90';
  const resolvedSrc = imageSrc || '/images/main2.png';
  const blendCutout = /main2?\.png/.test(resolvedSrc);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn('relative z-10', flushTop ? 'pt-6 md:pt-8' : 'pt-10 sm:pt-12 md:pt-14')}
    >
      <section className="relative isolate overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,var(--primary)_0%,var(--primary-dark)_100%)] px-5 py-6 sm:px-7 md:min-h-[176px] md:overflow-visible md:px-8 md:py-8">
        <div className="pointer-events-none absolute inset-0 rounded-[24px] opacity-[0.14] [background-image:linear-gradient(rgba(255,255,255,0.55)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.55)_1px,transparent_1px)] [background-size:26px_26px]" />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-16 h-48 w-48 rounded-full bg-white/15 blur-2xl"
          animate={{ x: [0, 30, 0], y: [0, 16, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-30%] left-[40%] h-56 w-56 rounded-full bg-white/10 blur-3xl"
          animate={{ x: [0, -24, 0], y: [0, -12, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div className="relative z-10 max-w-full text-white md:max-w-[56%] lg:max-w-[52%] xl:max-w-[50%]">
          <h2 className="text-[22px] font-semibold leading-tight sm:text-[26px] md:text-[30px]">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/85">{subtitle}</p>
          {actionLabel && actionHref && (
            <Link to={actionHref} className={actionClass}>
              {actionLabel}
            </Link>
          )}
          {actionLabel && !actionHref && (
            <button type="button" onClick={onAction} className={actionClass}>
              {actionLabel}
            </button>
          )}
        </div>

        {resolvedSrc && (
          <>
            <motion.img
              src={resolvedSrc}
              alt={imageAlt}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              className={cn(
                'pointer-events-none relative z-20 mx-auto mt-4 h-36 w-auto object-contain object-bottom sm:h-40 md:hidden',
                blendCutout && 'mix-blend-lighten'
              )}
            />
            <motion.img
              src={resolvedSrc}
              alt=""
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'pointer-events-none absolute bottom-0 right-0 z-20 hidden h-[228px] w-auto max-w-[46%] object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.22)] md:block lg:right-3 lg:h-[252px] xl:right-8 xl:h-[268px]',
                blendCutout && 'mix-blend-lighten'
              )}
            />
          </>
        )}
      </section>
    </motion.div>
  );
}
