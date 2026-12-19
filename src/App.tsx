import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { UniversalToolWorkspace } from './components/tools/UniversalToolWorkspace';
import { ALL_AI_TOOLS } from './config/toolsCatalog';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthPage, EmailVerificationGate } from './pages/auth/AuthPages';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { LandingPage } from './pages/landing/LandingPage';
import { InfoPage } from './pages/public/InfoPages';
import { ToolsHubPage } from './pages/tools/ToolsHubPage';
import type { AIToolDefinition, AppRoute } from './types';

const PromptGeneratorPage = React.lazy(() =>
  import('./pages/prompts/PromptGeneratorPage').then((m) => ({ default: m.PromptGeneratorPage }))
);
const BulkQueuePage = React.lazy(() =>
  import('./pages/bulk-queue/BulkQueuePage').then((m) => ({ default: m.BulkQueuePage }))
);
const VideoStudioPage = React.lazy(() =>
  import('./pages/video-studio/VideoStudioPage').then((m) => ({ default: m.VideoStudioPage }))
);
const HistoryDocumentsPage = React.lazy(() =>
  import('./pages/history/HistoryDocumentsPage').then((m) => ({ default: m.HistoryDocumentsPage }))
);
const TemplatesPage = React.lazy(() =>
  import('./pages/templates/TemplatesPage').then((m) => ({ default: m.TemplatesPage }))
);
const ProfilePage = React.lazy(() =>
  import('./pages/profile/ProfileSettingsPages').then((m) => ({ default: m.ProfilePage }))
);
const NotificationsPage = React.lazy(() =>
  import('./pages/profile/ProfileSettingsPages').then((m) => ({ default: m.NotificationsPage }))
);
const ApplicationSettingsPage = React.lazy(() =>
  import('./pages/profile/ProfileSettingsPages').then((m) => ({
    default: m.ApplicationSettingsPage,
  }))
);
const AdminConsolePage = React.lazy(() =>
  import('./pages/admin/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage }))
);

const VALID_ROUTES = new Set<AppRoute>([
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/dashboard',
  '/tools',
  '/writing',
  '/seo',
  '/social-media',
  '/marketing',
  '/business',
  '/productivity',
  '/research',
  '/bulk-queue',
  '/video-studio',
  '/prompt-generator',
  '/history',
  '/templates',
  '/profile',
  '/notifications',
  '/settings',
  '/admin',
]);

const PUBLIC_ROUTES = new Set<AppRoute>([
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
]);

function parsePathToRoute(pathname: string): AppRoute {
  if (VALID_ROUTES.has(pathname as AppRoute)) {
    return pathname as AppRoute;
  }
  return '/';
}

function getBreadcrumb(route: AppRoute, activeTool: AIToolDefinition | null): string {
  if (activeTool) {
    return `${activeTool.category} / ${activeTool.name}`;
  }
  const map: Record<AppRoute, string> = {
    '/': 'Home',
    '/login': 'Sign In',
    '/register': 'Register',
    '/forgot-password': 'Forgot Password',
    '/about': 'About Us',
    '/contact': 'Contact Us',
    '/privacy': 'Privacy Policy',
    '/terms': 'Terms & Conditions',
    '/dashboard': 'Workspace / Dashboard',
    '/tools': 'Workspace / AI Tools Library',
    '/writing': 'Content Studios / AI Writing Studio',
    '/seo': 'Content Studios / SEO Tools',
    '/social-media': 'Content Studios / Social Media Tools',
    '/marketing': 'Content Studios / Digital Marketing Tools',
    '/business': 'Content Studios / Business Tools',
    '/productivity': 'Content Studios / Productivity Tools',
    '/research': 'Content Studios / AI Research Assistant',
    '/bulk-queue': 'Specialized Labs / Bulk Content Queue',
    '/video-studio': 'Specialized Labs / Video Script Studio',
    '/prompt-generator': 'Specialized Labs / Prompt Generator',
    '/history': 'Library / History & Documents',
    '/templates': 'Library / Saved Templates',
    '/profile': 'Account / Profile & Preferences',
    '/notifications': 'Account / Notifications',
    '/settings': 'Account / Application Settings',
    '/admin': 'Administration / Admin Console',
  };
  return map[route];
}

function AppRouter() {
  const { authReady, firebaseUser, profile, logout } = useAuth();
  const [route, setRoute] = useState<AppRoute>(() =>
    parsePathToRoute(window.location.pathname)
  );
  const [activeTool, setActiveTool] = useState<AIToolDefinition | null>(null);
  const [templatePrefill, setTemplatePrefill] = useState('');

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
      setActiveTool(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, anchor?: string) => {
    setActiveTool(null);
    setTemplatePrefill('');
    setRoute(nextRoute);
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    if (anchor) {
      window.setTimeout(() => {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0 });
    }
  }, []);

  const handleSelectTool = useCallback((tool: AIToolDefinition, prefill = '') => {
    setTemplatePrefill(prefill);
    setActiveTool(tool);
    window.scrollTo({ top: 0 });
  }, []);

  // Public Routes render immediately without waiting for Firebase Auth initialization
  if (route === '/') return <LandingPage onNavigate={navigate} />;
  if (route === '/about' || route === '/contact' || route === '/privacy' || route === '/terms') {
    return <InfoPage page={route.slice(1) as 'about' | 'contact' | 'privacy' | 'terms'} onNavigate={navigate} />;
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#BDD7FF] dark:bg-[#061128]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#0D244D] dark:text-sky-100">
          <Loader2 className="h-5 w-5 animate-spin text-blue-700 dark:text-sky-400" />
          Loading It&apos;s Rubay Content Writer...
        </div>
      </div>
    );
  }

  if (route === '/login') {
    if (firebaseUser) {
      return <LandingRedirect onReady={() => navigate('/dashboard')} />;
    }
    return <AuthPage mode="login" onNavigate={navigate} />;
  }
  if (route === '/register') {
    if (firebaseUser) {
      return <LandingRedirect onReady={() => navigate('/dashboard')} />;
    }
    return <AuthPage mode="register" onNavigate={navigate} />;
  }
  if (route === '/forgot-password') {
    return <AuthPage mode="forgot-password" onNavigate={navigate} />;
  }

  // Protected Workspace Routes Gate
  if (!PUBLIC_ROUTES.has(route) && !firebaseUser) {
    return <AuthPage mode="login" onNavigate={navigate} />;
  }

  if (firebaseUser && !firebaseUser.emailVerified) {
    return <EmailVerificationGate />;
  }

  if (profile?.status === 'suspended') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#BDD7FF] p-6 dark:bg-[#061128]">
        <div className="w-full max-w-md rounded-2xl border border-rose-300 bg-[#D6E6FF] p-8 text-center dark:border-rose-900/50 dark:bg-[#0B1C3E]">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
          <h1 className="mt-4 font-display text-xl font-bold text-[#061634] dark:text-sky-50">
            Account Suspended
          </h1>
          <p className="mt-2 text-sm text-[#1E3F78] dark:text-blue-200">
            Your workspace access has been suspended by an administrator. Please contact support for assistance.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-6 rounded-xl bg-blue-800 px-5 py-2.5 text-xs font-semibold text-sky-50 hover:bg-blue-900 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const researchTool =
    ALL_AI_TOOLS.find((t) => t.id === 'ai-research-assistant') || ALL_AI_TOOLS[0];

  return (
    <AppShell
      currentRoute={route}
      breadcrumb={getBreadcrumb(route, activeTool)}
      onNavigate={navigate}
    >
      {activeTool ? (
        <UniversalToolWorkspace
          tool={activeTool}
          initialPromptText={templatePrefill}
          onBack={() => {
            setActiveTool(null);
            setTemplatePrefill('');
          }}
        />
      ) : (
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-20 text-sm text-[#1E3F78] dark:text-blue-300">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-700 dark:text-sky-400" />
              Loading studio...
            </div>
          }
        >
          {route === '/dashboard' && (
            <DashboardPage onNavigate={navigate} onSelectTool={handleSelectTool} />
          )}
          {route === '/tools' && (
            <ToolsHubPage
              initialCategory="All"
              title="AI Tools Library"
              subtitle="Full access to all 119+ AI writing, SEO, social media, marketing, business, and productivity tools."
              onSelectTool={handleSelectTool}
            />
          )}
          {route === '/writing' && (
            <ToolsHubPage
              initialCategory="AI Writing"
              title="AI Writing Studio"
              subtitle="25 specialized generators for blogs, articles, emails, grammar, headlines, and web copy."
              onSelectTool={handleSelectTool}
            />
          )}
          {route === '/seo' && (
            <ToolsHubPage
              initialCategory="SEO Tools"
              title="SEO Tools Suite"
              subtitle="20 search optimization assistants for titles, meta descriptions, intent, schema, and E-E-A-T."
              onSelectTool={handleSelectTool}
            />
          )}
          {route === '/social-media' && (
            <ToolsHubPage
              initialCategory="Social Media"
              title="Social Media Tools"
              subtitle="20 tools for Facebook, Instagram, LinkedIn, X, TikTok, and YouTube growth."
              onSelectTool={handleSelectTool}
            />
          )}
          {route === '/marketing' && (
            <ToolsHubPage
              initialCategory="Digital Marketing"
              title="Digital Marketing Tools"
              subtitle="20 conversion copywriters for Meta Ads, Google Ads, AIDA, PAS, funnels, and email marketing."
              onSelectTool={handleSelectTool}
            />
          )}
          {route === '/business' && (
            <ToolsHubPage
              initialCategory="Business Tools"
              title="Business Tools"
              subtitle="18 tools for business plans, proposals, SWOT analyses, resumes, and company profiles."
              onSelectTool={handleSelectTool}
            />
          )}
          {route === '/productivity' && (
            <ToolsHubPage
              initialCategory="Productivity"
              title="Productivity Tools"
              subtitle="16 tools for English, Bengali, and Arabic translation, meeting summaries, research, and study."
              onSelectTool={handleSelectTool}
            />
          )}
          {route === '/research' && (
            <UniversalToolWorkspace
              tool={researchTool}
              onBack={() => navigate('/dashboard')}
            />
          )}
          {route === '/bulk-queue' && <BulkQueuePage />}
          {route === '/prompt-generator' && <PromptGeneratorPage />}
          {route === '/video-studio' && <VideoStudioPage />}
          {route === '/history' && <HistoryDocumentsPage />}
          {route === '/templates' && (
            <TemplatesPage
              onUseTemplate={(tool, body) => {
                setRoute('/tools');
                window.history.pushState({}, '', '/tools');
                handleSelectTool(tool, body);
              }}
            />
          )}
          {route === '/profile' && <ProfilePage />}
          {route === '/notifications' && <NotificationsPage />}
          {route === '/settings' && <ApplicationSettingsPage />}
          {route === '/admin' && <AdminConsolePage />}
        </Suspense>
      )}
    </AppShell>
  );
}

function LandingRedirect({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
