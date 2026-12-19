import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FormattedDocumentView } from '../../components/common/FormattedDocumentView';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createTemplate,
  deleteHistoryItem,
  deleteSavedDocument,
  listGenerationHistory,
  listUserDocuments,
  updateSavedDocument,
} from '../../services/firebase/firestoreService';
import { exportContentFile, type ExportFormat } from '../../utils/exportDocument';
import type { ContentDocument, GenerationHistoryItem, TemplateCategory } from '../../types';

function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'string') return new Date(ts).toLocaleString();
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleString();
  }
  return 'Recent';
}

function getTimeMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'string') return new Date(ts).getTime() || 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function HistoryDocumentsPage() {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'documents' | 'history'>('documents');
  const [documents, setDocuments] = useState<ContentDocument[]>([]);
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [activeDoc, setActiveDoc] = useState<ContentDocument | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [docViewMode, setDocViewMode] = useState<'preview' | 'edit'>('preview');
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser?.uid || !firebaseUser.emailVerified) {
      setLoading(false);
      return;
    }
    Promise.all([
      listUserDocuments(firebaseUser.uid).catch(() => []),
      listGenerationHistory(firebaseUser.uid).catch(() => []),
    ])
      .then(([docs, hist]) => {
        setDocuments(docs);
        setHistory(hist);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    documents.forEach((d) => set.add(d.category));
    return Array.from(set);
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = documents.filter((docItem) => {
      if (categoryFilter !== 'All' && docItem.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        docItem.title.toLowerCase().includes(q) ||
        docItem.content.toLowerCase().includes(q) ||
        docItem.toolName.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const diff = getTimeMillis(b.updatedAt) - getTimeMillis(a.updatedAt);
      return sortOrder === 'newest' ? diff : -diff;
    });
  }, [documents, searchQuery, categoryFilter, sortOrder]);

  const openEditor = (docItem: ContentDocument) => {
    setActiveDoc(docItem);
    setEditTitle(docItem.title);
    setEditContent(docItem.content);
    setDocViewMode('preview');
  };

  const handleSaveChanges = async () => {
    if (!activeDoc) return;
    setSaving(true);
    try {
      await updateSavedDocument(activeDoc.id, {
        title: editTitle.trim() || activeDoc.title,
        content: editContent,
      });
      const words = editContent.trim() ? editContent.trim().split(/\s+/).filter(Boolean).length : 0;
      const updatedDoc: ContentDocument = {
        ...activeDoc,
        title: editTitle.trim() || activeDoc.title,
        content: editContent,
        wordCount: words,
        charCount: editContent.length,
        updatedAt: new Date().toISOString(),
      };
      setDocuments((prev) => prev.map((d) => (d.id === activeDoc.id ? updatedDoc : d)));
      setActiveDoc(updatedDoc);
      showToast('Document updated', 'success');
    } catch (error) {
      showToast('Update failed', 'error', error instanceof Error ? error.message : 'Could not update document.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    try {
      await deleteSavedDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      if (activeDoc?.id === id) setActiveDoc(null);
      showToast('Document deleted', 'info');
    } catch (error) {
      showToast('Delete failed', 'error', error instanceof Error ? error.message : 'Could not delete document.');
    }
  };

  const handleSaveAsTemplate = async (docItem: ContentDocument) => {
    if (!firebaseUser?.uid) return;
    const mapCat = (c: string): TemplateCategory => {
      if (c === 'SEO Tools') return 'SEO';
      if (c === 'Social Media') return 'Social Media';
      if (c === 'Digital Marketing') return 'Marketing';
      if (c === 'Business Tools') return 'Business';
      if (c === 'Video Studio') return 'Video';
      return 'Blog Writing';
    };
    try {
      await createTemplate({
        userId: firebaseUser.uid,
        title: docItem.title,
        description: `Saved from ${docItem.toolName}`,
        category: mapCat(docItem.category),
        toolId: docItem.toolId,
        body: docItem.content.slice(0, 14000),
        language: docItem.language,
        isSystem: false,
      });
      showToast('Saved as Template', 'success');
    } catch (error) {
      showToast('Failed to save template', 'error', error instanceof Error ? error.message : 'Error');
    }
  };

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Copied to clipboard', 'success');
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleExport = async (docItem: { title: string; content: string; toolName?: string }, format: ExportFormat) => {
    await exportContentFile({
      title: docItem.title,
      subtitle: docItem.toolName ? `${docItem.toolName} · It's Rubay Content Writer` : undefined,
      content: docItem.content,
      format,
    });
    showToast(`Downloaded ${format.toUpperCase()}`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            History & Document Management
          </h1>
          <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">
            Search, edit, rename, save as template, and export your saved documents in TXT, Markdown, DOCX, or PDF.
          </p>
        </div>

        <div className="flex rounded-xl bg-[#A9CAFD] p-1 dark:bg-[#081633]">
          <button
            type="button"
            onClick={() => setTab('documents')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'documents'
                ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                : 'text-[#0D244D] hover:text-[#05132E] dark:text-blue-200 dark:hover:text-sky-50'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Saved Documents ({documents.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'history'
                ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                : 'text-[#0D244D] hover:text-[#05132E] dark:text-blue-200 dark:hover:text-sky-50'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Generation History ({history.length})
          </button>
        </div>
      </div>

      {tab === 'documents' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-700 dark:text-sky-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved documents..."
                className="w-full rounded-xl border border-blue-400 bg-[#E2EEFF] py-2.5 pr-4 pl-10 text-sm text-[#061634] placeholder:text-blue-700/60 focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50 dark:placeholder:text-blue-300/50"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              aria-label="Sort by date"
              className="rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          {activeDoc && (
            <div className="rounded-2xl border border-blue-500 bg-[#D6E6FF] p-6 dark:border-blue-600/70 dark:bg-[#0B1C3E]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-300 pb-4 dark:border-[#1B3568]">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent font-display text-lg font-bold text-[#05132E] focus:outline-none dark:text-sky-50"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-lg bg-[#A9CAFD] p-0.5 dark:bg-[#081633]">
                    <button
                      type="button"
                      onClick={() => setDocViewMode('preview')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        docViewMode === 'preview'
                          ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                          : 'text-[#0D244D] dark:text-blue-200'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Formatted
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocViewMode('edit')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        docViewMode === 'edit'
                          ? 'bg-blue-700 text-sky-50 dark:bg-blue-600'
                          : 'text-[#0D244D] dark:text-blue-200'
                      }`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveChanges()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDoc(null)}
                    aria-label="Close editor"
                    className="rounded-lg p-2 text-[#1E3F78] hover:bg-[#C4DCFF] dark:text-blue-300 dark:hover:bg-[#102652]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {docViewMode === 'preview' ? (
                <div className="mt-4 max-h-[540px] overflow-y-auto pr-1">
                  <FormattedDocumentView
                    content={editContent}
                    dir={activeDoc.language === 'Arabic' ? 'rtl' : 'ltr'}
                  />
                </div>
              ) : (
                <textarea
                  dir={activeDoc.language === 'Arabic' ? 'rtl' : 'ltr'}
                  rows={12}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="mt-4 w-full resize-y rounded-xl border border-blue-300 bg-[#E2EEFF] p-4 font-mono text-xs leading-relaxed text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
                />
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-blue-300 pt-3 dark:border-[#1B3568]">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy(editContent, activeDoc.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-1.5 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveAsTemplate({ ...activeDoc, title: editTitle, content: editContent })}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-3 py-1.5 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Save as Template
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 text-xs text-[#1E3F78] dark:text-blue-300">Download:</span>
                  {(['txt', 'md', 'docx', 'pdf'] as ExportFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() =>
                        void handleExport(
                          { title: editTitle, content: editContent, toolName: activeDoc.toolName },
                          fmt
                        )
                      }
                      className="rounded-lg border border-blue-400 bg-[#E2EEFF] px-2.5 py-1 text-xs font-semibold uppercase text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 text-center text-sm text-[#1E3F78] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:text-blue-200">
              Loading saved documents...
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-blue-400 bg-[#D6E6FF] p-10 text-center dark:border-[#24447E] dark:bg-[#0B1C3E]">
              <FileText className="mx-auto h-8 w-8 text-blue-700 dark:text-sky-400" />
              <p className="mt-2 text-sm font-semibold text-[#05132E] dark:text-sky-50">
                No documents found
              </p>
              <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
                Save generated outputs from any AI tool or Video Studio to manage and export them here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredDocs.map((docItem) => (
                <div
                  key={docItem.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 sm:flex-row sm:items-center dark:border-[#1B3568] dark:bg-[#0B1C3E]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#1E3F78] dark:text-blue-300">
                      {docItem.category} · {docItem.toolName} · {docItem.language} ·{' '}
                      <span className="tabular-nums">{docItem.wordCount} words</span> · {formatTimestamp(docItem.updatedAt)}
                    </p>
                    <h2 className="mt-1 truncate font-display text-base font-bold text-[#05132E] dark:text-sky-50">
                      {docItem.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-[#0D244D] dark:text-blue-200">
                      {docItem.content}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(docItem)}
                      className="inline-flex items-center gap-1 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-sky-50 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Open & Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy(docItem.content, docItem.id)}
                      aria-label="Copy document"
                      className="rounded-xl border border-blue-400 bg-[#E2EEFF] p-2 text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                    >
                      {copiedId === docItem.id ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExport(docItem, 'docx')}
                      title="Download DOCX"
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-400 bg-[#E2EEFF] px-2.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      DOCX
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExport(docItem, 'pdf')}
                      title="Download PDF"
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-400 bg-[#E2EEFF] px-2.5 py-2 text-xs font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
                    >
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteDoc(docItem.id)}
                      aria-label="Delete document"
                      className="rounded-xl border border-blue-400 bg-[#E2EEFF] p-2 text-[#1E3F78] hover:border-rose-400 hover:text-rose-700 dark:border-[#24447E] dark:bg-[#102652] dark:text-blue-300 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
        <div className="rounded-2xl border border-blue-300 bg-[#D6E6FF] dark:border-[#1B3568] dark:bg-[#0B1C3E]">
          {history.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#1E3F78] dark:text-blue-300">
              No generation history recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-blue-300 dark:divide-[#1B3568]">
              {history.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <p className="text-xs text-[#1E3F78] dark:text-blue-300">
                      {item.category} · {item.toolName} · {item.language} ·{' '}
                      <span className="tabular-nums">{item.wordCount || 0} words</span> · {formatTimestamp(item.createdAt)}
                    </p>
                    {item.promptSummary && (
                      <p className="mt-1 text-sm font-semibold text-[#05132E] dark:text-sky-50">
                        {item.promptSummary}
                      </p>
                    )}
                    {item.outputPreview && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#0D244D] dark:text-blue-200">
                        {item.outputPreview}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteHistoryItem(item.id);
                      setHistory((prev) => prev.filter((h) => h.id !== item.id));
                      showToast('History entry removed', 'info');
                    }}
                    aria-label="Delete history entry"
                    className="rounded-lg p-2 text-[#1E3F78] hover:bg-rose-100 hover:text-rose-700 dark:text-blue-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
