import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import type { AppRoute } from '../../types';

interface InfoPageProps {
  page: 'about' | 'contact' | 'privacy' | 'terms';
  onNavigate: (route: AppRoute, anchor?: string) => void;
}

export function InfoPage({ page, onNavigate }: InfoPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#BDD7FF] text-[#061634] dark:bg-[#061128] dark:text-sky-50">
      <PublicHeader currentRoute={`/${page}` as AppRoute} onNavigate={onNavigate} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        {page === 'about' && (
          <article className="space-y-6 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 sm:p-10 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">About Us</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
              It&apos;s Rubay Content Writer
            </h1>
            <p className="text-base leading-relaxed text-[#0D244D] dark:text-blue-200">
              It&apos;s Rubay Content Writer is an all-in-one AI content writing and digital productivity platform created for learners, freelance writers, SEO practitioners, marketing strategists, and small business owners.
            </p>
            <p className="text-base leading-relaxed text-[#0D244D] dark:text-blue-200">
              Our mission — “Create Smarter. Write Better. Grow with AI.” — reflects our belief that practical AI workflows should be accessible without confusing credit counters or artificial feature locks. Every member gets full access to 119+ tools spanning long-form writing, technical SEO planning, social media campaigns, digital marketing frameworks, business documentation, multilingual translation (English, Bengali, and Arabic), prompt architecture, and structured video scripts.
            </p>
            <div className="grid gap-6 border-t border-blue-300 pt-6 sm:grid-cols-3 dark:border-[#1B3568]">
              <div>
                <p className="font-display text-2xl font-bold text-[#05132E] dark:text-sky-50">119+</p>
                <p className="text-xs text-[#1E3F78] dark:text-blue-300">Dedicated AI Content Tools</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#05132E] dark:text-sky-50">3 Languages</p>
                <p className="text-xs text-[#1E3F78] dark:text-blue-300">English, Bengali & Arabic</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#05132E] dark:text-sky-50">Zero Paywalls</p>
                <p className="text-xs text-[#1E3F78] dark:text-blue-300">Full Access for Signed-In Users</p>
              </div>
            </div>
          </article>
        )}

        {page === 'contact' && (
          <div className="grid gap-8 md:grid-cols-5">
            <div className="space-y-4 md:col-span-2">
              <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">Contact Us</p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
                Get in touch with our team
              </h1>
              <p className="text-sm leading-relaxed text-[#1E3F78] dark:text-blue-200">
                Have questions about It&apos;s Rubay Content Writer, workspace accounts, or feedback on new tools? Send us a message directly.
              </p>
              <div className="space-y-3 pt-4 text-sm text-[#0D244D] dark:text-blue-100">
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-blue-700 dark:text-sky-400" />
                  <span>support@rubaycontentwriter.app</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-blue-700 dark:text-sky-400" />
                  <span>Bangladesh</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-blue-700 dark:text-sky-400" />
                  <span>Sunday – Thursday · 9:00 AM – 6:00 PM BST</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 md:col-span-3 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
              {submitted ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700 dark:text-emerald-400" />
                  <h2 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                    Message received
                  </h2>
                  <p className="mt-2 text-sm text-[#1E3F78] dark:text-blue-200">
                    Thank you, {name}. Our support team will reply to {email} shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="mt-6 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                      Message
                    </label>
                    <textarea
                      id="contact-msg"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors"
                  >
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {page === 'privacy' && (
          <article className="space-y-5 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 sm:p-10 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">Legal</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
              Privacy Policy
            </h1>
            <p className="text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
              It&apos;s Rubay Content Writer collects only the minimum account information required to authenticate your workspace (name, email address, profile photo URL if provided by Google Sign-In) and store the documents, templates, prompts, and preferences you explicitly save.
            </p>
            <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">Data Isolation & Security</h2>
            <p className="text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
              Your private documents, generation history, and preferences are protected by Cloud Firestore security rules tied directly to your authenticated user ID. AI prompts are processed server-side without exposing API keys in browser code or retaining stateless generation inputs beyond your request.
            </p>
            <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">Your Control</h2>
            <p className="text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
              You can edit, export (TXT, Markdown, DOCX, PDF), or delete any saved document, template, or prompt directly from your dashboard at any time.
            </p>
          </article>
        )}

        {page === 'terms' && (
          <article className="space-y-5 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 sm:p-10 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">Legal</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
              Terms & Conditions
            </h1>
            <p className="text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
              By using It&apos;s Rubay Content Writer, you agree to use the platform responsibly for lawful content creation, research, marketing, and educational workflows.
            </p>
            <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">Content Ownership & Review</h2>
            <p className="text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
              You retain ownership of the drafts you create, edit, and export. Because AI outputs are generated probabilistically, you are responsible for fact-checking claims, verifying SEO data against live analytics tools, and reviewing final publications before distribution.
            </p>
            <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">Platform Availability</h2>
            <p className="text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
              All tools are available to authenticated users without application-level credit walls, subject to underlying AI provider rate limits and Firebase infrastructure quotas.
            </p>
          </article>
        )}
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
