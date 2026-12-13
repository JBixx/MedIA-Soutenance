import { NavLink, useLocation } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  CheckSquare,
  ClipboardList,
  HeartPulse,
  History,
  LayoutDashboard,
  MessageCircle,
  PanelLeft,
  PanelLeftClose,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useThemeStore } from '@/store/themeStore';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants/routes';

interface NavItem {
  path: string;
  icon: LucideIcon;
  label: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const doctorNavGroups: NavGroup[] = [
  {
    label: 'Main Menu',
    items: [
      { path: ROUTES.DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
      { path: ROUTES.PATIENTS, icon: Users, label: 'Patients' },
      { path: ROUTES.REQUESTS, icon: ClipboardList, label: 'Demandes' },
    ],
  },
  {
    label: 'Other Menu',
    items: [
      { path: ROUTES.PAYMENTS, icon: Wallet, label: 'Paiements' },
      { path: ROUTES.HISTORY, icon: History, label: 'Historique' },
      { path: ROUTES.SCHEDULE, icon: Calendar, label: 'Planning' },
      { path: ROUTES.MESSAGES, icon: MessageCircle, label: 'Messages' },
    ],
  },
  {
    label: 'Help & Settings',
    items: [{ path: ROUTES.SETTINGS, icon: Settings, label: 'Paramètres' }],
  },
];

const hospitalNavGroups: NavGroup[] = [
  {
    label: 'Main Menu',
    items: [
      { path: ROUTES.HOSPITAL_DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
      { path: ROUTES.HOSPITAL_PATIENTS, icon: Users, label: 'Patients' },
      { path: ROUTES.HOSPITAL_BOOK, icon: CalendarPlus, label: 'Réserver' },
      { path: ROUTES.HOSPITAL_REQUESTS, icon: ClipboardList, label: 'Demandes & visio' },
    ],
  },
  {
    label: 'Other Menu',
    items: [{ path: ROUTES.HOSPITAL_MESSAGES, icon: MessageCircle, label: 'Messages' }],
  },
  {
    label: 'Help & Settings',
    items: [{ path: ROUTES.SETTINGS, icon: Settings, label: 'Paramètres' }],
  },
];

const adminNavGroups: NavGroup[] = [
  {
    label: 'Main Menu',
    items: [
      { path: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard, label: 'Admin Dashboard' },
    ],
  },
  {
    label: 'Other Menu',
    items: [
      { path: ROUTES.ADMIN_DOCTORS, icon: CheckSquare, label: 'Validation médecins' },
      { path: ROUTES.ADMIN_USERS, icon: UserCog, label: 'Comptes médecins' },
    ],
  },
  {
    label: 'Help & Settings',
    items: [{ path: ROUTES.ADMIN_ACCOUNT, icon: ShieldCheck, label: 'Mon compte admin' }],
  },
];

interface SidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

function navForRole(role?: string): NavGroup[] {
  if (role === 'admin') return adminNavGroups;
  if (role === 'hospital') return hospitalNavGroups;
  return doctorNavGroups;
}

function homeForUser(role?: string): string {
  if (role === 'admin') return ROUTES.ADMIN_DASHBOARD;
  if (role === 'hospital') return ROUTES.HOSPITAL_DASHBOARD;
  return ROUTES.DASHBOARD;
}

export function Sidebar({ isMobileOpen = false, onMobileClose }: SidebarProps) {
  const { sidebarCollapsed, toggleSidebar } = useThemeStore();
  const { user } = useAuthStore();
  const navGroups = navForRole(user?.role);
  const homeRoute = homeForUser(user?.role);
  const location = useLocation();
  const width = sidebarCollapsed ? 88 : 252;
  const promoHref =
    user?.role === 'hospital'
      ? ROUTES.HOSPITAL_REQUESTS
      : user?.role === 'admin'
        ? ROUTES.ADMIN_DOCTORS
        : ROUTES.REQUESTS;
  const promoLabel =
    user?.role === 'hospital'
      ? 'Voir les demandes'
      : user?.role === 'admin'
        ? 'Validation médecins'
        : 'Voir les demandes';
  const promoText =
    user?.role === 'admin'
      ? 'Dossiers médecins en attente de validation.'
      : 'Demandes hôpital à traiter depuis votre espace.';
  const promoImage =
    user?.role === 'hospital'
      ? '/images/Medicament2.webp'
      : user?.role === 'admin'
        ? '/images/Medicament3.webp'
        : '/images/Medicament.webp';

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-screen flex-col overflow-visible border-r border-[var(--border)] bg-[var(--bg-sidebar)] transition-all duration-300 ease-in-out',
          'lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{ width }}
      >
        <div className="flex h-[72px] shrink-0 items-center px-4">
          <NavLink to={homeRoute} className="flex items-center gap-2.5">
            <span
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white',
                sidebarCollapsed && 'mx-auto'
              )}
            >
              <HeartPulse className="h-5 w-5" />
            </span>
            {!sidebarCollapsed && (
              <span className="truncate text-[15px] font-bold text-[var(--text-primary)]">
                MedIA Care
              </span>
            )}
          </NavLink>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          {navGroups.map((group) => (
            <div key={group.label}>
              {!sidebarCollapsed && <p className="preclinic-group-label px-2">{group.label}</p>}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const isExactHome =
                    item.path === ROUTES.DASHBOARD ||
                    item.path === ROUTES.HOSPITAL_DASHBOARD ||
                    item.path === ROUTES.ADMIN_DASHBOARD;
                  const isActive = isExactHome
                    ? location.pathname === item.path
                    : location.pathname === item.path ||
                      location.pathname.startsWith(`${item.path}/`);
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={onMobileClose}
                        className={cn(
                          'flex items-center gap-3 rounded-[10px] px-3 py-[10px] text-sm font-medium transition-all',
                          isActive
                            ? 'bg-[var(--primary)] text-white shadow-[0_6px_16px_rgb(var(--primary-rgb)/0.28)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]',
                          sidebarCollapsed && 'justify-center px-2'
                        )}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 px-3 pb-3">
          {sidebarCollapsed ? (
            <NavLink to={promoHref} onClick={onMobileClose} className="mb-3 flex justify-center">
              <img src={promoImage} alt="" className="h-12 w-12 object-contain" />
            </NavLink>
          ) : (
            <div className="preclinic-promo relative mb-3 mt-10 overflow-visible rounded-[18px] px-3.5 pb-4 pt-14 text-center">
              {/* Conteneur positionné + image animée : les deux transforms ne se contrarient pas. */}
              <span className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2">
                <img
                  src={promoImage}
                  alt=""
                  className="anim-float h-[92px] w-auto object-contain drop-shadow-[0_10px_16px_rgb(var(--primary-rgb)/0.28)]"
                />
              </span>
              <p className="text-[12px] font-medium leading-snug text-[var(--text-primary)]">
                {promoText}
              </p>
              <NavLink
                to={promoHref}
                onClick={onMobileClose}
                className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-[var(--primary)] text-xs font-semibold text-white"
              >
                {promoLabel}
              </NavLink>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className={cn(
              'hidden w-full justify-start gap-3 text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] lg:flex',
              sidebarCollapsed && 'justify-center px-0'
            )}
          >
            {sidebarCollapsed ? (
              <PanelLeft className="h-5 w-5 shrink-0" />
            ) : (
              <PanelLeftClose className="h-5 w-5 shrink-0" />
            )}
            {!sidebarCollapsed && <span>Réduire</span>}
          </Button>
        </div>
      </aside>
    </>
  );
}
