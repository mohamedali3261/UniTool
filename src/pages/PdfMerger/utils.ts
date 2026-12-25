import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PdfFile, MergeOptions } from './types';
import { parsePageRange } from '../../utils/pageRange';

export const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const readPdfFiles = async (fileList: File[], startId: number): Promise<PdfFile[]> => {
  const out: PdfFile[] = [];
  for (const file of fileList) {
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) continue;
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await PDFDocument.load(data, { ignoreEncryption: false });
    out.push({
      id: startId + out.length,
      name: file.name.replace(/\.pdf$/i, ''),
      size: file.size,
      data,
      pageCount: doc.getPageCount(),
      range: '',
    });
  }
  return out;
};

/** Returns the 1-based pages that a file contributes, or an error key. */
export const selectedPages = (file: PdfFile): { pages: number[] } | { error: 'empty' | 'invalid' } => {
  if (!file.range.trim()) return { pages: Array.from({ length: file.pageCount }, (_, i) => i + 1) };
  return parsePageRange(file.range, file.pageCount);
};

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
    const pages = merged.getPages();
    pages.forEach((page, i) => {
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
