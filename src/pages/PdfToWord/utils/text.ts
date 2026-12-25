/* Pure text helpers: no PDF.js or docx imports, so they can be unit-tested. */

export interface RawItem {
  str: string;
  /** x and y in PDF user space (origin bottom-left). */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextLine {
  text: string;
  y: number;
  height: number;
}

export interface Paragraph {
  text: string;
  /** Vertical gap above the paragraph is larger than a normal line gap. */
  startsNewParagraph: boolean;
  rtl: boolean;
}

const ARABIC_LETTER = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN_LETTER = /[A-Za-z\u00C0-\u024F]/;

export const isArabicText = (text: string): boolean => {
  let arabic = 0;
  let latin = 0;
  for (const ch of text) {
    if (ARABIC_LETTER.test(ch)) arabic++;
    else if (LATIN_LETTER.test(ch)) latin++;
  }
  return arabic > 0 && arabic >= latin;
};

export const countWords = (text: string): number => (text.trim() ? text.trim().split(/\s+/).length : 0);

/**
 * Group text items into visual lines. Items whose baselines are within
 * half a line height share a line. Lines are returned top to bottom.
 */
export const groupItemsToLines = (items: RawItem[]): TextLine[] => {
  const usable = items.filter(it => it.str.trim().length > 0);
  // Top to bottom: higher y first. Within the same y, keep content-stream order.
  const sorted = usable
    .map((it, index) => ({ it, index }))
    .sort((a, b) => (b.it.y - a.it.y) || (a.index - b.index));

  const clusters: { y: number; height: number; items: { it: RawItem; index: number }[] }[] = [];
  for (const entry of sorted) {
    const tolerance = Math.max(1.5, Math.min(entry.it.height || 10, 14) * 0.5);
    const current = clusters[clusters.length - 1];
    if (current && Math.abs(current.y - entry.it.y) <= tolerance) {
      current.items.push(entry);
    } else {
      clusters.push({ y: entry.it.y, height: entry.it.height || 10, items: [entry] });
    }
  }

  return clusters.map(cluster => {
    const ordered = isArabicText(cluster.items.map(e => e.it.str).join(''))
      ? cluster.items // Arabic keeps logical (content-stream) order
      : [...cluster.items].sort((a, b) => a.it.x - b.it.x);
    let text = '';
    let prev: RawItem | null = null;
    for (const { it } of ordered) {
      if (prev) {
        const gap = it.x - (prev.x + prev.width);
        // Glue fragments that touch; add a space when there is a visible gap.
        if (gap > Math.max(1, prev.height * 0.15) && !text.endsWith(' ') && !it.str.startsWith(' ')) text += ' ';
      }
      text += it.str;
      prev = it;
    }
    return { text: text.replace(/\s+/g, ' ').trim(), y: cluster.y, height: cluster.height };
  }).filter(line => line.text.length > 0);
};

/** Merge lines into paragraphs. A gap clearly larger than the typical line gap starts a new paragraph. */
export const linesToParagraphs = (lines: TextLine[]): Paragraph[] => {
  if (lines.length === 0) return [];
  const gaps: number[] = [];
  for (let i = 1; i < lines.length; i++) gaps.push(lines[i - 1].y - lines[i].y);
  const positive = gaps.filter(g => g > 0).sort((a, b) => a - b);
  const typical = positive.length ? positive[Math.floor(positive.length / 2)] : 0;

  const paragraphs: Paragraph[] = [];
  let current: { parts: string[]; startsNewParagraph: boolean } | null = null;
  lines.forEach((line, i) => {
    const gap = i === 0 ? 0 : gaps[i - 1];
    const newParagraph = i === 0 || (typical > 0 && gap > typical * 1.6);
    if (newParagraph && current) {
      paragraphs.push(finish(current));
      current = null;
    }
    if (!current) current = { parts: [], startsNewParagraph: newParagraph };
    current.parts.push(line.text);
  });
  if (current) paragraphs.push(finish(current));
  return paragraphs;

  function finish(c: { parts: string[]; startsNewParagraph: boolean }): Paragraph {
    const text = c.parts.join(' ').replace(/\s+/g, ' ').trim();
    return { text, startsNewParagraph: c.startsNewParagraph, rtl: isArabicText(text) };
  }
};

export interface PlainPage {
  pageNum: number;
  paragraphs: Paragraph[];
}

/** Plain text export: page markers, paragraphs separated by blank lines, UTF-8 BOM for Arabic in Notepad. */
export const buildPlainText = (pages: PlainPage[], opts: { pageHeadings: boolean; pageLabel: (n: number) => string }): string => {
  const blocks: string[] = [];
  for (const page of pages) {
    if (opts.pageHeadings) blocks.push(`--- ${opts.pageLabel(page.pageNum)} ---`);
    for (const p of page.paragraphs) blocks.push(p.text);
    if (page.paragraphs.length === 0) blocks.push('');
  }
  return '\uFEFF' + blocks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
};
