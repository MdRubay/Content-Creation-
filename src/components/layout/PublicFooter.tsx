import { BrandLogo } from '../common/BrandLogo';
import type { AppRoute } from '../../types';

interface PublicFooterProps {
  onNavigate: (route: AppRoute, anchor?: string) => void;
}

export function PublicFooter({ onNavigate }: PublicFooterProps) {
  return (
    <footer className="border-t border-blue-300 bg-[#CFE2FF] dark:border-[#1B3568] dark:bg-[#081736]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#1E3F78] dark:text-blue-200">
              Create Smarter. Write Better. Grow with AI. Built for digital marketers, SEO specialists, content writers, freelancers, and creators working across English, Bengali, and Arabic.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#061634] dark:text-sky-50">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#1E3F78] dark:text-blue-200">
              <li>
                <button type="button" onClick={() => onNavigate('/', 'features')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  Features
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/', 'popular-tools')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  AI Tools Library
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/', 'how-it-works')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  How It Works
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/login')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  Sign In
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#061634] dark:text-sky-50">Company & Legal</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#1E3F78] dark:text-blue-200">
              <li>
                <button type="button" onClick={() => onNavigate('/about')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  Contact Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-blue-700 dark:hover:text-sky-300">
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-blue-300 pt-6 text-xs text-[#1E3F78] sm:flex-row sm:items-center dark:border-[#1B3568] dark:text-blue-300">
          <p>© {new Date().getFullYear()} It&apos;s Rubay Content Writer. All rights reserved.</p>
          <p>English · বাংলা · العربية</p>
        </div>
      </div>
    </footer>
  );
}
