import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Edit3,
  Eraser,
  Expand,
  Eye,
  Info,
  Languages,
  ListTree,
  Loader2,
  Minimize2,
  RefreshCw,
  Save,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { TONE_OPTIONS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createDocument,
  createTemplate,
  logErrorToFirestore,
  logGenerationHistory,
} from '../../services/firebase/firestoreService';
import { callGenerateApi, callTransformApi } from '../../services/gemini/client';
import { exportContentFile, type ExportFormat } from '../../utils/exportDocument';
import type { AIToolDefinition, AppLanguage, ContentLength, TemplateCategory } from '../../types';
import {
  analyzeDocumentStructure,
  FormattedDocumentView,
} from '../common/FormattedDocumentView';

interface UniversalToolWorkspaceProps {
  tool: AIToolDefinition;
  initialPromptText?: string;
  onBack: () => void;
}

const PURE_SEO_CONTENT_TYPES = [
  'On-Page SEO Article (Clean Editorial)',
  'SEO Pillar Guide (Deep Comprehensive)',
  'Technical Documentation & SOP Architecture',
  "Search-Intent Comparison & Listicle",
  'Featured Snippet & PAA Knowledge Pack',
  'Topic Cluster & Internal Linking Blueprint',
] as const;

function mapCategoryToTemplateCategory(category: AIToolDefinition['category']): TemplateCategory {
  if (category === 'AI Writing') return 'Blog Writing';
  if (category === 'SEO Tools') return 'SEO';
  if (category === 'Social Media') return 'Social Media';
  if (category === 'Digital Marketing') return 'Marketing';
  if (category === 'Business Tools') return 'Business';
  return 'Education';
}

export function UniversalToolWorkspace({
  tool,
  initialPromptText = '',
  onBack,
}: UniversalToolWorkspaceProps) {
  const { firebaseUser, profile, preferences, platformSettings } = useAuth();
  const { showToast } = useToast();

  const [topic, setTopic] = useState(initialPromptText);
  const [keywords, setKeywords] = useState('');
  const [description, setDescription] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [language, setLanguage] = useState<AppLanguage>(
    preferences?.preferredLanguage || profile?.preferredLanguage || 'English'
  );
  const [tone, setTone] = useState(
    preferences?.defaultTone || profile?.defaultTone || 'Professional'
  );
  const [length, setLength] = useState<ContentLength>(
    preferences?.defaultLength || profile?.defaultLength || 'Long'
  );
  const [variations, setVariations] = useState<number>(1);
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  // Pure SEO & Complex Documentation Architecture Controls
  const [seoContentType, setSeoContentType] = useState<string>(
    tool.isSeoTool ? 'SEO Pillar Guide (Deep Comprehensive)' : PURE_SEO_CONTENT_TYPES[0]
  );
  const [strictFocus, setStrictFocus] = useState(true);
  const [includeSeoMeta, setIncludeSeoMeta] = useState(Boolean(tool.isSeoTool));
  const [includeTables, setIncludeTables] = useState(Boolean(tool.isSeoTool));
  const [includeFaq, setIncludeFaq] = useState(false);

  const [docTitle, setDocTitle] = useState(`${tool.name} Draft`);
  const [output, setOutput] = useState('');
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');
  const [showOutline, setShowOutline] = useState(true);
  const [loading, setLoading] = useState(false);
  const [transforming, setTransforming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [translateTarget, setTranslateTarget] = useState<AppLanguage>('Bengali');

  const stats = useMemo(() => analyzeDocumentStructure(output), [output]);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim()) {
      showToast('Input required', 'error', `Please fill in "${tool.topicLabel}".`);
      return;
    }

    setLoading(true);
    try {
      const res = await callGenerateApi({
        toolId: tool.id,
        toolName: tool.name,
        category: tool.category,
        topic: topic.trim(),
        keywords: keywords.trim() || undefined,
        description: description.trim() || undefined,
        targetAudience: targetAudience.trim() || undefined,
        language,
        tone,
        length,
        variations,
        additionalInstructions: additionalInstructions.trim() || undefined,
        extraFields: {
          seoContentType,
          strictFocus: String(strictFocus),
          includeSeoMeta: String(includeSeoMeta),
          includeTables: String(includeTables),
          includeFaq: String(includeFaq),
        },
        model: platformSettings.defaultModel,
      });

      setOutput(res.content);
      setViewMode('preview');
      setDocTitle(`${tool.name}: ${topic.trim().slice(0, 60)}`);

      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        const wordCount = res.content.split(/\s+/).filter(Boolean).length;
        void logGenerationHistory({
          userId: firebaseUser.uid,
          toolId: tool.id,
          toolName: tool.name,
          category: tool.category,
          language,
          promptSummary: topic.trim().slice(0, 350),
          outputPreview: res.content.slice(0, 500),
          wordCount,
        }).catch(() => {});
      }
      showToast('SEO documentation generated', 'success', `Arranged in ${language}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Generation failed.';
      showToast('AI Generation Error', 'error', message);
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        void logErrorToFirestore({
          userId: firebaseUser.uid,
          toolId: tool.id,
          errorMessage: message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTransform = async (
    action: 'rewrite' | 'improve' | 'expand' | 'shorten' | 'translate',
    targetLang: AppLanguage = language
  ) => {
    if (!output.trim()) {
      showToast('Nothing to edit', 'info', 'Generate or paste content in the editor first.');
      return;
    }
    setTransforming(true);
    try {
      const res = await callTransformApi({
        action,
        content: output,
        targetLanguage: targetLang,
        tone,
        toolName: tool.name,
        model: platformSettings.defaultModel,
      });
      setOutput(res.content);
      setViewMode('preview');
      if (action === 'translate') {
        setLanguage(targetLang);
      }
      showToast(`Content ${action === 'translate' ? `translated to ${targetLang}` : `${action}d`}`, 'success');
    } catch (error) {
      showToast('Editor Action Error', 'error', error instanceof Error ? error.message : 'Action failed.');
    } finally {
      setTransforming(false);
    }
  };

  const handleCopy = async () => {
    if (!output.trim()) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    showToast('Copied to clipboard', 'success');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveDocument = async () => {
    if (!output.trim() || !firebaseUser?.uid) {
      showToast('Cannot save empty output', 'error');
      return;
    }
    setSaving(true);
    try {
      await createDocument({
        userId: firebaseUser.uid,
        title: docTitle.trim() || tool.name,
        content: output,
        toolId: tool.id,
        toolName: tool.name,
        category: tool.category,
        language,
        tone,
      });
      showToast('Saved to Documents', 'success', 'Available in History & Documents.');
    } catch (error) {
      showToast('Save failed', 'error', error instanceof Error ? error.message : 'Could not save document.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!topic.trim() || !firebaseUser?.uid) {
      showToast('Enter a prompt brief first', 'error');
      return;
    }
    try {
      await createTemplate({
        userId: firebaseUser.uid,
        title: `${tool.name} Template`,
        description: tool.shortDescription,
        category: mapCategoryToTemplateCategory(tool.category),
        toolId: tool.id,
        body: [
          `Topic: ${topic}`,
          keywords ? `Keywords: ${keywords}` : '',
          targetAudience ? `Audience: ${targetAudience}` : '',
          description ? `Context: ${description}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        language,
        isSystem: false,
      });
      showToast('Saved to Personal Templates', 'success');
    } catch (error) {
      showToast('Template save failed', 'error', error instanceof Error ? error.message : 'Could not save template.');
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (!output.trim()) {
      showToast('Nothing to export', 'info');
      return;
    }
    await exportContentFile({
      title: docTitle || tool.name,
      subtitle: `${tool.name} · ${language} · It's Rubay Content Writer`,
      content: output,
      format,
    });
    showToast(`Exported ${format.toUpperCase()}`, 'success');
  };

  const scrollToHeading = (id: string) => {
    if (viewMode !== 'preview') {
      setViewMode('preview');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:text-blue-950 dark:text-sky-400 dark:hover:text-sky-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {tool.category}
          </button>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            {tool.name}
          </h1>
          <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
            {tool.category} · {tool.shortDescription}
          </p>
        </div>
      </div>

      {tool.isSeoTool && (
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-400 bg-[#C4DCFF] p-3.5 text-xs text-[#061634] dark:border-blue-700/60 dark:bg-[#0F244D] dark:text-sky-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-sky-400" />
          <span>
            AI-Generated SEO Suggestions: Keyword, entity, and internal linking recommendations below are AI editorial & structural blueprints — not live search volume, keyword difficulty, or live SERP ranking telemetry.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Input Form */}
        <form
          onSubmit={handleGenerate}
          className="space-y-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 lg:col-span-4 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
        >
          <div>
            <label htmlFor="tool-topic" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              {tool.topicLabel} *
            </label>
            <textarea
              id="tool-topic"
              rows={3}
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={tool.topicPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          {/* Pure SEO Content Type & Documentation Architecture */}
          <div className="space-y-3 rounded-xl border border-blue-400/80 bg-[#C4DCFF]/75 p-3.5 dark:border-[#24447E] dark:bg-[#081533]/90">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#05132E] dark:text-sky-300">
              <Sparkles className="h-3.5 w-3.5 text-blue-700 dark:text-sky-400" />
              Pure SEO Content Type & Structure
            </div>

            <div>
              <label htmlFor="tool-seo-type" className="block text-[11px] font-semibold text-[#1E3F78] dark:text-blue-300">
                Documentation Architecture
              </label>
              <select
                id="tool-seo-type"
                value={seoContentType}
                onChange={(e) => setSeoContentType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-blue-400 bg-[#E2EEFF] px-2.5 py-2 text-xs font-medium text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#0B1C3E] dark:text-sky-50"
              >
                {PURE_SEO_CONTENT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5 text-xs text-[#0D244D] dark:text-blue-100">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={strictFocus}
                  onChange={(e) => setStrictFocus(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-blue-400 text-blue-700"
                />
                Strict Topic Focus (No irrelevant or extra filler)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeSeoMeta}
                  onChange={(e) => setIncludeSeoMeta(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-blue-400 text-blue-700"
                />
                Add SEO Meta Header (Title, Slug, Description)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeTables}
                  onChange={(e) => setIncludeTables(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-blue-400 text-blue-700"
                />
                Add Comparison / Spec Table (only where helpful)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeFaq}
                  onChange={(e) => setIncludeFaq(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-blue-400 text-blue-700"
                />
                Add Targeted FAQs Section
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tool-language" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Output Language
              </label>
              <select
                id="tool-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali (বাংলা)</option>
                <option value="Arabic">Arabic (العربية)</option>
              </select>
            </div>

            <div>
              <label htmlFor="tool-tone" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Tone of Voice
              </label>
              <select
                id="tool-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tool-length" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Documentation Depth
              </label>
              <select
                id="tool-length"
                value={length}
                onChange={(e) => setLength(e.target.value as ContentLength)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                <option value="Short">Short (350+ words)</option>
                <option value="Medium">Medium (850+ words)</option>
                <option value="Long">Long (1,500+ Deep Guide)</option>
              </select>
            </div>

            <div>
              <label htmlFor="tool-variations" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Variations
              </label>
              <select
                id="tool-variations"
                value={variations}
                onChange={(e) => setVariations(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                <option value={1}>1 Variation</option>
                <option value={2}>2 Variations</option>
                <option value={3}>3 Variations</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tool-keywords" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              {tool.keywordsLabel || 'Primary & Semantic Keywords (Optional)'}
            </label>
            <input
              id="tool-keywords"
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder={tool.keywordsPlaceholder || 'e.g., AI content SEO, topical authority, Rubay Studio'}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          <div>
            <label htmlFor="tool-audience" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Target Audience (Optional)
            </label>
            <input
              id="tool-audience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder={tool.audiencePlaceholder || 'e.g., SEO strategists, founders, content teams'}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          <div>
            <label htmlFor="tool-desc" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              {tool.descriptionLabel || 'Additional Context or Instructions (Optional)'}
            </label>
            <textarea
              id="tool-desc"
              rows={2}
              value={description || additionalInstructions}
              onChange={(e) => {
                setDescription(e.target.value);
                setAdditionalInstructions(e.target.value);
              }}
              placeholder={tool.descriptionPlaceholder || 'Specific angles, frameworks, data points, or formatting rules...'}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {loading ? 'Architecting Content...' : 'Generate SEO Content'}
            </button>

            <button
              type="button"
              onClick={handleSaveAsTemplate}
              title="Save brief as personal template"
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269] whitespace-nowrap"
            >
              <BookmarkPlus className="h-4 w-4" />
              Save Template
            </button>
          </div>
        </form>

        {/* Right Output Studio */}
        <div className="flex flex-col rounded-2xl border border-blue-300 bg-[#D6E6FF] lg:col-span-8 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          {/* Title & View Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-300 px-5 py-3.5 dark:border-[#1B3568]">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              aria-label="Document Title"
              className="min-w-[180px] flex-1 bg-transparent font-display text-sm font-bold text-[#05132E] focus:outline-none dark:text-sky-50"
            />

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg bg-[#A9CAFD] p-0.5 dark:bg-[#081633]">
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    viewMode === 'preview'
                      ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                      : 'text-[#0D244D] dark:text-blue-200'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Formatted View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('edit')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    viewMode === 'edit'
                      ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                      : 'text-[#0D244D] dark:text-blue-200'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Source
                </button>
              </div>
            </div>
          </div>

          {/* SEO Structure Metrics Strip */}
          {output.trim().length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-300 bg-[#CFE2FF] px-5 py-2 text-[11px] font-semibold text-[#1E3F78] tabular-nums dark:border-[#1B3568] dark:bg-[#0A193A] dark:text-blue-200">
              <div className="flex flex-wrap items-center gap-3">
                <span>{stats.words} words</span>
                <span aria-hidden="true">·</span>
                <span>~{stats.readingMinutes} min read</span>
                <span aria-hidden="true">·</span>
                <span>{stats.headingsCount} headings</span>
                <span aria-hidden="true">·</span>
                <span>{stats.tablesCount} tables</span>
                <span aria-hidden="true">·</span>
                <span>{stats.listItemsCount} structured points</span>
              </div>

              {stats.outline.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowOutline((v) => !v)}
                  className="inline-flex items-center gap-1 text-blue-800 hover:underline dark:text-sky-400"
                >
                  <ListTree className="h-3.5 w-3.5" />
                  {showOutline ? 'Hide Outline' : 'Show Outline'}
                </button>
              )}
            </div>
          )}

          {/* Editor Action Bar */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-blue-300 bg-[#C4DCFF] px-4 py-2.5 dark:border-[#1B3568] dark:bg-[#081533]">
            <button
              type="button"
              disabled={loading || !topic.trim()}
              onClick={() => void handleGenerate()}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0D244D] hover:bg-[#B2D0FF] disabled:opacity-50 dark:text-blue-100 dark:hover:bg-[#102652]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </button>
            <button
              type="button"
              disabled={transforming || !output.trim()}
              onClick={() => void handleTransform('rewrite')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0D244D] hover:bg-[#B2D0FF] disabled:opacity-50 dark:text-blue-100 dark:hover:bg-[#102652]"
            >
              Rewrite
            </button>
            <button
              type="button"
              disabled={transforming || !output.trim()}
              onClick={() => void handleTransform('improve')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0D244D] hover:bg-[#B2D0FF] disabled:opacity-50 dark:text-blue-100 dark:hover:bg-[#102652]"
            >
              Improve
            </button>
            <button
              type="button"
              disabled={transforming || !output.trim()}
              onClick={() => void handleTransform('expand')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0D244D] hover:bg-[#B2D0FF] disabled:opacity-50 dark:text-blue-100 dark:hover:bg-[#102652]"
            >
              <Expand className="h-3.5 w-3.5" />
              Expand Deeply
            </button>
            <button
              type="button"
              disabled={transforming || !output.trim()}
              onClick={() => void handleTransform('shorten')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0D244D] hover:bg-[#B2D0FF] disabled:opacity-50 dark:text-blue-100 dark:hover:bg-[#102652]"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              Shorten
            </button>

            <div className="inline-flex items-center gap-1 rounded-lg border border-blue-400 bg-[#E2EEFF] px-2 py-1 dark:border-[#24447E] dark:bg-[#0B1C3E]">
              <Languages className="h-3.5 w-3.5 text-[#1E3F78] dark:text-blue-300" />
              <select
                value={translateTarget}
                onChange={(e) => setTranslateTarget(e.target.value as AppLanguage)}
                aria-label="Target translation language"
                className="bg-[#E2EEFF] text-xs font-medium text-[#061634] focus:outline-none dark:bg-[#0B1C3E] dark:text-sky-100"
              >
                <option value="English">English</option>
                <option value="Bengali">বাংলা</option>
                <option value="Arabic">العربية</option>
              </select>
              <button
                type="button"
                disabled={transforming || !output.trim()}
                onClick={() => void handleTransform('translate', translateTarget)}
                className="text-xs font-semibold text-blue-800 hover:underline disabled:opacity-50 dark:text-sky-400"
              >
                Translate
              </button>
            </div>
          </div>

          {/* Body Area: Outline + Formatted View / Source Editor */}
          <div className="relative flex-1 p-5 sm:p-6">
            {(loading || transforming) && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-blue-400 bg-[#C4DCFF] px-3.5 py-2.5 text-xs font-semibold text-[#061634] dark:border-blue-700/60 dark:bg-[#0F244D] dark:text-sky-200">
                <Loader2 className="h-4 w-4 animate-spin text-blue-700 dark:text-sky-400" />
                {loading
                  ? `Crafting deeply arranged ${seoContentType} documentation...`
                  : 'Refining structure and editorial depth...'}
              </div>
            )}

            {output.trim() && showOutline && stats.outline.length > 0 && viewMode === 'preview' && (
              <nav
                aria-label="Document Outline"
                className="mb-5 rounded-xl border border-blue-300 bg-[#C4DCFF]/75 p-3.5 dark:border-[#24447E] dark:bg-[#081533]"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800 dark:text-sky-400">
                  Document Outline ({stats.outline.length} sections)
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {stats.outline.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollToHeading(item.id)}
                      className={`rounded-lg border border-blue-300 bg-[#E2EEFF] px-2.5 py-1 text-left text-xs transition-colors hover:border-blue-600 hover:bg-[#D6E6FF] dark:border-[#24447E] dark:bg-[#102652] dark:hover:border-sky-400 ${
                        item.level <= 2
                          ? 'font-semibold text-[#05132E] dark:text-sky-100'
                          : 'text-[#1E3F78] dark:text-blue-300'
                      }`}
                    >
                      {item.text}
                    </button>
                  ))}
                </div>
              </nav>
            )}

            {!output.trim() ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-blue-400 bg-[#C4DCFF]/50 p-8 text-center dark:border-[#24447E] dark:bg-[#081533]/60">
                <Wand2 className="h-9 w-9 text-blue-700 dark:text-sky-400" />
                <h2 className="mt-3 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                  Publication-Grade SEO Document Studio
                </h2>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#1E3F78] dark:text-blue-200">
                  Choose a Pure SEO Content Type on the left, enter your topic and target keywords, and generate nicely arranged documentation complete with SEO metadata, tables, callouts, checklists, and FAQs.
                </p>
              </div>
            ) : viewMode === 'preview' ? (
              <div className="min-h-[420px]">
                <FormattedDocumentView
                  content={output}
                  dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                />
              </div>
            ) : (
              <textarea
                dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                value={output}
                onChange={(e) => setOutput(e.target.value)}
                placeholder="Edit your Markdown documentation source directly..."
                className="min-h-[420px] w-full resize-y rounded-xl border border-blue-300 bg-[#E2EEFF] p-4 font-mono text-xs leading-relaxed text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            )}
          </div>

          {/* Bottom Save / Export Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-300 px-5 py-3.5 dark:border-[#1B3568]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!output.trim()}
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] disabled:opacity-50 dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                disabled={saving || !output.trim()}
                onClick={() => void handleSaveDocument()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Document'}
              </button>
              <button
                type="button"
                disabled={!output.trim()}
                onClick={() => setOutput('')}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-[#1E3F78] hover:bg-[#C4DCFF] disabled:opacity-50 dark:text-blue-300 dark:hover:bg-[#102652]"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs text-[#1E3F78] dark:text-blue-300">
                <Download className="h-3.5 w-3.5" />
                Export:
              </span>
              {(['txt', 'md', 'docx', 'pdf'] as ExportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  disabled={!output.trim()}
                  onClick={() => void handleExport(fmt)}
                  className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-2.5 py-1 text-xs font-semibold uppercase text-[#061634] hover:bg-[#C4DCFF] disabled:opacity-40 dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
