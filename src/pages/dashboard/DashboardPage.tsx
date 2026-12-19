import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  Film,
  ListPlus,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALL_AI_TOOLS, POPULAR_TOOLS, QUICK_ACCESS_TOOLS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import {
  listGenerationHistory,
  listUserDocuments,
} from '../../services/firebase/firestoreService';
import type {
  AIToolDefinition,
  AppRoute,
  ContentDocument,
  GenerationHistoryItem,
} from '../../types';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectTool: (tool: AIToolDefinition) => void;
}

export function DashboardPage({ onNavigate, onSelectTool }: DashboardPageProps) {
  const { firebaseUser, profile, platformSettings } = useAuth();
  const [documents, setDocuments] = useState<ContentDocument[]>([]);
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) {
      setLoading(false);
      return;
    }
    let mounted = true;
    Promise.all([
      listUserDocuments(firebaseUser.uid).catch(() => []),
      listGenerationHistory(firebaseUser.uid).catch(() => []),
    ])
      .then(([docs, hist]) => {
        if (!mounted) return;
        setDocuments(docs);
        setHistory(hist);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  const disabledSet = useMemo(
    () => new Set(platformSettings.disabledToolIds || []),
    [platformSettings.disabledToolIds]
  );

  const availableToolsCount = useMemo(() => {
    const custom = platformSettings.customTools?.length || 0;
    return ALL_AI_TOOLS.filter((t) => !disabledSet.has(t.id)).length + custom;
  }, [disabledSet, platformSettings.customTools]);

  const chartData = useMemo(() => {
    const counts = new Map<string, number>();
    history.forEach((item) => {
      counts.set(item.category, (counts.get(item.category) || 0) + 1);
    });
    const categories = [
      'AI Writing',
      'SEO Tools',
      'Social Media',
      'Digital Marketing',
      'Business Tools',
      'Productivity',
    ];
    return categories.map((cat) => ({
      category: cat.replace(' Tools', ''),
      generations: counts.get(cat) || 0,
    }));
  }, [history]);

  const recentToolNames = useMemo(() => {
    const seen = new Set<string>();
    const list: AIToolDefinition[] = [];
    for (const h of history) {
      if (seen.has(h.toolId)) continue;
      const found = ALL_AI_TOOLS.find((t) => t.id === h.toolId);
      if (found) {
        seen.add(h.toolId);
        list.push(found);
      }
      if (list.length >= 6) break;
    }
    return list;
  }, [history]);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 sm:flex-row sm:items-center dark:border-[#1B3568] dark:bg-[#0B1C3E]">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            It&apos;s Rubay Content Writer
          </h1>
          <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
            Hello, {profile?.displayName || firebaseUser?.displayName || 'Writer'} · Create Smarter. Write Better. Grow with AI.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/tools')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
          >
            Browse All AI Tools
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/bulk-queue')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-4 py-2.5 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269] whitespace-nowrap"
          >
            <ListPlus className="h-3.5 w-3.5" />
            Bulk Queue
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/video-studio')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-4 py-2.5 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269] whitespace-nowrap"
          >
            <Film className="h-3.5 w-3.5" />
            Video Studio
          </button>
        </div>
      </div>

      {/* Dashboard Statistics (No subscription or credit stats) */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <p className="text-xs font-medium text-[#1E3F78] dark:text-blue-300">
            Total Generated Content
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
            {loading ? '—' : history.length}
          </p>
          <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
            Logged AI tool generations
          </p>
        </div>

        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <p className="text-xs font-medium text-[#1E3F78] dark:text-blue-300">
            Total Saved Documents
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
            {loading ? '—' : documents.length}
          </p>
          <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
            Stored in your cloud library
          </p>
        </div>

        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <p className="text-xs font-medium text-[#1E3F78] dark:text-blue-300">
            Available AI Tools
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#05132E] dark:text-sky-50">
            {availableToolsCount}
          </p>
          <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
            Full open access · English · বাংলা · العربية
          </p>
        </div>
      </div>

      {/* Quick Access Tools */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
            Quick Access Tools
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/tools')}
            className="text-xs font-semibold text-blue-800 hover:underline dark:text-sky-400"
          >
            View all tools
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_ACCESS_TOOLS.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                if (tool.id === 'quick-prompt-generator') {
                  onNavigate('/prompt-generator');
                } else {
                  onSelectTool(tool);
                }
              }}
              className="flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-4 text-left hover:border-blue-600 hover:bg-[#E2EEFF] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:hover:border-sky-400 dark:hover:bg-[#102652] transition-colors"
            >
              <div>
                <p className="text-xs text-[#1E3F78] dark:text-blue-300">{tool.category}</p>
                <p className="mt-1.5 font-display text-sm font-bold text-[#05132E] dark:text-sky-50">
                  {tool.name}
                </p>
              </div>
              <span className="mt-3 text-xs font-semibold text-blue-800 dark:text-sky-400">
                Launch
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Activity Overview Chart + Recent Documents */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 lg:col-span-7 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
            Activity Overview
          </h2>
          <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
            Recent AI generations grouped by studio category
          </p>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3B82F6" strokeOpacity={0.22} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#3B82F6' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#3B82F6' }} />
                <Tooltip />
                <Bar dataKey="generations" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 lg:col-span-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
              Recent Documents
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/history')}
              className="text-xs font-semibold text-blue-800 hover:underline dark:text-sky-400"
            >
              Manage all
            </button>
          </div>

          {documents.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-blue-400 bg-[#C4DCFF]/60 p-6 text-center dark:border-[#24447E] dark:bg-[#081533]">
              <FileText className="mx-auto h-7 w-7 text-blue-700 dark:text-sky-400" />
              <p className="mt-2 text-sm font-medium text-[#05132E] dark:text-sky-100">
                No saved documents yet
              </p>
              <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
                Generate content with any AI tool and save it to build your library.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/writing')}
                className="mt-4 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600"
              >
                Create First Draft
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-blue-300 dark:divide-[#1B3568]">
              {documents.slice(0, 5).map((docItem) => (
                <button
                  key={docItem.id}
                  type="button"
                  onClick={() => onNavigate('/history')}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-[#C4DCFF]/60 dark:hover:bg-[#102652] rounded-lg px-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#05132E] dark:text-sky-50">
                      {docItem.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#1E3F78] dark:text-blue-300">
                      {docItem.toolName} · {docItem.language} · <span className="tabular-nums">{docItem.wordCount} words</span>
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-blue-700 dark:text-sky-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Used & Quick Start */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
            Recently Used Tools
          </h2>
          {recentToolNames.length === 0 ? (
            <p className="mt-3 text-sm text-[#1E3F78] dark:text-blue-300">
              Your most recently used generators will appear here once you run your first tool.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {recentToolNames.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTool(t)}
                  className="rounded-xl border border-blue-300 bg-[#E2EEFF] p-3.5 text-left hover:border-blue-600 dark:border-[#24447E] dark:bg-[#102652] dark:hover:border-sky-400"
                >
                  <p className="text-xs text-[#1E3F78] dark:text-blue-300">{t.category}</p>
                  <p className="mt-1 text-sm font-semibold text-[#05132E] dark:text-sky-50">
                    {t.name}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
            Quick Start Shortcuts
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigate('/prompt-generator')}
              className="flex items-start gap-3 rounded-xl border border-blue-300 bg-[#E2EEFF] p-4 text-left hover:border-blue-600 dark:border-[#24447E] dark:bg-[#102652] dark:hover:border-sky-400"
            >
              <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
              <div>
                <p className="text-sm font-semibold text-[#05132E] dark:text-sky-50">Prompt Generator</p>
                <p className="mt-0.5 text-xs text-[#1E3F78] dark:text-blue-300">
                  Craft prompts for Gemini, ChatGPT & Claude
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/video-studio')}
              className="flex items-start gap-3 rounded-xl border border-blue-300 bg-[#E2EEFF] p-4 text-left hover:border-sky-600 dark:border-[#24447E] dark:bg-[#102652] dark:hover:border-sky-400"
            >
              <Film className="mt-0.5 h-5 w-5 shrink-0 text-sky-700 dark:text-sky-400" />
              <div>
                <p className="text-sm font-semibold text-[#05132E] dark:text-sky-50">Video Script Studio</p>
                <p className="mt-0.5 text-xs text-[#1E3F78] dark:text-blue-300">
                  Scene-by-scene scripts & camera prompts
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/templates')}
              className="flex items-start gap-3 rounded-xl border border-blue-300 bg-[#E2EEFF] p-4 text-left hover:border-blue-600 dark:border-[#24447E] dark:bg-[#102652] dark:hover:border-sky-400"
            >
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
              <div>
                <p className="text-sm font-semibold text-[#05132E] dark:text-sky-50">Template Library</p>
                <p className="mt-0.5 text-xs text-[#1E3F78] dark:text-blue-300">
                  Start from curated content frameworks
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onSelectTool(POPULAR_TOOLS[0])}
              className="flex items-start gap-3 rounded-xl border border-blue-300 bg-[#E2EEFF] p-4 text-left hover:border-sky-600 dark:border-[#24447E] dark:bg-[#102652] dark:hover:border-sky-400"
            >
              <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-sky-700 dark:text-sky-400" />
              <div>
                <p className="text-sm font-semibold text-[#05132E] dark:text-sky-50">Write a Blog Post</p>
                <p className="mt-0.5 text-xs text-[#1E3F78] dark:text-blue-300">
                  Structured articles in 3 languages
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
