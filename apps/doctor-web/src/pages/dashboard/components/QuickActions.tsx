import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, CalendarPlus, ClipboardList, MessageCircle, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ROUTES } from '@/constants/routes';

type Tone = 'primary' | 'green' | 'pink' | 'violet';

const actions: Array<{ label: string; hint: string; icon: LucideIcon; href: string; tone: Tone }> = [
  { label: 'Planning', hint: 'Créneaux & visios', icon: CalendarPlus, href: ROUTES.SCHEDULE, tone: 'primary' },
  { label: 'Demandes', hint: 'Établissements', icon: ClipboardList, href: ROUTES.REQUESTS, tone: 'pink' },
  { label: 'Messages', hint: 'Échanges sécurisés', icon: MessageCircle, href: ROUTES.MESSAGES, tone: 'violet' },
  { label: 'Paiements', hint: 'Revenus & factures', icon: Wallet, href: ROUTES.PAYMENTS, tone: 'green' },
];

export function QuickActions() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="preclinic-card h-full p-5"
    >
      <h3 className="text-[18px] font-semibold text-[var(--text-primary)] md:text-[20px]">Actions Rapides</h3>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.href}
              className="group relative flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 transition-all hover:-translate-y-0.5 hover:border-transparent hover:shadow-[var(--shadow-hover)]"
              style={
                action.tone === 'primary'
                  ? { ['--tile-bg' as string]: 'var(--primary-light)', ['--tile-fg' as string]: 'var(--primary)' }
                  : { ['--tile-bg' as string]: `var(--tone-${action.tone}-bg)`, ['--tile-fg' as string]: `var(--tone-${action.tone}-fg)` }
              }
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--tile-bg)] text-[var(--tile-fg)]">
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-[var(--text-primary)]">{action.label}</span>
                <span className="block text-xs text-[var(--text-secondary)]">{action.hint}</span>
              </span>
              <ArrowUpRight className="absolute right-3 top-3 h-4 w-4 text-[var(--text-muted)] transition-colors group-hover:text-[var(--tile-fg)]" />
            </Link>
          );
        })}
      </div>
    </motion.section>
  );
}
