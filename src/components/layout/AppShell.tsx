import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Compass,
  FileClock,
  Film,
  LayoutDashboard,
  Layers,
  ListPlus,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  PenTool,
  Search,
  Settings,
  Share2,
  Shield,
  Sliders,
  Sun,
  Terminal,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { listNotifications, saveUserPreferences } from '../../services/firebase/firestoreService';
import type { AppRoute } from '../../types';

interface AppShellProps {
  currentRoute: AppRoute;
  breadcrumb: string;
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

interface NavItem {
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Workspace',
    items: [
      { route: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { route: '/tools', label: 'AI Tools Library', icon: Wrench },
    ],
  },
  {
    title: 'Content Studios',
    items: [
      { route: '/writing', label: 'AI Writing', icon: PenTool },
      { route: '/seo', label: 'SEO Tools', icon: Search },
      { route: '/social-media', label: 'Social Media', icon: Share2 },
      { route: '/marketing', label: 'Digital Marketing', icon: Megaphone },
      { route: '/business', label: 'Business Tools', icon: Briefcase },
      { route: '/productivity', label: 'Productivity', icon: Layers },
      { route: '/research', label: 'AI Research Assistant', icon: Compass },
    ],
  },
  {
    title: 'Specialized Labs',
    items: [
      { route: '/bulk-queue', label: 'Bulk Content Queue', icon: ListPlus },
      { route: '/prompt-generator', label: 'Prompt Generator', icon: Terminal },
      { route: '/video-studio', label: 'Video Studio', icon: Film },
    ],
  },
  {
    title: 'Library & Account',
    items: [
      { route: '/history', label: 'History & Documents', icon: FileClock },
      { route: '/templates', label: 'Templates', icon: BookOpen },
      { route: '/profile', label: 'Profile & Settings', icon: User },
      { route: '/settings', label: 'Application Settings', icon: Sliders },
      { route: '/admin', label: 'Admin Console', icon: Shield, adminOnly: true },
    ],
  },
];

export function AppShell({ currentRoute, breadcrumb, onNavigate, children }: AppShellProps) {
  const { firebaseUser, profile, isAdmin, platformSettings, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return;
    listNotifications(firebaseUser.uid)
      .then((items) => setUnreadCount(items.filter((n) => !n.isRead).length))
      .catch(() => setUnreadCount(0));
  }, [firebaseUser?.uid, firebaseUser?.emailVerified, currentRoute]);

  const handleNav = (route: AppRoute) => {
    setSidebarOpen(false);
    onNavigate(route);
  };

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    if (firebaseUser?.uid && firebaseUser.emailVerified) {
      void saveUserPreferences(firebaseUser.uid, { theme: nextTheme }).catch(() => {});
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#CFE2FF] dark:bg-[#0A1B3D]">
      <div className="overflow-y-auto px-3 py-4">
        <div className="px-2 pb-4 border-b border-blue-300 dark:border-[#1B3568]">
          <button
            type="button"
            onClick={() => handleNav('/dashboard')}
            className="text-left focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
          >
            <BrandLogo compact showText />
          </button>
        </div>

        <nav className="mt-4 space-y-6" aria-label="Primary Workspace Navigation">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                <p className="px-3 text-xs font-semibold text-blue-800/80 dark:text-blue-300/70">
                  {group.title}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = currentRoute === item.route;
                    return (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => handleNav(item.route)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                            : 'text-[#0D244D] hover:bg-[#BBD5FF] hover:text-[#061634] dark:text-blue-100 dark:hover:bg-[#132A58] dark:hover:text-sky-50'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-blue-300 p-3 dark:border-[#1B3568]">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-sky-500 text-xs font-bold text-sky-50">
            {(profile?.displayName || firebaseUser?.displayName || firebaseUser?.email || 'W')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#061634] dark:text-sky-50">
              {profile?.displayName || firebaseUser?.displayName || 'Writer'}
            </p>
            <p className="truncate text-xs text-[#1E3F78] dark:text-blue-300">
              {firebaseUser?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-blue-800 hover:bg-[#BBD5FF] hover:text-rose-700 dark:text-blue-300 dark:hover:bg-[#132A58] dark:hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#BDD7FF] text-[#061634] dark:bg-[#061128] dark:text-sky-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-blue-300 lg:block dark:border-[#1B3568]">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#040B1B]/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-full border-r border-blue-300 bg-[#CFE2FF] dark:border-[#1B3568] dark:bg-[#0A1B3D]">
            <div className="flex justify-end p-2 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-[#0D244D] dark:text-blue-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="h-[calc(100vh-3.5rem)]">{sidebarContent}</div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-blue-300 bg-[#CFE2FF]/95 px-4 py-3 backdrop-blur sm:px-6 dark:border-[#1B3568] dark:bg-[#0A1B3D]/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-blue-300 bg-[#BBD5FF] p-2 text-[#061634] lg:hidden dark:border-[#1B3568] dark:bg-[#102652] dark:text-sky-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#061634] dark:text-sky-50">
                {breadcrumb}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              title={theme === 'dark' ? 'Switch to Ocean Blue Light Mode' : 'Switch to Midnight Navy Dark Mode'}
              aria-label={theme === 'dark' ? 'Switch to ocean blue mode' : 'Switch to midnight blue mode'}
              className="rounded-xl border border-blue-300 bg-[#DCEBFF] p-2 text-blue-900 hover:bg-[#BBD5FF] dark:border-[#1B3568] dark:bg-[#102652] dark:text-sky-200 dark:hover:bg-[#163269]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav('/notifications')}
              aria-label="Notifications"
              className="relative rounded-xl border border-blue-300 bg-[#DCEBFF] p-2 text-blue-900 hover:bg-[#BBD5FF] dark:border-[#1B3568] dark:bg-[#102652] dark:text-sky-200 dark:hover:bg-[#163269]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-sky-50 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('/settings')}
              aria-label="Application Settings"
              className="rounded-xl border border-blue-300 bg-[#DCEBFF] p-2 text-blue-900 hover:bg-[#BBD5FF] dark:border-[#1B3568] dark:bg-[#102652] dark:text-sky-200 dark:hover:bg-[#163269]"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {platformSettings.announcementText && (
          <div className="border-b border-blue-300 bg-[#C4DCFF] px-4 py-2 text-xs font-medium text-[#061634] sm:px-6 dark:border-[#1B3568] dark:bg-[#102652] dark:text-sky-100">
            Announcement: {platformSettings.announcementText}
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
