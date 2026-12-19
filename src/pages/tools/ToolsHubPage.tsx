import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { ALL_AI_TOOLS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import type { AIToolDefinition, ToolCategory } from '../../types';

interface ToolsHubPageProps {
  initialCategory?: ToolCategory | 'All';
  title: string;
  subtitle: string;
  onSelectTool: (tool: AIToolDefinition) => void;
}

const CATEGORIES: Array<ToolCategory | 'All'> = [
  'All',
  'AI Writing',
  'SEO Tools',
  'Social Media',
  'Digital Marketing',
  'Business Tools',
  'Productivity',
];

export function ToolsHubPage({
  initialCategory = 'All',
  title,
  subtitle,
  onSelectTool,
}: ToolsHubPageProps) {
  const { platformSettings } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'All'>(initialCategory);

  const disabledSet = useMemo(
    () => new Set(platformSettings.disabledToolIds || []),
    [platformSettings.disabledToolIds]
  );

  const mergedTools = useMemo<AIToolDefinition[]>(() => {
    const customs: AIToolDefinition[] = (platformSettings.customTools || []).map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      shortDescription: c.shortDescription,
      topicLabel: c.topicLabel,
      topicPlaceholder: c.topicPlaceholder,
      isCustom: true,
    }));
    return [...ALL_AI_TOOLS, ...customs].filter((t) => !disabledSet.has(t.id));
  }, [disabledSet, platformSettings.customTools]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedTools.filter((tool) => {
      const catMatch =
        initialCategory !== 'All'
          ? tool.category === initialCategory
          : selectedCategory === 'All' || tool.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.shortDescription.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q)
      );
    });
  }, [mergedTools, initialCategory, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#1E3F78] dark:text-blue-200">{subtitle}</p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-700 dark:text-blue-300" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools by name or purpose..."
            className="w-full rounded-xl border border-blue-400 bg-[#E2EEFF] py-2.5 pr-4 pl-10 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
          />
        </div>
      </div>

      {initialCategory === 'All' && (
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#A9CAFD] p-1.5 dark:bg-[#081633]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-blue-700 text-sky-50 shadow-sm dark:bg-blue-600'
                  : 'text-[#0D244D] hover:text-[#05132E] dark:text-blue-200 dark:hover:text-sky-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-blue-400 bg-[#D6E6FF] p-10 text-center dark:border-[#24447E] dark:bg-[#0B1C3E]">
          <p className="text-sm font-semibold text-[#05132E] dark:text-sky-50">
            No matching AI tools found
          </p>
          <p className="mt-1 text-xs text-[#1E3F78] dark:text-blue-300">
            Try clearing your search filter or browsing another studio category.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool)}
              className="group flex flex-col justify-between rounded-2xl border border-blue-300 bg-[#D6E6FF] p-5 text-left hover:border-blue-600 hover:bg-[#E2EEFF] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:hover:border-sky-400 dark:hover:bg-[#102652] transition-colors"
            >
              <div>
                <p className="text-xs font-medium text-[#1E3F78] dark:text-blue-300">
                  {tool.category}
                  {tool.isSeoTool ? ' · AI Suggestions' : ''}
                </p>
                <h2 className="mt-1.5 font-display text-base font-bold text-[#05132E] group-hover:text-blue-700 dark:text-sky-50 dark:group-hover:text-sky-300">
                  {tool.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#0D244D] dark:text-blue-200">
                  {tool.shortDescription}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-800 dark:text-sky-400">
                Open Tool <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
