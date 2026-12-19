import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { ALL_AI_TOOLS, DEFAULT_TEMPLATES } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createTemplate,
  deleteTemplate,
  listTemplates,
  updateTemplate,
} from '../../services/firebase/firestoreService';
import type { AIToolDefinition, ContentTemplate, TemplateCategory } from '../../types';

interface TemplatesPageProps {
  onUseTemplate: (tool: AIToolDefinition, body: string) => void;
}

const TEMPLATE_CATEGORIES: Array<TemplateCategory | 'All'> = [
  'All',
  'Blog Writing',
  'SEO',
  'Marketing',
  'Social Media',
  'Business',
  'Email',
  'Video',
  'Education',
];

export function TemplatesPage({ onUseTemplate }: TemplatesPageProps) {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();

  const [templates, setTemplates] = useState<ContentTemplate[]>([]);
  const [selectedCat, setSelectedCat] = useState<TemplateCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('Blog Writing');
  const [toolId, setToolId] = useState(ALL_AI_TOOLS[0].id);
  const [body, setBody] = useState('');

  useEffect(() => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) return;
    listTemplates(firebaseUser.uid)
      .then((items) => setTemplates(items))
      .catch(() => setTemplates([]));
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  const combinedTemplates = useMemo(() => {
    const starter: ContentTemplate[] = DEFAULT_TEMPLATES.map((t) => ({
      ...t,
      userId: 'system',
      language: 'English',
      isSystem: true,
    }));
    return [...templates, ...starter];
  }, [templates]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedTemplates.filter((t) => {
      if (selectedCat !== 'All' && t.category !== selectedCat) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q)
      );
    });
  }, [combinedTemplates, selectedCat, searchQuery]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser?.uid || !title.trim() || !body.trim()) return;

    try {
      if (editingId) {
        await updateTemplate(editingId, { title, description, category, toolId, body });
        setTemplates((prev) =>
          prev.map((t) => (t.id === editingId ? { ...t, title, description, category, toolId, body } : t))
        );
        showToast('Template updated', 'success');
      } else {
        const created = await createTemplate({
          userId: firebaseUser.uid,
          title,
          description,
          category,
          toolId,
          body,
          isSystem: false,
        });
        setTemplates((prev) => [created, ...prev]);
        showToast('Personal template created', 'success');
      }
      setShowForm(false);
      setEditingId(null);
      setTitle('');
      setDescription('');
      setBody('');
    } catch (error) {
      showToast('Template save failed', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTemplate(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      showToast('Template deleted', 'info');
    } catch (error) {
      showToast('Delete failed', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            Template Library
          </h1>
          <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
            Browse curated content frameworks or create reusable personal templates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setTitle('');
            setDescription('');
            setBody('');
            setShowForm((s) => !s);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-sky-50 hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Plus className="h-4 w-4" />
          New Personal Template
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-blue-400 bg-[#D6E6FF] p-6 dark:border-blue-700/60 dark:bg-[#0B1C3E]"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#05132E] dark:text-sky-50">
              {editingId ? 'Edit Personal Template' : 'Create Personal Template'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1.5 text-[#1E3F78] hover:bg-[#C4DCFF] dark:text-blue-300 dark:hover:bg-[#102652]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                {TEMPLATE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Target AI Tool
              </label>
              <select
                value={toolId}
                onChange={(e) => setToolId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              >
                {ALL_AI_TOOLS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Template Prompt / Structure *
            </label>
            <textarea
              rows={4}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-2 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            />
          </div>

          <button
            type="submit"
            className="rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {editingId ? 'Update Template' : 'Save Template'}
          </button>
        </form>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#A9CAFD] p-1.5 dark:bg-[#081633]">
          {TEMPLATE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedCat === cat
                  ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                  : 'text-[#0D244D] hover:text-[#05132E] dark:text-blue-200 dark:hover:text-sky-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-700 dark:text-sky-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-xl border border-blue-400 bg-[#E2EEFF] py-2 pr-4 pl-10 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tpl) => {
          const matchedTool = ALL_AI_TOOLS.find((t) => t.id === tpl.toolId) || ALL_AI_TOOLS[0];
          return (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 dark:border-[#1B3568] dark:bg-[#0B1C3E]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-[#1E3F78] dark:text-blue-300">
                    {tpl.category} · {tpl.isSystem ? 'Curated' : 'Personal'}
                  </p>
                  {!tpl.isSystem && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(tpl.id);
                          setTitle(tpl.title);
                          setDescription(tpl.description || '');
                          setCategory(tpl.category);
                          setToolId(tpl.toolId);
                          setBody(tpl.body);
                          setShowForm(true);
                        }}
                        aria-label="Edit personal template"
                        className="rounded-lg p-1 text-[#1E3F78] hover:text-blue-900 dark:text-blue-300 dark:hover:text-sky-300"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(tpl.id)}
                        aria-label="Delete personal template"
                        className="rounded-lg p-1 text-[#1E3F78] hover:text-rose-700 dark:text-blue-300 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <h2 className="mt-1.5 font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                  {tpl.title}
                </h2>
                {tpl.description && (
                  <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-200">
                    {tpl.description}
                  </p>
                )}
                <p className="mt-3 line-clamp-3 rounded-xl border border-blue-300 bg-[#C4DCFF] p-3 text-xs text-[#0D244D] dark:border-[#24447E] dark:bg-[#081533] dark:text-blue-100">
                  {tpl.body}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onUseTemplate(matchedTool, tpl.body)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:underline dark:text-sky-400"
              >
                Use Template in {matchedTool.name}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
