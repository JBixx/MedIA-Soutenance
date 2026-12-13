import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

type PreloadableComponent = LazyExoticComponent<ComponentType> & { preload: () => Promise<unknown> };

/**
 * Page chargée à la demande (code splitting) qui peut aussi être préchargée
 * en tâche de fond, pour une navigation instantanée.
 */
export function lazyPage<M extends Record<string, unknown>>(
  loader: () => Promise<M>,
  exportName: keyof M & string
): PreloadableComponent {
  let pending: Promise<M> | null = null;
  const load = () => {
    pending ??= loader().catch((err) => {
      pending = null; // autorise une nouvelle tentative (réseau coupé)
      throw err;
    });
    return pending;
  };
  const Component = lazy(() => load().then((m) => ({ default: m[exportName] as ComponentType }))) as PreloadableComponent;
  Component.preload = load;
  return Component;
}

/** Précharge les pages pendant les temps morts du navigateur, une à une. */
export function preloadWhenIdle(pages: Array<{ preload: () => Promise<unknown> }>) {
  if (typeof window === 'undefined') return () => undefined;
  let cancelled = false;
  const idle =
    (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback ??
    ((cb: () => void) => window.setTimeout(cb, 200));
  const next = (index: number) => {
    if (cancelled || index >= pages.length) return;
    idle(() => {
      void pages[index]
        .preload()
        .catch(() => undefined)
        .finally(() => next(index + 1));
    });
  };
  const start = window.setTimeout(() => next(0), 800);
  return () => {
    cancelled = true;
    window.clearTimeout(start);
  };
}
