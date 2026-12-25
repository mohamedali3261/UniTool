import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PdfFile, MergeOptions, ReadFailure } from './types';
import { parsePageRange } from '../../utils/pageRange';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

/** Renders page 1 as a small JPEG data URL. Returns null if rendering fails. */
const renderThumb = async (data: Uint8Array): Promise<string | null> => {
  try {
    const pdf = await pdfjsLib.getDocument({ data: data.slice(0) }).promise;
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = 160 / Math.max(base.width, base.height);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    await page.render({ canvasContext: ctx, viewport }).promise;
    const url = canvas.toDataURL('image/jpeg', 0.8);
    await pdf.destroy();
    return url;
  } catch {
    return null;
  }
};

/**
 * Reads each file on its own so one bad file does not block the rest.
 * Returns the usable files and a list of failures with a reason.
 */
export const readPdfFiles = async (
  fileList: File[],
  startId: number,
): Promise<{ files: PdfFile[]; failed: ReadFailure[] }> => {
  const files: PdfFile[] = [];
  const failed: ReadFailure[] = [];
  for (const file of fileList) {
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      failed.push({ name: file.name, reason: 'notPdf' });
      continue;
    }
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(data);
      files.push({
        id: startId + files.length,
        name: file.name.replace(/\.pdf$/i, ''),
        size: file.size,
        data,
        pageCount: doc.getPageCount(),
        thumb: await renderThumb(data),
        range: '',
      });
    } catch (err) {
      const encrypted = err instanceof Error && /encrypted/i.test(err.message);
      failed.push({ name: file.name, reason: encrypted ? 'protected' : 'corrupt' });
    }
  }
  return { files, failed };
};

/** Returns the 1-based pages that a file contributes, or an error key. */
export const selectedPages = (file: PdfFile): { pages: number[] } | { error: 'empty' | 'invalid' } => {
  if (!file.range.trim()) return { pages: Array.from({ length: file.pageCount }, (_, i) => i + 1) };
  return parsePageRange(file.range, file.pageCount);
};

export const sortByName = (files: PdfFile[]) =>
  [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

export const mergePdfFiles = async (files: PdfFile[], opts: MergeOptions): Promise<Blob> => {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const sel = selectedPages(file);
    if (!('pages' in sel)) continue;
    const src = await PDFDocument.load(file.data);
    const copied = await merged.copyPages(src, sel.pages.map(p => p - 1));
    copied.forEach(p => merged.addPage(p));
  }
  if (opts.pageNumbers) {
    const font = await merged.embedFont(StandardFonts.Helvetica);
    merged.getPages().forEach((page, i) => {
      const { width } = page.getSize();
      const label = String(i + 1);
      const size = 9;
      const w = font.widthOfTextAtSize(label, size);
      page.drawText(label, { x: width / 2 - w / 2, y: 18, size, font, color: rgb(0.4, 0.45, 0.5) });
    });
  }
  const bytes = await merged.save();
  return new Blob([bytes], { type: 'application/pdf' });
};
