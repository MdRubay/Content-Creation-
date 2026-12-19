import React, { useEffect, useState } from 'react';
import { Check, Copy, Edit3, Eye, Loader2, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { FormattedDocumentView } from '../../components/common/FormattedDocumentView';
import { DEFAULT_PROMPTS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createPromptEntry,
  deletePromptEntry,
  listPrompts,
} from '../../services/firebase/firestoreService';
import { callPromptStudioApi } from '../../services/gemini/client';
import type { AppLanguage, PromptEntry } from '../../types';

const PROMPT_CATEGORIES = [
  'SEO',
  'Digital Marketing',
  'Facebook Marketing',
  'Social Media',
  'Content Writing',
  'YouTube Automation',
  'AI Image Generation',
  'AI Video Generation',
  'Business',
  'Education',
  'Productivity',
  'Graphic Design',
];

const AI_PLATFORMS = ['Gemini', 'ChatGPT', 'Claude', 'AI Image Generator', 'AI Video Generator'];

export function PromptGeneratorPage() {
  const { firebaseUser, preferences, platformSettings } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'generate' | 'improve'>('generate');
  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState('SEO');
  const [platform, setPlatform] = useState('Gemini');
  const [desiredOutput, setDesiredOutput] = useState('Structured step-by-step deliverable');
  const [language, setLanguage] = useState<AppLanguage>(preferences?.preferredLanguage || 'English');
  const [tone, setTone] = useState('Expert & Precise');
  const [instructions, setInstructions] = useState('');
  const [existingPrompt, setExistingPrompt] = useState('');
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [promptTitle, setPromptTitle] = useState('');
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedPrompts, setSavedPrompts] = useState<PromptEntry[]>([]);

  useEffect(() => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return;
    listPrompts(firebaseUser.uid)
      .then((items) => setSavedPrompts(items))
      .catch(() => setSavedPrompts([]));
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'generate' && !topic.trim()) {
      showToast('Topic required', 'error', 'Enter a prompt topic first.');
      return;
    }
    if (mode === 'improve' && !existingPrompt.trim()) {
      showToast('Prompt required', 'error', 'Paste the existing prompt you want improved.');
      return;
    }

    setLoading(true);
    try {
      const res = await callPromptStudioApi({
        mode,
        topic: topic.trim() || 'Improve existing prompt',
        category,
        platform,
        desiredOutput: desiredOutput.trim() || 'Clear structured output',
        language,
        tone,
        instructions: instructions.trim() || undefined,
        existingPrompt: mode === 'improve' ? existingPrompt.trim() : undefined,
        model: platformSettings.defaultModel,
      });
      setGeneratedPrompt(res.prompt);
      setViewMode('preview');
      setPromptTitle(topic.trim() ? `${category}: ${topic.trim().slice(0, 50)}` : `${category} Prompt`);
      showToast('Prompt engineered', 'success', `Optimized for ${platform}`);
    } catch (error) {
      showToast('Prompt Studio Error', 'error', error instanceof Error ? error.message : 'Failed to generate prompt.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!generatedPrompt.trim() || !firebaseUser?.uid) return;
    setSaving(true);
    try {
      const saved = await createPromptEntry({
        userId: firebaseUser.uid,
        title: promptTitle.trim() || `${category} Prompt`,
        category,
        platform,
        topic: topic.trim(),
        language,
        tone,
        promptText: generatedPrompt,
        isSystem: false,
      });
      setSavedPrompts((prev) => [saved, ...prev]);
      showToast('Saved to Prompt Library', 'success');
    } catch (error) {
      showToast('Save failed', 'error', error instanceof Error ? error.message : 'Could not save prompt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePromptEntry(id);
      setSavedPrompts((prev) => prev.filter((p) => p.id !== id));
      showToast('Prompt deleted', 'info');
    } catch (error) {
      showToast('Delete failed', 'error', error instanceof Error ? error.message : 'Permission denied.');
    }
  };

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Prompt copied', 'success');
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
          AI Prompt Generator & Library
        </h1>
        <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
          Engineer and refine high-precision prompts for Gemini, ChatGPT, Claude, and visual AI models.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleRun}
          className="space-y-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-6 lg:col-span-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
        >
          <div className="flex rounded-xl bg-[#A9CAFD] p-1 dark:bg-[#081633]">
            <button
              type="button"
              onClick={() => setMode('generate')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'generate'
                  ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                  : 'text-[#0D244D] hover:text-[#05132E] dark:text-blue-200 dark:hover:text-sky-50'
              }`}
            >
              Generate Prompt
            </button>
            <button
              type="button"
              onClick={() => setMode('improve')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'improve'
                  ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                  : 'text-[#0D244D] hover:text-[#05132E] dark:text-blue-200 dark:hover:text-sky-50'
              }`}
            >
              Improve Existing Prompt
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prm-cat" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Category
              </label>
              <select
                id="prm-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                {PROMPT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prm-platform" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                AI Platform
              </label>
              <select
                id="prm-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                {AI_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'generate' ? (
            <div>
              <label htmlFor="prm-topic" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Prompt Topic *
              </label>
              <textarea
                id="prm-topic"
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Create a 30-day Facebook organic & ad content plan for a modern e-commerce brand"
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="prm-existing" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Existing Prompt to Improve *
              </label>
              <textarea
                id="prm-existing"
                rows={4}
                value={existingPrompt}
                onChange={(e) => setExistingPrompt(e.target.value)}
                placeholder="Paste your rough prompt here to upgrade structure, constraints, and clarity..."
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            </div>
          )}

          <div>
            <label htmlFor="prm-output" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Desired Output Format
            </label>
            <input
              id="prm-output"
              type="text"
              value={desiredOutput}
              onChange={(e) => setDesiredOutput(e.target.value)}
              placeholder="e.g., Markdown table, JSON schema, bulleted guide"
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prm-lang" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Language
              </label>
              <select
                id="prm-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali (বাংলা)</option>
                <option value="Arabic">Arabic (العربية)</option>
              </select>
            </div>
            <div>
              <label htmlFor="prm-tone" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Tone
              </label>
              <input
                id="prm-tone"
                type="text"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prm-notes" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Detailed Instructions (Optional)
            </label>
            <textarea
              id="prm-notes"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Constraints, role persona, examples, or formatting rules..."
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {mode === 'generate' ? 'Generate Prompt' : 'Improve Prompt'}
          </button>
        </form>

        <div className="flex flex-col rounded-2xl border border-blue-300 bg-[#D6E6FF] lg:col-span-7 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-300 px-5 py-3.5 dark:border-[#1B3568]">
            <input
              type="text"
              value={promptTitle}
              onChange={(e) => setPromptTitle(e.target.value)}
              placeholder="Prompt title for saving..."
              className="min-w-0 flex-1 bg-transparent font-display text-sm font-bold text-[#05132E] placeholder:text-blue-700/60 focus:outline-none dark:text-sky-50 dark:placeholder:text-blue-300/50"
            />
            <div className="flex items-center gap-2">
              <span className="hidden text-xs text-[#1E3F78] sm:inline dark:text-blue-300">
                {platform} · {category}
              </span>
              <div className="flex rounded-lg bg-[#A9CAFD] p-0.5 dark:bg-[#081633]">
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
                    viewMode === 'preview'
                      ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                      : 'text-[#0D244D] dark:text-blue-200'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Formatted
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('edit')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
                    viewMode === 'edit'
                      ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                      : 'text-[#0D244D] dark:text-blue-200'
                  }`}
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 p-5">
            {generatedPrompt.trim() && viewMode === 'preview' ? (
              <div className="max-h-[460px] overflow-y-auto pr-1">
                <FormattedDocumentView
                  content={generatedPrompt}
                  dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                />
              </div>
            ) : (
              <textarea
                dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                value={generatedPrompt}
                onChange={(e) => setGeneratedPrompt(e.target.value)}
                placeholder="Your engineered prompt will appear here. You can edit, copy, or save it to your Prompt Library."
                className="min-h-[340px] w-full resize-y bg-transparent font-mono text-xs leading-relaxed text-[#061634] placeholder:text-blue-700/60 focus:outline-none dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-300 px-5 py-3.5 dark:border-[#1B3568]">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!generatedPrompt.trim()}
                onClick={() => void handleCopy(generatedPrompt, 'editor')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-4 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] disabled:opacity-50 dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
              >
                {copiedId === 'editor' ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                Copy Prompt
              </button>
              <button
                type="button"
                disabled={saving || !generatedPrompt.trim()}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Prompt'}
              </button>
            </div>
            {generatedPrompt.trim() && (
              <button
                type="button"
                onClick={() => {
                  setMode('improve');
                  setExistingPrompt(generatedPrompt);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline dark:text-sky-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Send to Improve Mode
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Saved & Curated Prompt Library */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#05132E] dark:text-sky-50">
          Saved & Starter Prompt Library
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {savedPrompts.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#1E3F78] dark:text-blue-300">
                    {p.category} · {p.platform}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                    {p.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleCopy(p.promptText, p.id)}
                    aria-label="Copy saved prompt"
                    className="rounded-lg p-1.5 text-[#1E3F78] hover:bg-[#C4DCFF] dark:text-blue-300 dark:hover:bg-[#102652]"
                  >
                    {copiedId === p.id ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                  {!p.isSystem && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      aria-label="Delete prompt"
                      className="rounded-lg p-1.5 text-[#1E3F78] hover:bg-rose-100 hover:text-rose-700 dark:text-blue-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 line-clamp-3 font-mono text-xs leading-relaxed text-[#0D244D] dark:text-blue-100">
                {p.promptText}
              </p>
              <button
                type="button"
                onClick={() => {
                  setGeneratedPrompt(p.promptText);
                  setPromptTitle(p.title);
                  setCategory(p.category);
                  setPlatform(p.platform);
                }}
                className="mt-3 text-xs font-semibold text-blue-800 hover:underline dark:text-sky-400"
              >
                Load into editor
              </button>
            </div>
          ))}

          {DEFAULT_PROMPTS.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#1E3F78] dark:text-blue-300">
                    {p.category} · {p.platform} · Starter Prompt
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                    {p.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(p.promptText, p.id)}
                  aria-label="Copy starter prompt"
                  className="rounded-lg p-1.5 text-[#1E3F78] hover:bg-[#C4DCFF] dark:text-blue-300 dark:hover:bg-[#102652]"
                >
                  {copiedId === p.id ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-3 line-clamp-3 font-mono text-xs leading-relaxed text-[#0D244D] dark:text-blue-100">
                {p.promptText}
              </p>
              <button
                type="button"
                onClick={() => {
                  setGeneratedPrompt(p.promptText);
                  setPromptTitle(p.title);
                  setCategory(p.category);
                  setPlatform(p.platform);
                }}
                className="mt-3 text-xs font-semibold text-blue-800 hover:underline dark:text-sky-400"
              >
                Load into editor
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
