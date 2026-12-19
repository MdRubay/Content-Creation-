import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  analyzeDocumentStructure,
  FormattedDocumentView,
} from '../../components/common/FormattedDocumentView';
import { TONE_OPTIONS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createDocument,
  logErrorToFirestore,
  logGenerationHistory,
} from '../../services/firebase/firestoreService';
import { callGenerateApi } from '../../services/gemini/client';
import type {
  AppLanguage,
  BulkQueueContentKind,
  BulkQueueItem,
  ContentLength,
} from '../../types';
import { exportContentFile, type ExportFormat } from '../../utils/exportDocument';

interface KindConfig {
  id: BulkQueueContentKind;
  label: string;
  group: 'SEO Outlines' | 'Social Posts';
  toolId: string;
  toolName: string;
  category: string;
  seoContentType: string;
  defaultLength: ContentLength;
  instructions: string;
}

const KIND_CONFIGS: Record<BulkQueueContentKind, KindConfig> = {
  'seo-blog-outline': {
    id: 'seo-blog-outline',
    label: 'SEO Blog Outline',
    group: 'SEO Outlines',
    toolId: 'seo-blog-outline',
    toolName: 'SEO Blog Outline Generator',
    category: 'SEO Tools',
    seoContentType: 'On-Page SEO Article (Clean Editorial)',
    defaultLength: 'Medium',
    instructions:
      'Generate a structured Pure SEO Blog Outline ONLY (not a full prose essay). Provide: (1) Optimized `# H1` Article Title, (2) Search Intent & Target Reader alignment in 2 lines, (3) Complete `## H2` and `### H3` hierarchical section outline with concise bullet talking points, target semantic terms per section, and recommended internal link anchors. Zero fluff or irrelevant extras.',
  },
  'seo-pillar-outline': {
    id: 'seo-pillar-outline',
    label: 'SEO Pillar & Cluster Outline',
    group: 'SEO Outlines',
    toolId: 'seo-pillar-outline',
    toolName: 'SEO Pillar & Cluster Architect',
    category: 'SEO Tools',
    seoContentType: 'Topic Cluster & Internal Linking Blueprint',
    defaultLength: 'Long',
    instructions:
      'Generate a deep Pure SEO Pillar & Topic Cluster Outline: `# Pillar H1 Title`, Core Hub `## H2` / `### H3` Architecture with key subtopics per chapter, plus a clean Spoke/Cluster Article Matrix Table (Spoke Title, Search Intent, Semantic Angle, Internal Anchor). Keep strictly focused on the exact topic.',
  },
  'social-linkedin': {
    id: 'social-linkedin',
    label: 'LinkedIn Post',
    group: 'Social Posts',
    toolId: 'linkedin-post-generator',
    toolName: 'LinkedIn Authority Post Writer',
    category: 'Social Media',
    seoContentType: 'On-Page SEO Article (Clean Editorial)',
    defaultLength: 'Short',
    instructions:
      'Write a ready-to-publish LinkedIn post: crisp scroll-stopping opening hook (1–2 lines), scannable high-value insights with clean line spacing, clear takeaway, and an engaging question CTA plus 3–5 relevant niche hashtags. Output the post cleanly without extra meta commentary.',
  },
  'social-instagram': {
    id: 'social-instagram',
    label: 'Instagram Post',
    group: 'Social Posts',
    toolId: 'instagram-caption-writer',
    toolName: 'Instagram Caption Writer',
    category: 'Social Media',
    seoContentType: 'On-Page SEO Article (Clean Editorial)',
    defaultLength: 'Short',
    instructions:
      'Write a crisp, ready-to-publish Instagram caption: punchy first-line hook, concise value story or actionable carousel points, save/share CTA, and a focused group of 8–12 niche hashtags. Include a 1-line visual/carousel slide suggestion at top.',
  },
  'social-facebook': {
    id: 'social-facebook',
    label: 'Facebook Post',
    group: 'Social Posts',
    toolId: 'facebook-post-writer',
    toolName: 'Facebook Engagement Post Writer',
    category: 'Social Media',
    seoContentType: 'On-Page SEO Article (Clean Editorial)',
    defaultLength: 'Short',
    instructions:
      'Write an engaging, conversational Facebook post optimized for comments and shares: clear hook, relatable problem-solution breakdown, natural prompt for reader discussion, and 3–5 targeted hashtags. No generic filler.',
  },
  'social-x-thread': {
    id: 'social-x-thread',
    label: 'X (Twitter) Thread',
    group: 'Social Posts',
    toolId: 'twitter-thread-writer',
    toolName: 'X Thread Architect',
    category: 'Social Media',
    seoContentType: 'On-Page SEO Article (Clean Editorial)',
    defaultLength: 'Short',
    instructions:
      'Write a sharp 6–8 post X (Twitter) thread formatted cleanly as numbered posts (`1/`, `2/`, etc.): Post 1 must be a compelling hook, middle posts deliver specific insights/steps under 260 characters each, and the final post summarizes with a clear CTA.',
  },
};

const ALL_KINDS = Object.values(KIND_CONFIGS);

function makeItemId(): string {
  return `bq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const STORAGE_PREFIX = 'rubay_bulk_queue_v1_';

export function BulkQueuePage() {
  const { firebaseUser, profile, preferences, platformSettings } = useAuth();
  const { showToast } = useToast();

  const defaultLang: AppLanguage =
    preferences?.preferredLanguage || profile?.preferredLanguage || 'English';
  const defaultTone: string =
    preferences?.defaultTone || profile?.defaultTone || 'Professional';

  const storageKey = `${STORAGE_PREFIX}${firebaseUser?.uid || 'guest'}`;

  const [queue, setQueue] = useState<BulkQueueItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as BulkQueueItem[];
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item) =>
        item.status === 'running' ? { ...item, status: 'queued' } : item
      );
    } catch {
      return [];
    }
  });

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');

  // Batch Builder Form State
  const [topicsText, setTopicsText] = useState('');
  const [sharedKeywords, setSharedKeywords] = useState('');
  const [batchLanguage, setBatchLanguage] = useState<AppLanguage>(defaultLang);
  const [batchTone, setBatchTone] = useState<string>(defaultTone);
  const [selectedKinds, setSelectedKinds] = useState<BulkQueueContentKind[]>([
    'seo-blog-outline',
    'social-linkedin',
  ]);

  // Runner Control State
  const [isRunning, setIsRunning] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [savingSingleId, setSavingSingleId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const stopRequestedRef = useRef(false);
  const queueRef = useRef<BulkQueueItem[]>(queue);

  useEffect(() => {
    queueRef.current = queue;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(queue.slice(0, 60)));
    } catch {
      // Ignore storage quota issues for large batches
    }
  }, [queue, storageKey]);

  useEffect(() => {
    if (!selectedItemId && queue.length > 0) {
      setSelectedItemId(queue[0].id);
    } else if (selectedItemId && !queue.some((i) => i.id === selectedItemId)) {
      setSelectedItemId(queue[0]?.id || null);
    }
  }, [queue, selectedItemId]);

  const counts = useMemo(() => {
    let queued = 0;
    let running = 0;
    let completed = 0;
    let failed = 0;
    for (const item of queue) {
      if (item.status === 'queued') queued++;
      else if (item.status === 'running') running++;
      else if (item.status === 'completed') completed++;
      else if (item.status === 'failed') failed++;
    }
    const total = queue.length;
    const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, queued, running, completed, failed, progressPct };
  }, [queue]);

  const selectedItem = useMemo(
    () => queue.find((item) => item.id === selectedItemId) || null,
    [queue, selectedItemId]
  );

  const selectedStats = useMemo(
    () => analyzeDocumentStructure(selectedItem?.output || ''),
    [selectedItem?.output]
  );

  const toggleKind = (kind: BulkQueueContentKind) => {
    setSelectedKinds((prev) =>
      prev.includes(kind)
        ? prev.length > 1
          ? prev.filter((k) => k !== kind)
          : prev
        : [...prev, kind]
    );
  };

  const handleLoadSampleBatch = () => {
    setTopicsText(
      [
        'Technical SEO Audit Checklist for SaaS Websites',
        'AI Content Workflows for Digital Marketing Teams',
        'Core Web Vitals Optimization for High-Traffic Blogs',
      ].join('\n')
    );
    setSharedKeywords('technical SEO, content architecture, organic growth');
    setSelectedKinds(['seo-blog-outline', 'social-linkedin', 'social-x-thread']);
  };

  const handleAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = topicsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      showToast('Topics required', 'error', 'Enter at least one topic (one per line).');
      return;
    }

    if (selectedKinds.length === 0) {
      showToast('Select content types', 'error', 'Choose at least one outline or social post type.');
      return;
    }

    const newItems: BulkQueueItem[] = [];
    for (const topic of lines) {
      for (const kind of selectedKinds) {
        const cfg = KIND_CONFIGS[kind];
        newItems.push({
          id: makeItemId(),
          topic,
          kind,
          keywords: sharedKeywords.trim(),
          language: batchLanguage,
          tone: batchTone,
          length: cfg.defaultLength,
          status: 'queued',
          output: '',
        });
      }
    }

    setQueue((prev) => [...prev, ...newItems]);
    if (!selectedItemId && newItems[0]) {
      setSelectedItemId(newItems[0].id);
    }
    setTopicsText('');
    showToast(
      `Added ${newItems.length} item${newItems.length > 1 ? 's' : ''} to queue`,
      'success',
      `${lines.length} topic${lines.length > 1 ? 's' : ''} across ${selectedKinds.length} format${selectedKinds.length > 1 ? 's' : ''}.`
    );
  };

  const handleAddSingleBlank = () => {
    const item: BulkQueueItem = {
      id: makeItemId(),
      topic: 'New SEO Topic or Campaign Angle',
      kind: 'seo-blog-outline',
      keywords: sharedKeywords.trim(),
      language: batchLanguage,
      tone: batchTone,
      length: 'Medium',
      status: 'queued',
      output: '',
    };
    setQueue((prev) => [...prev, item]);
    setSelectedItemId(item.id);
  };

  const updateItemField = (id: string, patch: Partial<BulkQueueItem>) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const runSingleGeneration = async (item: BulkQueueItem): Promise<void> => {
    const cfg = KIND_CONFIGS[item.kind];
    updateItemField(item.id, { status: 'running', error: undefined });

    try {
      const res = await callGenerateApi({
        toolId: cfg.toolId,
        toolName: cfg.toolName,
        category: cfg.category,
        topic: item.topic.trim(),
        keywords: item.keywords.trim() || undefined,
        language: item.language,
        tone: item.tone,
        length: item.length,
        variations: 1,
        additionalInstructions: cfg.instructions,
        extraFields: {
          seoContentType: cfg.seoContentType,
          strictFocus: 'true',
          includeSeoMeta: 'false',
          includeTables: item.kind === 'seo-pillar-outline' ? 'true' : 'false',
          includeFaq: 'false',
        },
        model: platformSettings.defaultModel,
      });

      const wordCount = res.content.split(/\s+/).filter(Boolean).length;
      updateItemField(item.id, {
        status: 'completed',
        output: res.content,
        model: res.model,
        wordCount,
        error: undefined,
      });
      setSelectedItemId((curr) => curr || item.id);

      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        void logGenerationHistory({
          userId: firebaseUser.uid,
          toolId: cfg.toolId,
          toolName: `Bulk Queue: ${cfg.label}`,
          category: cfg.category,
          language: item.language,
          promptSummary: item.topic.trim().slice(0, 350),
          outputPreview: res.content.slice(0, 500),
          wordCount,
        }).catch(() => {});
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Generation failed.';
      updateItemField(item.id, {
        status: 'failed',
        error: message,
      });
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        void logErrorToFirestore({
          userId: firebaseUser.uid,
          toolId: cfg.toolId,
          errorMessage: message,
        }).catch(() => {});
      }
    }
  };

  const handleRunQueue = async (onlyIds?: string[]) => {
    if (isRunning) return;
    stopRequestedRef.current = false;
    setIsRunning(true);

    let processed = 0;
    try {
      while (!stopRequestedRef.current) {
        const nextItem = queueRef.current.find((item) => {
          if (onlyIds && !onlyIds.includes(item.id)) return false;
          return item.status === 'queued';
        });
        if (!nextItem) break;

        setSelectedItemId(nextItem.id);
        await runSingleGeneration(nextItem);
        processed++;

        if (!stopRequestedRef.current) {
          await new Promise((r) => window.setTimeout(r, 450));
        }
      }

      if (stopRequestedRef.current) {
        showToast('Queue paused', 'info', `Paused safely after completing ${processed} item(s).`);
      } else if (processed > 0) {
        showToast('Bulk queue finished', 'success', `Processed ${processed} content item(s).`);
      } else {
        showToast('No queued items', 'info', 'Add topics or click Retry Failed to run items.');
      }
    } finally {
      setIsRunning(false);
      stopRequestedRef.current = false;
    }
  };

  const handleStopQueue = () => {
    stopRequestedRef.current = true;
    showToast('Stopping after current item...', 'info');
  };

  const handleRetryFailed = () => {
    const failedIds = queue.filter((i) => i.status === 'failed').map((i) => i.id);
    if (failedIds.length === 0) return;
    setQueue((prev) =>
      prev.map((i) => (i.status === 'failed' ? { ...i, status: 'queued', error: undefined } : i))
    );
    window.setTimeout(() => {
      void handleRunQueue(failedIds);
    }, 60);
  };

  const handleRerunSingle = async (item: BulkQueueItem) => {
    if (isRunning) return;
    setIsRunning(true);
    try {
      setSelectedItemId(item.id);
      await runSingleGeneration(item);
      showToast('Item regenerated', 'success', KIND_CONFIGS[item.kind].label);
    } finally {
      setIsRunning(false);
    }
  };

  const handleClearCompleted = () => {
    setQueue((prev) => prev.filter((item) => item.status !== 'completed'));
  };

  const handleClearAll = () => {
    if (isRunning) return;
    setQueue([]);
    setSelectedItemId(null);
  };

  const handleCopyItem = async (item: BulkQueueItem) => {
    if (!item.output.trim()) return;
    await navigator.clipboard.writeText(item.output);
    setCopiedId(item.id);
    showToast('Copied to clipboard', 'success');
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const buildCompiledBundleMarkdown = (): string => {
    const completedItems = queue.filter((i) => i.status === 'completed' && i.output.trim());
    return completedItems
      .map((item, idx) => {
        const cfg = KIND_CONFIGS[item.kind];
        return [
          `# ${idx + 1}. ${item.topic} — ${cfg.label}`,
          `> **Format:** ${cfg.label} | **Language:** ${item.language} | **Tone:** ${item.tone}`,
          '',
          item.output.trim(),
        ].join('\n');
      })
      .join('\n\n---\n\n');
  };

  const handleCopyAllCompleted = async () => {
    const bundle = buildCompiledBundleMarkdown();
    if (!bundle) {
      showToast('No completed items', 'info', 'Run the queue first to copy generated outputs.');
      return;
    }
    await navigator.clipboard.writeText(bundle);
    setCopiedAll(true);
    showToast('Copied all completed outputs', 'success');
    window.setTimeout(() => setCopiedAll(false), 1800);
  };

  const handleExportSingle = async (item: BulkQueueItem, format: ExportFormat) => {
    if (!item.output.trim()) return;
    const cfg = KIND_CONFIGS[item.kind];
    await exportContentFile({
      title: `${item.topic} (${cfg.label})`,
      subtitle: `${cfg.label} · ${item.language} · It's Rubay Content Writer`,
      content: item.output,
      format,
    });
    showToast(`Exported ${format.toUpperCase()}`, 'success');
  };

  const handleExportBundle = async (format: ExportFormat) => {
    const bundle = buildCompiledBundleMarkdown();
    if (!bundle) {
      showToast('Nothing to export', 'info', 'Complete at least one queue item first.');
      return;
    }
    await exportContentFile({
      title: `Bulk SEO & Social Content Batch (${counts.completed} items)`,
      subtitle: `Generated by It's Rubay Content Writer Bulk Queue`,
      content: bundle,
      format,
    });
    showToast(`Exported full batch as ${format.toUpperCase()}`, 'success');
  };

  const handleSaveSingleToCloud = async (item: BulkQueueItem) => {
    if (!firebaseUser?.uid || !item.output.trim()) return;
    const cfg = KIND_CONFIGS[item.kind];
    setSavingSingleId(item.id);
    try {
      const createdDoc = await createDocument({
        userId: firebaseUser.uid,
        title: `${item.topic} (${cfg.label})`,
        content: item.output,
        toolId: cfg.toolId,
        toolName: cfg.toolName,
        category: cfg.category,
        language: item.language,
        tone: item.tone,
      });
      updateItemField(item.id, { savedDocId: createdDoc.id });
      showToast('Saved to Documents', 'success', 'Available in History & Documents.');
    } catch (error) {
      showToast('Save failed', 'error', error instanceof Error ? error.message : 'Error');
    } finally {
      setSavingSingleId(null);
    }
  };

  const handleSaveAllToCloud = async () => {
    if (!firebaseUser?.uid) return;
    const unsaved = queue.filter(
      (item) => item.status === 'completed' && item.output.trim() && !item.savedDocId
    );
    if (unsaved.length === 0) {
      showToast('All completed items already saved', 'info');
      return;
    }
    setSavingAll(true);
    let savedCount = 0;
    try {
      for (const item of unsaved) {
        const cfg = KIND_CONFIGS[item.kind];
        const createdDoc = await createDocument({
          userId: firebaseUser.uid,
          title: `${item.topic} (${cfg.label})`,
          content: item.output,
          toolId: cfg.toolId,
          toolName: cfg.toolName,
          category: cfg.category,
          language: item.language,
          tone: item.tone,
        });
        updateItemField(item.id, { savedDocId: createdDoc.id });
        savedCount++;
      }
      showToast(`Saved ${savedCount} document(s) to Cloud`, 'success');
    } catch (error) {
      showToast(
        `Saved ${savedCount} before error`,
        'error',
        error instanceof Error ? error.message : 'Save interrupted.'
      );
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            Bulk Content Generation Queue
          </h1>
          <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
            Queue multiple SEO blog outlines and platform-ready social posts in one batch, run automatically, inspect formatted outputs, and export everything together.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSampleBatch}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
        >
          <Sparkles className="h-3.5 w-3.5 text-blue-700 dark:text-sky-400" />
          Load Sample Campaign
        </button>
      </div>

      {/* Batch Composer */}
      <form
        onSubmit={handleAddBatch}
        className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 sm:p-6 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
      >
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <label
              htmlFor="bulk-topics"
              className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100"
            >
              Topics / Campaign Angles (1 per line) *
            </label>
            <textarea
              id="bulk-topics"
              rows={5}
              value={topicsText}
              onChange={(e) => setTopicsText(e.target.value)}
              placeholder={
                'Technical SEO Audit Checklist for SaaS\nPostgreSQL Indexing Best Practices\nAI Content Strategy for B2B Growth'
              }
              className="w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />

            <div>
              <label
                htmlFor="bulk-keywords"
                className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100"
              >
                Shared Target Keywords / Entities (Optional)
              </label>
              <input
                id="bulk-keywords"
                type="text"
                value={sharedKeywords}
                onChange={(e) => setSharedKeywords(e.target.value)}
                placeholder="e.g., topical authority, internal linking, organic CTR"
                className="mt-1 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Select Content Formats to Spawn per Topic ({selectedKinds.length} selected)
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {ALL_KINDS.map((cfg) => {
                  const active = selectedKinds.includes(cfg.id);
                  return (
                    <button
                      key={cfg.id}
                      type="button"
                      onClick={() => toggleKind(cfg.id)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-blue-700 bg-blue-700 text-sky-50 dark:border-sky-400 dark:bg-blue-600'
                          : 'border-blue-300 bg-[#E2EEFF] text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-100 dark:hover:bg-[#102652]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{cfg.label}</p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            active ? 'text-sky-100' : 'text-[#1E3F78] dark:text-blue-300'
                          }`}
                        >
                          {cfg.group}
                        </p>
                      </div>
                      <div
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          active
                            ? 'border-sky-100 bg-sky-50 text-blue-700'
                            : 'border-blue-400 dark:border-[#2D4F8E]'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="bulk-language"
                  className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100"
                >
                  Batch Output Language
                </label>
                <select
                  id="bulk-language"
                  value={batchLanguage}
                  onChange={(e) => setBatchLanguage(e.target.value as AppLanguage)}
                  className="mt-1 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                >
                  <option value="English">English</option>
                  <option value="Bengali">Bengali (বাংলা)</option>
                  <option value="Arabic">Arabic (العربية)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="bulk-tone"
                  className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100"
                >
                  Batch Tone of Voice
                </label>
                <select
                  id="bulk-tone"
                  value={batchTone}
                  onChange={(e) => setBatchTone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                >
                  {TONE_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Plus className="h-4 w-4" />
                Add Batch to Queue
              </button>

              <button
                type="button"
                onClick={handleAddSingleBlank}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-4 py-2.5 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Single Row
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Queue Controls & Progress Bar */}
      <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-4 sm:p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold tabular-nums">
            <span className="text-[#05132E] dark:text-sky-50">
              Total: {counts.total}
            </span>
            <span className="text-blue-800 dark:text-sky-300">
              Queued: {counts.queued}
            </span>
            {counts.running > 0 && (
              <span className="text-amber-700 dark:text-amber-300">
                Generating: {counts.running}
              </span>
            )}
            <span className="text-emerald-700 dark:text-emerald-400">
              Completed: {counts.completed}
            </span>
            {counts.failed > 0 && (
              <span className="text-rose-700 dark:text-rose-400">
                Failed: {counts.failed}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isRunning ? (
              <button
                type="button"
                disabled={counts.queued === 0}
                onClick={() => void handleRunQueue()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Play className="h-3.5 w-3.5" />
                Run Queue ({counts.queued})
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopQueue}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-amber-700"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause Queue
              </button>
            )}

            {counts.failed > 0 && !isRunning && (
              <button
                type="button"
                onClick={handleRetryFailed}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400 bg-rose-100/80 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-200 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry Failed ({counts.failed})
              </button>
            )}

            <button
              type="button"
              disabled={counts.completed === 0 || savingAll}
              onClick={() => void handleSaveAllToCloud()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] disabled:opacity-50 dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
            >
              {savingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookmarkCheck className="h-3.5 w-3.5" />
              )}
              Save All Completed
            </button>

            <button
              type="button"
              disabled={counts.completed === 0}
              onClick={() => void handleCopyAllCompleted()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] disabled:opacity-50 dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
            >
              {copiedAll ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedAll ? 'Copied Bundle' : 'Copy Bundle'}
            </button>

            <div className="flex items-center gap-1 rounded-xl border border-blue-400 bg-[#E2EEFF] px-2 py-1 dark:border-[#24447E] dark:bg-[#102652]">
              <Download className="h-3.5 w-3.5 text-[#1E3F78] dark:text-blue-300" />
              {(['md', 'docx', 'pdf'] as ExportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  disabled={counts.completed === 0}
                  onClick={() => void handleExportBundle(fmt)}
                  className="rounded px-1.5 py-0.5 text-[11px] font-bold uppercase text-[#061634] hover:bg-[#C4DCFF] disabled:opacity-40 dark:text-sky-100 dark:hover:bg-[#163269]"
                >
                  {fmt}
                </button>
              ))}
            </div>

            {counts.completed > 0 && !isRunning && (
              <button
                type="button"
                onClick={handleClearCompleted}
                className="rounded-xl px-3 py-2 text-xs font-medium text-[#1E3F78] hover:bg-[#C4DCFF] dark:text-blue-300 dark:hover:bg-[#102652]"
              >
                Clear Completed
              </button>
            )}

            {counts.total > 0 && !isRunning && (
              <button
                type="button"
                onClick={handleClearAll}
                className="rounded-xl px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100/70 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                Clear Queue
              </button>
            )}
          </div>
        </div>

        {counts.total > 0 && (
          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#B2D0FF] dark:bg-[#081533]">
              <div
                className="h-full bg-blue-700 transition-all duration-300 dark:bg-sky-400"
                style={{ width: `${counts.progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Queue Items + Live Output Studio */}
      {queue.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-blue-400 bg-[#D6E6FF] p-12 text-center dark:border-[#24447E] dark:bg-[#0B1C3E]">
          <Layers className="mx-auto h-10 w-10 text-blue-700 dark:text-sky-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
            Your Generation Queue Is Empty
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#1E3F78] dark:text-blue-200">
            Paste one or more topics above, pick SEO Blog Outlines and/or Social Posts, and click Add Batch to Queue to generate an entire campaign at once.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Queue List */}
          <div className="space-y-2.5 lg:col-span-5">
            {queue.map((item, idx) => {
              const cfg = KIND_CONFIGS[item.kind];
              const isSelected = item.id === selectedItemId;

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItemId(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedItemId(item.id);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-blue-700 bg-[#C4DCFF] dark:border-sky-400 dark:bg-[#102652]'
                      : 'border-blue-300 bg-[#D6E6FF] hover:bg-[#CBE0FF] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:hover:bg-[#0E224A]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg bg-[#A9CAFD] px-1.5 text-[11px] font-bold text-[#05132E] tabular-nums dark:bg-[#081533] dark:text-sky-200">
                        {idx + 1}
                      </span>
                      <span className="rounded-lg bg-[#E2EEFF] px-2 py-0.5 text-[11px] font-semibold text-blue-800 dark:bg-[#081533] dark:text-sky-300">
                        {cfg.label}
                      </span>
                      <span className="text-[11px] text-[#1E3F78] dark:text-blue-300">
                        {item.language}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.status === 'queued' && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E2EEFF] px-2 py-0.5 text-[11px] font-semibold text-[#1E3F78] dark:bg-[#081533] dark:text-blue-200">
                          <Clock className="h-3 w-3" />
                          Queued
                        </span>
                      )}
                      {item.status === 'running' && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2 py-0.5 text-[11px] font-semibold text-sky-50 dark:bg-blue-600">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Writing
                        </span>
                      )}
                      {item.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100/90 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {item.wordCount ? `${item.wordCount}w` : 'Done'}
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100/90 px-2 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                          <AlertCircle className="h-3 w-3" />
                          Failed
                        </span>
                      )}
                    </div>
                  </div>

                  {item.status === 'queued' || item.status === 'failed' ? (
                    <div
                      className="mt-2.5 space-y-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={item.topic}
                        onChange={(e) => updateItemField(item.id, { topic: e.target.value })}
                        aria-label="Queue item topic"
                        className="w-full rounded-lg border border-blue-400 bg-[#E2EEFF] px-2.5 py-1.5 text-xs font-semibold text-[#05132E] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={item.kind}
                          onChange={(e) => {
                            const nextKind = e.target.value as BulkQueueContentKind;
                            updateItemField(item.id, {
                              kind: nextKind,
                              length: KIND_CONFIGS[nextKind].defaultLength,
                            });
                          }}
                          aria-label="Content type"
                          className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-2 py-1 text-[11px] text-[#061634] focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-100"
                        >
                          {ALL_KINDS.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={item.language}
                          onChange={(e) =>
                            updateItemField(item.id, { language: e.target.value as AppLanguage })
                          }
                          aria-label="Item language"
                          className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-2 py-1 text-[11px] text-[#061634] focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-100"
                        >
                          <option value="English">English</option>
                          <option value="Bengali">বাংলা</option>
                          <option value="Arabic">العربية</option>
                        </select>

                        <div className="ml-auto flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isRunning}
                            onClick={() => void handleRerunSingle(item)}
                            title="Run this item now"
                            className="rounded-lg border border-blue-400 bg-[#E2EEFF] p-1.5 text-blue-800 hover:bg-[#B2D0FF] disabled:opacity-40 dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-300"
                          >
                            <Play className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={isRunning}
                            onClick={() => removeItem(item.id)}
                            title="Remove from queue"
                            className="rounded-lg border border-blue-300 bg-[#E2EEFF] p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-[#24447E] dark:bg-[#081533] dark:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      {item.error && (
                        <p className="text-[11px] text-rose-700 dark:text-rose-300">
                          {item.error}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[#05132E] dark:text-sky-50">
                        {item.topic}
                      </p>
                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => void handleRerunSingle(item)}
                          title="Regenerate this item"
                          className="rounded-lg p-1.5 text-[#1E3F78] hover:bg-[#B2D0FF] disabled:opacity-40 dark:text-blue-200 dark:hover:bg-[#163269]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => removeItem(item.id)}
                          title="Remove item"
                          className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-100/80 disabled:opacity-40 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Inspector & Formatted Output Viewer */}
          <div className="flex flex-col rounded-2xl border border-blue-300 bg-[#D6E6FF] lg:col-span-7 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
            {!selectedItem ? (
              <div className="flex min-h-[420px] items-center justify-center p-8 text-sm text-[#1E3F78] dark:text-blue-300">
                Select any item from the queue to inspect or edit its output.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-300 px-5 py-3.5 dark:border-[#1B3568]">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800 dark:text-sky-400">
                      {KIND_CONFIGS[selectedItem.kind].label} · {selectedItem.language}
                    </p>
                    <h2 className="truncate font-display text-sm font-bold text-[#05132E] dark:text-sky-50">
                      {selectedItem.topic}
                    </h2>
                  </div>

                  <div className="flex rounded-lg bg-[#A9CAFD] p-0.5 dark:bg-[#081633]">
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        viewMode === 'preview'
                          ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                          : 'text-[#0D244D] dark:text-blue-200'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Formatted
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('edit')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        viewMode === 'edit'
                          ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                          : 'text-[#0D244D] dark:text-blue-200'
                      }`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>
                </div>

                {selectedItem.output.trim() && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-blue-300 bg-[#CFE2FF] px-5 py-2 text-[11px] font-semibold text-[#1E3F78] tabular-nums dark:border-[#1B3568] dark:bg-[#0A193A] dark:text-blue-200">
                    <span>{selectedStats.words} words</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedStats.headingsCount} headings</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedStats.listItemsCount} structured points</span>
                    {selectedItem.savedDocId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Saved to Cloud
                        </span>
                      </>
                    )}
                  </div>
                )}

                <div className="flex-1 p-5 sm:p-6">
                  {selectedItem.status === 'running' ? (
                    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-blue-400 bg-[#C4DCFF]/60 p-8 text-center dark:border-[#24447E] dark:bg-[#081533]/70">
                      <Loader2 className="h-8 w-8 animate-spin text-blue-700 dark:text-sky-400" />
                      <p className="mt-3 text-sm font-semibold text-[#05132E] dark:text-sky-50">
                        Generating {KIND_CONFIGS[selectedItem.kind].label}...
                      </p>
                      <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
                        Topic: {selectedItem.topic}
                      </p>
                    </div>
                  ) : !selectedItem.output.trim() ? (
                    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-blue-400 bg-[#C4DCFF]/50 p-8 text-center dark:border-[#24447E] dark:bg-[#081533]/60">
                      <Clock className="h-8 w-8 text-blue-700 dark:text-sky-400" />
                      <p className="mt-3 text-sm font-semibold text-[#05132E] dark:text-sky-50">
                        {selectedItem.status === 'failed'
                          ? 'Generation Failed'
                          : 'Waiting in Queue'}
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-[#1E3F78] dark:text-blue-300">
                        {selectedItem.error ||
                          'Click Run Queue above to process all queued items automatically, or run just this row.'}
                      </p>
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => void handleRerunSingle(selectedItem)}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Generate This Item Now
                      </button>
                    </div>
                  ) : viewMode === 'preview' ? (
                    <FormattedDocumentView
                      content={selectedItem.output}
                      dir={selectedItem.language === 'Arabic' ? 'rtl' : 'ltr'}
                    />
                  ) : (
                    <textarea
                      dir={selectedItem.language === 'Arabic' ? 'rtl' : 'ltr'}
                      value={selectedItem.output}
                      onChange={(e) =>
                        updateItemField(selectedItem.id, {
                          output: e.target.value,
                          wordCount: e.target.value.split(/\s+/).filter(Boolean).length,
                        })
                      }
                      className="min-h-[380px] w-full resize-y rounded-xl border border-blue-400 bg-[#E2EEFF] p-4 font-mono text-xs leading-relaxed text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                    />
                  )}
                </div>

                {selectedItem.output.trim() && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-300 px-5 py-3.5 dark:border-[#1B3568]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyItem(selectedItem)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                      >
                        {copiedId === selectedItem.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === selectedItem.id ? 'Copied' : 'Copy Item'}
                      </button>

                      <button
                        type="button"
                        disabled={savingSingleId === selectedItem.id}
                        onClick={() => void handleSaveSingleToCloud(selectedItem)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingSingleId === selectedItem.id
                          ? 'Saving...'
                          : selectedItem.savedDocId
                            ? 'Save Copy'
                            : 'Save Document'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(['txt', 'md', 'docx', 'pdf'] as ExportFormat[]).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => void handleExportSingle(selectedItem, fmt)}
                          className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-2.5 py-1 text-xs font-semibold uppercase text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
