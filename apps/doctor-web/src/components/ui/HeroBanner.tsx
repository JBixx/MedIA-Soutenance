interface HeroBannerProps {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  imageSrc?: string;
  imageAlt?: string;
}

export function HeroBanner({
  title,
  subtitle,
  actionLabel,
  onAction,
  imageSrc,
  imageAlt = 'Hero',
}: HeroBannerProps) {
  return (
    <section className="preclinic-card relative overflow-hidden border-0 px-6 py-7 md:px-8">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,#2B8C7E_0%,#1E9E8E_100%)]" />
      <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:16px_16px]" />

      <div className="relative z-10 max-w-[65%] text-white">
        <h2 className="text-2xl font-semibold md:text-[30px]">{title}</h2>
        <p className="mt-2 text-sm text-white/85 md:text-base">{subtitle}</p>
        {actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="mt-5 rounded-[var(--radius-btn)] border-2 border-white px-4 py-2 text-sm font-semibold text-white transition hover:bg-white hover:text-[var(--primary)]"
          >
            {actionLabel}
          </button>
        )}
      </div>

      {imageSrc ? (
        <img
          src={imageSrc}
          alt={imageAlt}
          className="absolute bottom-0 right-4 hidden h-[150px] w-[150px] object-contain md:block"
        />
      ) : (
        <div className="absolute bottom-0 right-6 hidden h-36 w-36 rounded-full border border-white/30 bg-white/15 md:block" />
      )}
    </section>
  );
}
