import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';

export type ExportFormat = 'txt' | 'md' | 'pdf' | 'docx';

function sanitizeFileName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0980-\u09FF\u0600-\u06FF]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'rubay-content-writer'
  );
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function parseBoldRuns(text: string, baseSize = 22, color?: string): TextRun[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return new TextRun({ text: part.slice(2, -2), bold: true, size: baseSize, color });
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return new TextRun({ text: part.slice(1, -1), font: 'Courier New', size: baseSize - 2, color: '1D4ED8' });
    }
    return new TextRun({ text: part, size: baseSize, color });
  });
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

export async function exportContentFile(params: {
  title: string;
  content: string;
  format: ExportFormat;
  subtitle?: string;
}): Promise<void> {
  const baseName = sanitizeFileName(params.title);
  const cleanTitle = params.title.trim() || "It's Rubay Content Writer";
  const body = params.content || '';

  if (params.format === 'txt') {
    const cleanLines = body
      .split(/\r?\n/)
      .map((line) => stripInlineMarkdown(line.replace(/^#{1,4}\s+/, '').replace(/^>\s?/, 'NOTE: ')))
      .join('\n');
    const text = `${cleanTitle}\n${params.subtitle ? `${params.subtitle}\n` : ''}${'='.repeat(40)}\n\n${cleanLines}`;
    triggerBlobDownload(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${baseName}.txt`);
    return;
  }

  if (params.format === 'md') {
    const md = `# ${cleanTitle}\n\n${params.subtitle ? `> ${params.subtitle}\n\n` : ''}${body}`;
    triggerBlobDownload(new Blob([md], { type: 'text/markdown;charset=utf-8' }), `${baseName}.md`);
    return;
  }

  if (params.format === 'docx') {
    const lines = body.split(/\r?\n/);
    const children: Paragraph[] = [
      new Paragraph({
        heading: HeadingLevel.TITLE,
        children: [new TextRun({ text: cleanTitle, bold: true, size: 34, color: '1E3A8A' })],
        spacing: { after: 160 },
      }),
    ];

    if (params.subtitle) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: params.subtitle, italics: true, size: 20, color: '2563EB' })],
          spacing: { after: 240 },
        })
      );
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        children.push(new Paragraph({ children: [], spacing: { after: 80 } }));
        continue;
      }
      if (/^#{1}\s+/.test(line)) {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            children: [new TextRun({ text: stripInlineMarkdown(line.replace(/^#\s+/, '')), bold: true, size: 28, color: '1E3A8A' })],
            spacing: { before: 220, after: 120 },
          })
        );
      } else if (/^#{2}\s+/.test(line)) {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            children: [new TextRun({ text: stripInlineMarkdown(line.replace(/^##\s+/, '')), bold: true, size: 26, color: '1D4ED8' })],
            spacing: { before: 180, after: 100 },
          })
        );
      } else if (/^#{3,4}\s+/.test(line)) {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_3,
            children: [new TextRun({ text: stripInlineMarkdown(line.replace(/^#{3,4}\s+/, '')), bold: true, size: 23, color: '2563EB' })],
            spacing: { before: 140, after: 80 },
          })
        );
      } else if (/^[-*+]\s+/.test(line)) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: parseBoldRuns(line.replace(/^[-*+]\s+/, ''), 22),
            spacing: { after: 80 },
          })
        );
      } else if (/^>\s?/.test(line)) {
        children.push(
          new Paragraph({
            indent: { left: 480 },
            children: parseBoldRuns(line.replace(/^>\s?/, ''), 21, '1E40AF'),
            spacing: { before: 80, after: 100 },
          })
        );
      } else if (/^```/.test(line) || /^(-{3,}|\*{3,})$/.test(line)) {
        continue;
      } else {
        children.push(
          new Paragraph({
            children: parseBoldRuns(line, 22),
            spacing: { after: 120 },
          })
        );
      }
    }

    const doc = new Document({ sections: [{ children }] });
    const blob = await Packer.toBlob(doc);
    triggerBlobDownload(blob, `${baseName}.docx`);
    return;
  }

  if (params.format === 'pdf') {
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 48;
    const maxWidth = pageWidth - margin * 2;
    let y = 56;

    const ensurePageSpace = (needed = 20) => {
      if (y + needed > pageHeight - margin) {
        pdf.addPage();
        y = margin;
      }
    };

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(17);
    pdf.setTextColor(30, 58, 138);
    const titleLines = pdf.splitTextToSize(cleanTitle, maxWidth) as string[];
    pdf.text(titleLines, margin, y);
    y += titleLines.length * 22 + 4;

    if (params.subtitle) {
      pdf.setFont('helvetica', 'italic');
      pdf.setFontSize(10);
      pdf.setTextColor(37, 99, 235);
      pdf.text(params.subtitle, margin, y);
      y += 22;
    }

    const rawLines = body.split(/\r?\n/);
    for (const rawLine of rawLines) {
      const line = rawLine.trim();
      if (!line) {
        y += 8;
        continue;
      }
      if (/^```/.test(line)) continue;
      if (/^(-{3,}|\*{3,})$/.test(line)) {
        ensurePageSpace(14);
        pdf.setDrawColor(147, 197, 253);
        pdf.line(margin, y, pageWidth - margin, y);
        y += 14;
        continue;
      }

      if (/^#{1,2}\s+/.test(line)) {
        ensurePageSpace(28);
        y += 6;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(line.startsWith('# ') ? 14 : 12.5);
        pdf.setTextColor(30, 58, 138);
        const hLines = pdf.splitTextToSize(stripInlineMarkdown(line.replace(/^#{1,2}\s+/, '')), maxWidth) as string[];
        for (const hl of hLines) {
          ensurePageSpace(18);
          pdf.text(hl, margin, y);
          y += 17;
        }
        y += 4;
      } else if (/^#{3,4}\s+/.test(line)) {
        ensurePageSpace(22);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(11);
        pdf.setTextColor(29, 78, 216);
        const hLines = pdf.splitTextToSize(stripInlineMarkdown(line.replace(/^#{3,4}\s+/, '')), maxWidth) as string[];
        for (const hl of hLines) {
          ensurePageSpace(16);
          pdf.text(hl, margin, y);
          y += 15;
        }
      } else {
        const clean = stripInlineMarkdown(
          line.replace(/^[-*+]\s+/, '• ').replace(/^>\s?/, 'Insight: ')
        );
        pdf.setFont('helvetica', line.startsWith('>') ? 'italic' : 'normal');
        pdf.setFontSize(10.5);
        pdf.setTextColor(15, 23, 42);
        const wrapped = pdf.splitTextToSize(clean, maxWidth) as string[];
        for (const wl of wrapped) {
          ensurePageSpace(15);
          pdf.text(wl, margin, y);
          y += 15;
        }
      }
    }
    pdf.save(`${baseName}.pdf`);
  }
}
