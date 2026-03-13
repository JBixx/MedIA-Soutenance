import { useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  Circle,
  Mail,
  Menu,
  Bell,
  Search,
  User,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNotificationStore } from '@/store/notificationStore';
import { useAuthStore } from '@/store/authStore';
import { getInitials } from '@/lib/utils';
import { ROUTES } from '@/constants/routes';

interface TopBarProps {
  title?: string;
  breadcrumb?: { label: string; href?: string }[];
  onMenuClick?: () => void;
}

export function TopBar({ title, breadcrumb, onMenuClick }: TopBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { unreadCount } = useNotificationStore();
  const { user, logout } = useAuthStore();
  const profileRoute = user?.role === 'admin' ? ROUTES.ADMIN_ACCOUNT : ROUTES.SETTINGS;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-[var(--border)] bg-white px-4 lg:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] lg:hidden"
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-6 w-6" />
        </button>

        <div className="relative hidden w-[320px] max-w-full md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            type="search"
            placeholder="Search here..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 rounded-full border-none bg-[#F4F6F9] pl-10 text-sm shadow-none placeholder:text-[var(--text-muted)] focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <IconCircleButton icon={Settings} label="Paramètres rapides" />
        <IconCircleButton icon={Mail} label="Messages" badge />

        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="badge-notification absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff5f7a] px-1 text-[10px] font-medium text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-[var(--primary-light)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2"
            >
              <Avatar className="h-9 w-9">
                <AvatarImage src={user?.avatar} alt={user?.firstName} />
                <AvatarFallback className="text-sm">
                  {user ? getInitials(user.firstName, user.lastName) : 'DR'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left md:block">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {user?.role === 'admin' ? 'Admin' : 'Médecin'}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="font-medium">
                  {user?.role === 'admin' ? 'Admin' : 'Dr.'} {user?.firstName} {user?.lastName}
                </span>
                <span className="text-xs font-normal text-[var(--text-secondary)]">
                  {user?.role === 'admin' ? 'Administration' : user?.specialty}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to={profileRoute} className="cursor-pointer gap-2">
                <User className="h-4 w-4" />
                Mon profil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={profileRoute} className="cursor-pointer gap-2">
                <Settings className="h-4 w-4" />
                Paramètres
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2">
              <HelpCircle className="h-4 w-4" />
              Aide
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={logout}
              className="cursor-pointer gap-2 text-[#db4562] focus:text-[#db4562]"
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {(title || (breadcrumb && breadcrumb.length > 0)) && (
        <div className="absolute left-6 top-[66px] hidden md:block">
          {breadcrumb && breadcrumb.length > 0 ? (
            <nav className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              {breadcrumb.map((item, i) => (
                <span key={i} className="flex items-center gap-2">
                  {i > 0 && <span>›</span>}
                  {item.href ? (
                    <Link to={item.href} className="hover:text-[var(--primary)]">
                      {item.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-[var(--text-primary)]">{item.label}</span>
                  )}
                </span>
              ))}
            </nav>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">Dashboard</p>
          )}
        </div>
      )}
    </header>
  );
}

function IconCircleButton({
  icon: Icon,
  label,
  badge = false,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  badge?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="relative flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
    >
      <Icon className="h-5 w-5" />
      {badge && <Circle className="badge-notification absolute right-2 top-2 h-2 w-2 fill-[#ff5f7a] text-[#ff5f7a]" />}
    </button>
  );
}
