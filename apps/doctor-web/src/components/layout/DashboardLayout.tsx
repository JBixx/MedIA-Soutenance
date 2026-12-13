import { Suspense, useEffect, useState, type CSSProperties } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { FileSignature } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';
import { fetchMyContract } from '@/services/api/contracts';
import { motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { useThemeStore } from '@/store/themeStore';
import { cn } from '@/lib/utils';
import { AIAssistantChat } from '@/components/common/AIAssistantChat';
import { useNotificationPolling } from '@/hooks/useNotificationPolling';
import { RouteFallback } from '@/components/common/RouteFallback';

interface DashboardLayoutProps {
  title?: string;
  breadcrumb?: { label: string; href?: string }[];
}

/** Petits portables (1024–1279 px) : menu latéral compact pour laisser la place au contenu. */
const COMPACT_DESKTOP = '(min-width: 1024px) and (max-width: 1279px)';

export function DashboardLayout({ title, breadcrumb }: DashboardLayoutProps) {
  const { sidebarCollapsed, setSidebarCollapsed } = useThemeStore();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();
  useNotificationPolling();

  useEffect(() => {
    const media = window.matchMedia(COMPACT_DESKTOP);
    const apply = () => setSidebarCollapsed(media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [setSidebarCollapsed]);

  // Fermeture du menu mobile à chaque navigation.
  useEffect(() => setMobileSidebarOpen(false), [location.pathname]);

  const sidebarWidth = sidebarCollapsed ? 88 : 252;

  return (
    <div className="preclinic-shell">
      <Sidebar
        isMobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />
      <div
        className={cn('ml-0 flex min-h-screen min-w-0 flex-col transition-[margin] duration-300 lg:ml-[var(--sidebar-width)]')}
        style={{ '--sidebar-width': `${sidebarWidth}px` } as CSSProperties}
      >
        <TopBar
          title={title}
          breadcrumb={breadcrumb}
          onMenuClick={() => setMobileSidebarOpen(true)}
        />
        <main className="min-w-0 flex-1 px-3 pb-8 pt-3 sm:px-4 sm:pt-4 lg:px-5 xl:px-6">
          <ContractReviewBanner />
          {/* Chargement d'une page : indicateur dans la zone de contenu, le cadre reste affiché. */}
          <Suspense fallback={<RouteFallback />}>
            {/* Fondu uniquement : un transform casserait les fenêtres « fixed » des pages (visio, modales). */}
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </Suspense>
        </main>
      </div>
      <AIAssistantChat />
    </div>
  );
}

/** Médecin dont le contrat signé est en cours de vérification par l'administration. */
function ContractReviewBanner() {
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const pending = user?.role === 'doctor' && user.contractStatus === 'submitted';

  // Validation faite par l'admin pendant la session : on resynchronise le statut.
  useEffect(() => {
    if (!pending) return;
    void fetchMyContract()
      .then((info) => {
        if (info.status !== 'submitted') updateUser({ contractStatus: info.status });
      })
      .catch(() => undefined);
  }, [pending, updateUser]);

  if (!pending) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--primary-border)] bg-[var(--primary-light)] px-4 py-2.5 text-sm text-[var(--text-primary)]">
      <FileSignature className="h-4 w-4 shrink-0 text-[var(--primary)]" />
      <span className="min-w-0 flex-1">Votre contrat signé est en cours de vérification par l’équipe MedIA Care.</span>
      <Link to={ROUTES.DOCTOR_CONTRACT} className="text-xs font-semibold text-[var(--primary)] hover:underline">
        Voir mon contrat
      </Link>
    </div>
  );
}
