import * as pdfjsLib from 'pdfjs-dist';
import { AlignmentType, Document, Packer, Paragraph as DocParagraph, TextRun } from 'docx';
import type { PdfPage, ConvertOptions } from '../types';
import { buildPlainText, countWords, groupItemsToLines, linesToParagraphs, type Paragraph, type RawItem } from './text';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export async function extractPdfPages(file: File): Promise<PdfPage[]> {
  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages: PdfPage[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const items: RawItem[] = content.items
      .filter((it: any) => typeof it.str === 'string')
      .map((it: any) => ({
        str: it.str,
        x: it.transform[4],
        y: it.transform[5],
        width: it.width || 0,
        height: it.height || Math.abs(it.transform[3]) || 10,
      }));
    const paragraphs = linesToParagraphs(groupItemsToLines(items));
    const text = paragraphs.map(p => p.text).join(' ');
    const letters = [...text].filter(ch => /\p{L}/u.test(ch));
    const arabicLetters = letters.filter(ch => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(ch)).length;
    pages.push({
      pageNum: i,
      paragraphs,
      words: countWords(text),
      chars: text.length,
      rtl: letters.length > 0 && arabicLetters / letters.length > 0.3,
    });
  }
  return pages;
}

const FONT = 'Arial';
const SIZE_HALF_POINTS = (pt: number) => pt * 2;

const bodyParagraph = (p: Paragraph, opts: ConvertOptions, pageRtl: boolean, startsPage: boolean) => {
  const rtl = opts.direction === 'rtl' ? true : opts.direction === 'ltr' ? false : (p.rtl || pageRtl);
  return new DocParagraph({
    bidirectional: rtl,
    alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
    pageBreakBefore: startsPage,
    spacing: { before: p.startsNewParagraph ? 200 : 0, after: 160, line: 320 },
    children: [new TextRun({ text: p.text, font: FONT, size: SIZE_HALF_POINTS(opts.fontSize), rightToLeft: rtl })],
  });
};

export async function generateDocxBlob(pages: PdfPage[], opts: ConvertOptions, pageLabel: (n: number) => string): Promise<Blob> {
  const children: DocParagraph[] = [];
  pages.forEach((page, idx) => {
    const breakHere = opts.pageBreaks && idx > 0;
    const pageRtl = opts.direction === 'rtl' ? true : opts.direction === 'ltr' ? false : page.rtl;
    if (opts.pageHeadings) {
      const headingRtl = pageRtl;
      children.push(new DocParagraph({
        bidirectional: headingRtl,
        alignment: headingRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
        pageBreakBefore: breakHere,
        spacing: { after: 200 },
        children: [new TextRun({ text: pageLabel(page.pageNum), bold: true, font: FONT, size: SIZE_HALF_POINTS(opts.fontSize + 2), color: '2563EB', rightToLeft: headingRtl })],
      }));
    }
    if (page.paragraphs.length === 0) {
      children.push(new DocParagraph({ pageBreakBefore: breakHere && !opts.pageHeadings, children: [new TextRun({ text: '', font: FONT })] }));
      return;
    }
    page.paragraphs.forEach((p, i) => {
      children.push(bodyParagraph(p, opts, pageRtl, breakHere && !opts.pageHeadings && i === 0));
    });
  });

  const doc = new Document({
    creator: 'UniTool',
    sections: [{ properties: {}, children }],
  });
  return Packer.toBlob(doc);
}

export function generatePlainTextBlob(pages: PdfPage[], opts: Pick<ConvertOptions, 'pageHeadings'>, pageLabel: (n: number) => string): Blob {
  const text = buildPlainText(pages.map(p => ({ pageNum: p.pageNum, paragraphs: p.paragraphs })), {
    pageHeadings: opts.pageHeadings,
    pageLabel,
  });
  return new Blob([text], { type: 'text/plain;charset=utf-8' });
}

