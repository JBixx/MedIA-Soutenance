import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { useThemeStore } from '@/store/themeStore';
import { cn } from '@/lib/utils';
import { AIAssistantChat } from '@/components/common/AIAssistantChat';

interface DashboardLayoutProps {
  title?: string;
  breadcrumb?: { label: string; href?: string }[];
}

export function DashboardLayout({ title, breadcrumb }: DashboardLayoutProps) {
  const { sidebarCollapsed } = useThemeStore();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const sidebarWidth = sidebarCollapsed ? 88 : 260;

  return (
    <div className="preclinic-shell">
      <Sidebar
        isMobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />
      <div
        className={cn('flex flex-col transition-all duration-300')}
        style={{ marginLeft: sidebarWidth }}
      >
        <TopBar
          title={title}
          breadcrumb={breadcrumb}
          onMenuClick={() => setMobileSidebarOpen(true)}
        />
        <main className="flex-1 overflow-y-auto p-4 pt-6 md:pt-10 lg:p-6 lg:pt-10">
          <Outlet />
        </main>
      </div>
      <AIAssistantChat />
    </div>
  );
}
