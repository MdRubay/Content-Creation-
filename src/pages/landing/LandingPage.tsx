import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileText,
  Film,
  Globe,
  Layers,
  Megaphone,
  PenTool,
  Search,
  Share2,
  Terminal,
} from 'lucide-react';
import { ALL_AI_TOOLS, POPULAR_TOOLS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import type { AppRoute } from '../../types';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';

interface LandingPageProps {
  onNavigate: (route: AppRoute, anchor?: string) => void;
}

const FAQS = [
  {
    q: "Who is It's Rubay Content Writer built for?",
    a: 'It is built for freelance copywriters, SEO specialists, social media managers, digital marketers, business owners, and students creating high-quality content in English, Bengali, and Arabic.',
  },
  {
    q: 'Are there subscription plans, credits, or tool paywalls?',
    a: 'No. Every authenticated user receives full access to all 119+ AI writing, SEO, social media, marketing, business, productivity, prompt, and video script tools without application-level credit restrictions.',
  },
  {
    q: 'Which languages are supported across the tools?',
    a: 'All tools generate native-quality output in English, Bengali (বাংলা), and Arabic (العربية), and your output editor lets you translate, rewrite, expand, or shorten drafts anytime.',
  },
  {
    q: 'How are SEO recommendations and Video Studio outputs handled?',
    a: 'SEO tools clearly distinguish AI-generated strategic suggestions from live search engine metrics without inventing search volume or ranking numbers. Video Studio produces structured scene-by-scene scripts and AI video prompts ready for external rendering workflows.',
  },
  {
    q: 'Can I save and export my generated documents?',
    a: 'Yes. You can save unlimited documents to your personal cloud library, turn any draft into a reusable template, and download files directly as TXT, Markdown, DOCX, or PDF.',
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { firebaseUser } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);

  const primaryRoute: AppRoute = firebaseUser ? '/dashboard' : '/register';

  return (
    <div id="top" className="min-h-screen bg-[#BDD7FF] text-[#061634] dark:bg-[#061128] dark:text-sky-50">
      <PublicHeader currentRoute="/" onNavigate={onNavigate} />

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">
                It&apos;s Rubay Content Writer · Create Smarter. Write Better. Grow with AI.
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-[#05132E] dark:text-sky-50 text-balance">
                Your All-in-One AI Content Writing Platform
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#0D244D] sm:text-lg dark:text-blue-200">
                Create professional content, optimize SEO, generate marketing copy, and improve productivity with powerful AI tools.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate(primaryRoute)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                >
                  {firebaseUser ? 'Go to Dashboard' : 'Get Started'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(firebaseUser ? '/tools' : '/login')}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-400 bg-[#D6E6FF] px-6 py-3 text-sm font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#0B1C3E] dark:text-sky-100 dark:hover:bg-[#102652] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore AI Tools
                </button>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-blue-300 pt-6 dark:border-[#1B3568]">
                <div>
                  <p className="font-display text-2xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
                    {ALL_AI_TOOLS.length}+
                  </p>
                  <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">Specialized AI Tools</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#05132E] dark:text-sky-50">
                    3 Languages
                  </p>
                  <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">English · বাংলা · العربية</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#05132E] dark:text-sky-50">
                    4 Exports
                  </p>
                  <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">TXT · MD · DOCX · PDF</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col">
              <div className="relative flex-1 overflow-hidden rounded-2xl border border-blue-300 bg-[#D6E6FF] dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_content_workspace_1797487616168.jpg"
                    alt="It's Rubay Content Writer workspace"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-64 w-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] items-center justify-center bg-gradient-to-br from-blue-900 via-blue-700 to-sky-600 p-8 text-sky-50">
                    <div className="text-center">
                      <PenTool className="mx-auto h-10 w-10" />
                      <p className="mt-3 font-display text-lg font-semibold">
                        It&apos;s Rubay Content Studio
                      </p>
                    </div>
                  </div>
                )}

                {/* Dashboard Preview Strip */}
                <div className="border-t border-blue-300 bg-[#CFE2FF]/95 p-4 backdrop-blur dark:border-[#1B3568] dark:bg-[#0A1B3D]/95">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-blue-800 dark:text-sky-400">
                        Live Workspace Preview
                      </p>
                      <p className="text-sm font-semibold text-[#061634] dark:text-sky-50">
                        Writing Studio · SEO Briefs · Scene-by-Scene Video Scripts
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(primaryRoute)}
                      className="rounded-lg bg-blue-800 px-3 py-1.5 text-xs font-semibold text-sky-50 hover:bg-blue-900 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
                    >
                      Launch Studio
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section (Asymmetric Bento) */}
        <section id="features" className="border-t border-blue-300 bg-[#C7DEFF] py-20 dark:border-[#1B3568] dark:bg-[#081633]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">
                Core Capabilities
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50 text-balance">
                Six integrated studios engineered for real content workflows
              </h2>
              <p className="mt-3 text-base text-[#0D244D] dark:text-blue-200">
                Move seamlessly from keyword research and long-form drafting to ad copy, prompt engineering, and production scripts without switching apps.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-6">
              {/* Feature 1 - Large */}
              <div className="overflow-hidden rounded-2xl border border-blue-300 bg-[#D6E6FF] md:col-span-4 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <div className="grid h-full md:grid-cols-2">
                  <div className="flex flex-col justify-between p-7">
                    <div>
                      <PenTool className="h-6 w-6 text-blue-700 dark:text-sky-400" />
                      <h3 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                        01. AI Writing Assistant
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                        25 specialized generators for blog posts, articles, product reviews, press releases, grammar polishing, and landing page copy with an inline editable studio.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(firebaseUser ? '/writing' : '/register')}
                      className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400"
                    >
                      Open Writing Studio <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="min-h-[220px] bg-blue-900 dark:bg-[#07142E]">
                    <img
                      src="/src/assets/images/feature_writing_editorial_1797487615762.jpg"
                      alt="Editorial writing workspace"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-7 md:col-span-2 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <div>
                  <Search className="h-6 w-6 text-sky-700 dark:text-sky-400" />
                  <h3 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                    02. SEO Content Generator
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                    20 SEO tools covering titles, meta descriptions, search intent, schema markup, E-E-A-T upgrades, and content briefs with transparent AI suggestion labeling.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(firebaseUser ? '/seo' : '/register')}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400"
                >
                  Explore SEO Tools <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Feature 3 */}
              <div className="flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-7 md:col-span-2 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <div>
                  <Share2 className="h-6 w-6 text-blue-700 dark:text-blue-400" />
                  <h3 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                    03. Social Media Content Creator
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                    20 platform-tuned tools for Facebook, Instagram carousels, LinkedIn, X threads, TikTok hooks, and multi-week content calendars.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(firebaseUser ? '/social-media' : '/register')}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400"
                >
                  Open Social Tools <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Feature 4 - Video Studio */}
              <div className="overflow-hidden rounded-2xl border border-blue-300 bg-[#D6E6FF] md:col-span-4 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <div className="grid h-full md:grid-cols-2">
                  <div className="min-h-[220px] bg-[#07142E]">
                    <img
                      src="/src/assets/images/feature_video_studio_1797487616606.jpg"
                      alt="Video script production studio"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-7">
                    <div>
                      <Film className="h-6 w-6 text-sky-700 dark:text-sky-400" />
                      <h3 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                        04. AI Video Script Generator
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                        Structured scene-by-scene scripts with camera directions, character cues, dialogue, voiceover, sound effects, and AI video prompts for YouTube, Reels, TikTok, and UGC.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(firebaseUser ? '/video-studio' : '/register')}
                      className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400"
                    >
                      Open Video Studio <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Feature 5 */}
              <div className="flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-7 md:col-span-3 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <div>
                  <Megaphone className="h-6 w-6 text-blue-700 dark:text-blue-400" />
                  <h3 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                    05. Digital Marketing & Business Assistant
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                    AIDA & PAS frameworks, Meta & Google Ad copy, buyer personas, SWOT analyses, resumes, and client proposals built for agencies and entrepreneurs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(firebaseUser ? '/marketing' : '/register')}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400"
                >
                  Open Marketing Studio <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Feature 6 */}
              <div className="flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-7 md:col-span-3 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <div>
                  <Terminal className="h-6 w-6 text-sky-700 dark:text-sky-400" />
                  <h3 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
                    06. AI Productivity & Prompt Studio
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                    Multilingual translation across English, Bengali, and Arabic, research synthesis, meeting summaries, and a dedicated Prompt Architect for Gemini, ChatGPT, and Claude.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(firebaseUser ? '/prompt-generator' : '/register')}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400"
                >
                  Open Prompt Studio <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">
              Workflow
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
              From blank brief to published deliverable in four steps
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Choose Your AI Tool',
                desc: 'Pick from 119+ tools across writing, SEO, social media, marketing, business, productivity, and video scripts.',
              },
              {
                step: '02',
                title: 'Enter Your Information',
                desc: 'Provide your topic, target audience, keywords, tone of voice, and language (English, Bengali, or Arabic).',
              },
              {
                step: '03',
                title: 'Generate and Edit Content',
                desc: 'Review the AI output in an editable rich workspace with instant rewrite, expand, shorten, and translate actions.',
              },
              {
                step: '04',
                title: 'Save or Download Your Content',
                desc: 'Store drafts in your cloud document library, save custom templates, or export to TXT, Markdown, DOCX, or PDF.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
              >
                <p className="font-mono text-sm font-semibold text-blue-800 dark:text-sky-400 tabular-nums">
                  Step {item.step}
                </p>
                <h3 className="mt-3 font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#1E3F78] dark:text-blue-200">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Popular AI Tools */}
        <section id="popular-tools" className="border-t border-blue-300 bg-[#C7DEFF] py-20 dark:border-[#1B3568] dark:bg-[#081633]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">
                  Popular AI Tools
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
                  Ready-to-run workflows used daily by writers & marketers
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(firebaseUser ? '/tools' : '/register')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400 whitespace-nowrap shrink-0"
              >
                Browse all {ALL_AI_TOOLS.length} tools <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {POPULAR_TOOLS.slice(0, 9).map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigate(firebaseUser ? '/tools' : '/register')}
                  className="group flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 text-left hover:border-blue-600 hover:bg-[#E2EEFF] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:hover:border-sky-400 dark:hover:bg-[#102652] transition-colors"
                >
                  <div>
                    <p className="text-xs font-medium text-[#1E3F78] dark:text-blue-300">
                      {tool.category}
                    </p>
                    <h3 className="mt-2 font-display text-lg font-bold text-[#05132E] group-hover:text-blue-700 dark:text-sky-50 dark:group-hover:text-sky-300">
                      {tool.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                      {tool.shortDescription}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-800 dark:text-sky-400">
                    Open tool <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose It's Rubay Content Writer + Proof */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-semibold text-blue-800 dark:text-sky-400">
                Why Choose It&apos;s Rubay Content Writer?
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50 text-balance">
                Built for multilingual clarity, speed, and unrestricted execution
              </h2>

              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <div className="border-t border-blue-300 pt-4 dark:border-[#1B3568]">
                  <Globe className="h-5 w-5 text-blue-700 dark:text-sky-400" />
                  <h3 className="mt-3 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                    Native English, Bengali & Arabic
                  </h3>
                  <p className="mt-1.5 text-sm text-[#1E3F78] dark:text-blue-200">
                    Craft natural copy in Bangla (বাংলা), Arabic (العربية), and English without awkward machine-translated stiffness.
                  </p>
                </div>
                <div className="border-t border-blue-300 pt-4 dark:border-[#1B3568]">
                  <Layers className="h-5 w-5 text-sky-700 dark:text-sky-400" />
                  <h3 className="mt-3 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                    No Credits, No Tool Locks
                  </h3>
                  <p className="mt-1.5 text-sm text-[#1E3F78] dark:text-blue-200">
                    Every signed-in member accesses all writing, SEO, marketing, prompt, and video tools openly without paywalls.
                  </p>
                </div>
                <div className="border-t border-blue-300 pt-4 dark:border-[#1B3568]">
                  <FileText className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                  <h3 className="mt-3 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                    Cloud Documents & Multi-Format Export
                  </h3>
                  <p className="mt-1.5 text-sm text-[#1E3F78] dark:text-blue-200">
                    Organize saved articles, build reusable templates, and download clean TXT, Markdown, DOCX, or PDF deliverables.
                  </p>
                </div>
                <div className="border-t border-blue-300 pt-4 dark:border-[#1B3568]">
                  <Search className="h-5 w-5 text-sky-700 dark:text-sky-400" />
                  <h3 className="mt-3 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                    Honest SEO & Editorial Standards
                  </h3>
                  <p className="mt-1.5 text-sm text-[#1E3F78] dark:text-blue-200">
                    Clear separation between AI strategic suggestions and live search analytics so client deliverables stay trustworthy.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
                <p className="text-base leading-relaxed text-[#061634] dark:text-sky-100">
                  “Before standardizing on It&apos;s Rubay Content Writer, our team spent three hours per client brief juggling separate SEO outlines, Bengali social captions, and video scripts. Now our writers move from brief to client-ready DOCX export in under 25 minutes.”
                </p>
                <div className="mt-6 flex items-center gap-4 border-t border-blue-300 pt-6 dark:border-[#1B3568]">
                  <img
                    src="/src/assets/images/avatar_batch_member_1797487616755.jpg"
                    alt="Nusrat Jahan, Content Strategist"
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#05132E] dark:text-sky-50">Nusrat Jahan</p>
                    <p className="text-xs text-[#1E3F78] dark:text-blue-300">
                      Senior Content Strategist · Rubay Digital Collective
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-blue-300 bg-[#C7DEFF] py-20 dark:border-[#1B3568] dark:bg-[#081633]">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 divide-y divide-blue-300 border-y border-blue-300 dark:divide-[#1B3568] dark:border-[#1B3568]">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left"
                    >
                      <span className="font-display text-base font-semibold text-[#05132E] dark:text-sky-50">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-blue-800 dark:text-blue-300 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA & Contact Info */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-gradient-to-br from-blue-900 via-blue-700 to-sky-600 p-8 text-sky-50 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-balance">
                Ready to write faster in English, বাংলা, and العربية?
              </h2>
              <p className="mt-3 text-base text-sky-100">
                Sign in with Google or register your account to access all 119+ tools, Video Studio, Prompt Architect, and Cloud Document Management.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(primaryRoute)}
                className="rounded-xl bg-[#061634] px-6 py-3 text-sm font-semibold text-sky-100 hover:bg-[#0B224D] transition-colors whitespace-nowrap shrink-0"
              >
                {firebaseUser ? 'Open Workspace' : 'Create Free Account'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="rounded-xl border border-sky-200/40 bg-blue-800/40 px-6 py-3 text-sm font-semibold text-sky-50 hover:bg-blue-800/70 transition-colors whitespace-nowrap shrink-0"
              >
                Contact Support
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
