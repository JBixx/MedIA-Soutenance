import { NavLink, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckSquare,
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
  Video,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useThemeStore } from '@/store/themeStore';
import { useAuthStore } from '@/store/authStore';
import { cn, getInitials } from '@/lib/utils';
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
      { path: ROUTES.EMERGENCY, icon: AlertCircle, label: 'Urgences' },
    ],
  },
  {
    label: 'Other Menu',
    items: [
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

export function Sidebar({ isMobileOpen = false, onMobileClose }: SidebarProps) {
  const { sidebarCollapsed, toggleSidebar } = useThemeStore();
  const { user } = useAuthStore();
  const navGroups = user?.role === 'admin' ? adminNavGroups : doctorNavGroups;
  const homeRoute = user?.role === 'admin' ? ROUTES.ADMIN_DASHBOARD : ROUTES.DASHBOARD;
  const location = useLocation();
  const width = sidebarCollapsed ? 88 : 260;

  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-[var(--border)] bg-[var(--bg-sidebar)] transition-all duration-300 ease-in-out',
          'lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{ width }}
      >
        <div className="flex h-16 shrink-0 items-center border-b border-[var(--border)] px-4">
          <NavLink to={homeRoute} className="flex items-center gap-3">
            <span className={cn('inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-white', sidebarCollapsed && 'mx-auto')}>
              <HeartPulse className="h-5 w-5" />
            </span>
            {!sidebarCollapsed && (
              <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                Pre Clinic
              </span>
            )}
          </NavLink>
        </div>

        <div
          className={cn(
            'flex items-center gap-3 border-b border-[var(--border)] px-4 py-4',
            sidebarCollapsed && 'flex-col justify-center px-2'
          )}
        >
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarImage src={user?.avatar} alt={user?.firstName} />
            <AvatarFallback>
              {user ? getInitials(user.firstName, user.lastName) : 'DR'}
            </AvatarFallback>
          </Avatar>
          {!sidebarCollapsed && user && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                {user.role === 'admin' ? 'Admin' : 'Dr.'} {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                {user.role === 'admin' ? 'Administration' : user.specialty}
              </p>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {navGroups.map((group) => (
            <div key={group.label}>
              {!sidebarCollapsed && <p className="preclinic-group-label px-3">{group.label}</p>}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={onMobileClose}
                        className={cn(
                          'mx-[12px] flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-all',
                          isActive
                            ? 'bg-[var(--primary)] text-white'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]',
                          sidebarCollapsed && 'mx-1 justify-center px-2'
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

        <div className="border-t border-[var(--border)] p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className={cn(
              'w-full justify-start gap-3 text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] lg:flex',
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
