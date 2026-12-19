import React, { useMemo, useState } from 'react';
import { Check, CheckSquare, Copy, Square } from 'lucide-react';

export interface OutlineHeading {
  id: string;
  level: 1 | 2 | 3 | 4;
  text: string;
}

export interface DocumentStructureMetrics {
  words: number;
  chars: number;
  readingMinutes: number;
  headingsCount: number;
  tablesCount: number;
  listItemsCount: number;
  outline: OutlineHeading[];
}

function slugifyHeading(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09FF\u0600-\u06FF]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `sec-${index}-${base || 'section'}`;
}

export function analyzeDocumentStructure(markdown: string): DocumentStructureMetrics {
  const trimmed = markdown.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const chars = markdown.length;
  const readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  const lines = markdown.split(/\r?\n/);
  const outline: OutlineHeading[] = [];
  let tablesCount = 0;
  let listItemsCount = 0;
  let inCode = false;
  let inTable = false;

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inCode = !inCode;
      inTable = false;
      return;
    }
    if (inCode) return;

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      inTable = false;
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const text = headingMatch[2].replace(/\*\*|`/g, '').trim();
      outline.push({ id: slugifyHeading(text, idx), level, text });
      return;
    }

    if (line.startsWith('|') && line.endsWith('|')) {
      if (!inTable) {
        tablesCount += 1;
        inTable = true;
      }
      return;
    }
    inTable = false;

    if (/^([-*+]|\d+\.)\s+/.test(line)) {
      listItemsCount += 1;
    }
  });

  return {
    words,
    chars,
    readingMinutes,
    headingsCount: outline.length,
    tablesCount,
    listItemsCount,
    outline,
  };
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `inl-${keyCounter++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key} className="font-bold text-[#05132E] dark:text-sky-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key} className="italic text-[#0D244D] dark:text-sky-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key}
          className="rounded-md border border-blue-300 bg-[#C4DCFF] px-1.5 py-0.5 font-mono text-[0.85em] font-semibold text-[#05132E] dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeHttpUrl(linkMatch[2])) {
        tokens.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-800 underline decoration-blue-500/60 underline-offset-2 hover:text-blue-950 dark:text-sky-400 dark:hover:text-sky-300"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(linkMatch ? linkMatch[1] : token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparatorRow(line: string): boolean {
  const cells = splitTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function CodeBlockCard({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-blue-400 bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#081533]">
      <div className="flex items-center justify-between border-b border-blue-300 bg-[#B2D0FF] px-3.5 py-2 text-xs dark:border-[#1B3568] dark:bg-[#0D214A]">
        <span className="font-mono font-semibold uppercase text-[#061634] dark:text-sky-300">
          {lang || 'template / snippet'}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-md border border-blue-400 bg-[#E2EEFF] px-2 py-0.5 text-[11px] font-semibold text-[#061634] hover:bg-[#D6E6FF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy Block'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#061634] dark:text-sky-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface FormattedDocumentViewProps {
  content: string;
  dir?: 'ltr' | 'rtl';
}

export function FormattedDocumentView({ content, dir = 'ltr' }: FormattedDocumentViewProps) {
  const blocks = useMemo(() => {
    const lines = content.split(/\r?\n/);
    const elements: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Fenced Code Block
      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i += 1;
        }
        i += 1;
        elements.push(<CodeBlockCard key={`code-${i}`} lang={lang} code={codeLines.join('\n')} />);
        continue;
      }

      // Horizontal Rule
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        elements.push(<hr key={`hr-${i}`} className="my-6 border-blue-300 dark:border-[#1B3568]" />);
        i += 1;
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length as 1 | 2 | 3 | 4;
        const rawText = headingMatch[2];
        const cleanId = slugifyHeading(rawText.replace(/\*\*|`/g, ''), i);
        if (level === 1) {
          elements.push(
            <h1
              key={`h1-${i}`}
              id={cleanId}
              className="mb-4 rounded-xl border border-blue-400 bg-[#C4DCFF] px-4 py-3 font-display text-xl font-bold tracking-tight text-[#05132E] sm:text-2xl dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            >
              {renderInline(rawText)}
            </h1>
          );
        } else if (level === 2) {
          elements.push(
            <h2
              key={`h2-${i}`}
              id={cleanId}
              className="mt-7 mb-3 border-b border-blue-300 pb-2 font-display text-lg font-bold tracking-tight text-[#05132E] dark:border-[#1B3568] dark:text-sky-100"
            >
              {renderInline(rawText)}
            </h2>
          );
        } else if (level === 3) {
          elements.push(
            <h3
              key={`h3-${i}`}
              id={cleanId}
              className="mt-5 mb-2 font-display text-base font-bold text-blue-900 dark:text-sky-300"
            >
              {renderInline(rawText)}
            </h3>
          );
        } else {
          elements.push(
            <h4
              key={`h4-${i}`}
              id={cleanId}
              className="mt-4 mb-1.5 text-sm font-bold uppercase tracking-wide text-blue-800 dark:text-sky-400"
            >
              {renderInline(rawText)}
            </h4>
          );
        }
        i += 1;
        continue;
      }

      // Markdown Table
      if (
        trimmed.startsWith('|') &&
        trimmed.includes('|', 1) &&
        i + 1 < lines.length &&
        isTableSeparatorRow(lines[i + 1])
      ) {
        const headers = splitTableCells(trimmed);
        i += 2; // skip header & separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(splitTableCells(lines[i]));
          i += 1;
        }
        elements.push(
          <div
            key={`tbl-${i}`}
            className="my-5 overflow-x-auto rounded-xl border border-blue-400 bg-[#E2EEFF] dark:border-[#24447E] dark:bg-[#081533]"
          >
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-blue-400 bg-[#B2D0FF] dark:border-[#24447E] dark:bg-[#102652]">
                  {headers.map((h, hIdx) => (
                    <th
                      key={`th-${hIdx}`}
                      className="px-4 py-2.5 font-display text-xs font-bold text-[#05132E] dark:text-sky-50"
                    >
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-300 dark:divide-[#1B3568]">
                {rows.map((row, rIdx) => (
                  <tr
                    key={`tr-${rIdx}`}
                    className={
                      rIdx % 2 === 1
                        ? 'bg-[#D6E6FF]/75 dark:bg-[#0B1C3E]/90'
                        : 'bg-[#E2EEFF] dark:bg-[#081533]'
                    }
                  >
                    {headers.map((_, cIdx) => (
                      <td
                        key={`td-${rIdx}-${cIdx}`}
                        className="px-4 py-2.5 align-top text-[#0D244D] dark:text-blue-100"
                      >
                        {renderInline(row[cIdx] || '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Blockquote Callout
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i += 1;
        }
        elements.push(
          <blockquote
            key={`bq-${i}`}
            className="my-4 rounded-r-xl border-l-4 border-blue-700 bg-[#C4DCFF] px-4 py-3 text-sm leading-relaxed text-[#061634] dark:border-sky-400 dark:bg-[#0F244D] dark:text-sky-100"
          >
            {quoteLines.map((qLine, qIdx) => (
              <p key={`bqp-${qIdx}`} className={qIdx > 0 ? 'mt-1.5' : ''}>
                {renderInline(qLine)}
              </p>
            ))}
          </blockquote>
        );
        continue;
      }

      // Unordered / Checklist Items
      if (/^[-*+]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
          i += 1;
        }
        elements.push(
          <ul key={`ul-${i}`} className="my-3.5 space-y-2 pl-1">
            {items.map((item, itemIdx) => {
              const checkDone = item.match(/^\[[xX]\]\s+(.+)$/);
              const checkOpen = item.match(/^\[\s?\]\s+(.+)$/);
              if (checkDone || checkOpen) {
                const label = (checkDone || checkOpen)![1];
                return (
                  <li
                    key={`chk-${itemIdx}`}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#0D244D] dark:text-blue-100"
                  >
                    {checkDone ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-sky-400" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-sky-400" />
                    )}
                    <span>{renderInline(label)}</span>
                  </li>
                );
              }
              return (
                <li
                  key={`li-${itemIdx}`}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#0D244D] dark:text-blue-100"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-700 dark:bg-sky-400" />
                  <span>{renderInline(item)}</span>
                </li>
              );
            })}
          </ul>
        );
        continue;
      }

      // Ordered List
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: Array<{ num: string; text: string }> = [];
        while (i < lines.length) {
          const m = lines[i].trim().match(/^(\d+)\.\s+(.+)$/);
          if (!m) break;
          items.push({ num: m[1], text: m[2] });
          i += 1;
        }
        elements.push(
          <ol key={`ol-${i}`} className="my-3.5 space-y-2.5 pl-1">
            {items.map((item, itemIdx) => (
              <li
                key={`oli-${itemIdx}`}
                className="flex items-start gap-3 text-sm leading-relaxed text-[#0D244D] dark:text-blue-100"
              >
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-700 text-[11px] font-bold text-sky-50 tabular-nums dark:bg-blue-600">
                  {item.num}
                </span>
                <span>{renderInline(item.text)}</span>
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Standard Paragraph (coalesce consecutive plain lines)
      const paraLines: string[] = [trimmed];
      i += 1;
      while (i < lines.length) {
        const next = lines[i].trim();
        if (
          !next ||
          next.startsWith('#') ||
          next.startsWith('>') ||
          next.startsWith('```') ||
          /^[-*+]\s+/.test(next) ||
          /^\d+\.\s+/.test(next) ||
          /^(-{3,}|\*{3,}|_{3,})$/.test(next) ||
          (next.startsWith('|') && next.includes('|', 1))
        ) {
          break;
        }
        paraLines.push(next);
        i += 1;
      }

      elements.push(
        <p
          key={`p-${i}`}
          className="my-3 text-sm leading-7 text-[#0D244D] dark:text-blue-100"
        >
          {renderInline(paraLines.join(' '))}
        </p>
      );
    }

    return elements;
  }, [content]);

  return (
    <article dir={dir} className="max-w-none space-y-1">
      {blocks}
    </article>
  );
}
