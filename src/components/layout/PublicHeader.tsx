import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import type { AppRoute } from '../../types';

interface PublicHeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, anchor?: string) => void;
}

export function PublicHeader({ currentRoute, onNavigate }: PublicHeaderProps) {
  const { firebaseUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: AppRoute, anchor?: string) => {
    setMobileOpen(false);
    onNavigate(route, anchor);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-blue-300 bg-[#CFE2FF]/95 backdrop-blur dark:border-[#1B3568] dark:bg-[#081736]/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
        >
          <BrandLogo compact />
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#112B59] dark:text-blue-200">
          <a
            href="#features"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'features');
            }}
            className="whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors"
          >
            Features
          </a>
          <a
            href="#popular-tools"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'popular-tools');
            }}
            className="whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors"
          >
            AI Tools
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'how-it-works');
            }}
            className="whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors"
          >
            How It Works
          </a>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/about');
            }}
            className={`whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors ${
              currentRoute === '/about' ? 'text-blue-700 dark:text-sky-300 font-semibold' : ''
            }`}
          >
            About
          </a>
          {!firebaseUser && (
            <a
              href="#login"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/login');
              }}
              className={`whitespace-nowrap shrink-0 hover:text-blue-700 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors ${
                currentRoute === '/login' ? 'text-blue-700 dark:text-sky-300 font-semibold' : ''
              }`}
            >
              Sign In
            </a>
          )}
        </nav>

        {/* Zone 3: Theme toggle + primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Ocean Blue Light Mode' : 'Switch to Midnight Navy Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-xl border border-blue-300 bg-[#DCEBFF] p-2 text-blue-900 hover:bg-[#BBD5FF] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:text-sky-200 dark:hover:bg-[#132A58] transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => handleLink(firebaseUser ? '/dashboard' : '/register')}
            className="hidden sm:inline-flex items-center justify-center rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            {firebaseUser ? 'Open Dashboard' : 'Get Started'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-blue-300 bg-[#C4DCFF] p-2 text-[#061634] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:text-sky-100"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-blue-300 bg-[#CFE2FF] px-4 py-4 md:hidden dark:border-[#1B3568] dark:bg-[#081736]">
          <div className="flex flex-col gap-3 text-sm font-medium text-[#0D244D] dark:text-blue-100">
            <button type="button" onClick={() => handleLink('/', 'features')} className="text-left py-1.5">
              Features
            </button>
            <button type="button" onClick={() => handleLink('/', 'popular-tools')} className="text-left py-1.5">
              AI Tools
            </button>
            <button type="button" onClick={() => handleLink('/', 'how-it-works')} className="text-left py-1.5">
              How It Works
            </button>
            <button type="button" onClick={() => handleLink('/about')} className="text-left py-1.5">
              About Us
            </button>
            <button type="button" onClick={() => handleLink('/contact')} className="text-left py-1.5">
              Contact Us
            </button>
            {!firebaseUser && (
              <button type="button" onClick={() => handleLink('/login')} className="text-left py-1.5">
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => handleLink(firebaseUser ? '/dashboard' : '/register')}
              className="mt-1 rounded-xl bg-blue-700 px-4 py-2.5 text-center font-semibold text-sky-50 dark:bg-blue-600"
            >
              {firebaseUser ? 'Open Dashboard' : 'Get Started'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
