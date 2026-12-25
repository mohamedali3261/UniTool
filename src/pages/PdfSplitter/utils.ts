import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import type { SplitFile, SplitMode, SplitPart } from './types';
import { downloadBlob } from '../../utils/download';
import { parsePageRange, uniqueName } from '../../utils/pageRange';

export const readPdfFile = async (f: File): Promise<SplitFile> => {
  const data = new Uint8Array(await f.arrayBuffer());
  const doc = await PDFDocument.load(data);
  return { name: f.name.replace(/\.pdf$/i, ''), data, pageCount: doc.getPageCount() };
};

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * Builds the output files for the chosen mode. Returns an error key when the
 * input is not usable (no pages selected, bad range, or a non-positive N).
 */
export function buildParts(
  file: SplitFile,
  mode: SplitMode,
  selected: Set<number>,
  everyN: number,
  rangeText: string,
): { parts: SplitPart[] } | { error: 'none' | 'every' | 'range' } {
  const total = file.pageCount;
  const base = file.name;
  if (mode === 'extract') {
    const pages = [...selected].sort((a, b) => a - b);
    return pages.length ? { parts: [{ name: `${base}_extract.pdf`, pages }] } : { error: 'none' };
  }
  if (mode === 'remove') {
    const pages = range(1, total).filter(p => !selected.has(p));
    return pages.length ? { parts: [{ name: `${base}_remove.pdf`, pages }] } : { error: 'none' };
  }
  if (mode === 'every') {
    if (!Number.isInteger(everyN) || everyN < 1) return { error: 'every' };
    const parts: SplitPart[] = [];
    for (let start = 1; start <= total; start += everyN) {
      const end = Math.min(total, start + everyN - 1);
      parts.push({ name: `${base}_part-${parts.length + 1}.pdf`, pages: range(start, end) });
    }
    return { parts };
  }
  // ranges: each comma-separated group becomes one file, e.g. "1-3, 4-6, 9"
  const groups = rangeText.split(/[,،;]+/).map(g => g.trim()).filter(Boolean);
  if (groups.length === 0) return { error: 'range' };
  const parts: SplitPart[] = [];
  for (const g of groups) {
    const r = parsePageRange(g, total);
    if ('error' in r) return { error: 'range' };
    parts.push({ name: `${base}_${parts.length + 1}.pdf`, pages: r.pages });
  }
  return { parts };
}

const buildPdf = async (srcData: Uint8Array, pages: number[]): Promise<Blob> => {
  const src = await PDFDocument.load(srcData);
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, pages.map(p => p - 1));
  copied.forEach(p => out.addPage(p));
  return new Blob([await out.save()], { type: 'application/pdf' });
};

/** Downloads one PDF, or a ZIP when there are several parts. */
export async function exportParts(file: SplitFile, parts: SplitPart[]): Promise<boolean> {
  if (parts.length === 1) {
    const blob = await buildPdf(file.data, parts[0].pages);
    return downloadBlob(blob, parts[0].name).ok;
  }
  const zip = new JSZip();
  const used = new Set<string>();
  for (const part of parts) {
    zip.file(uniqueName(part.name, used), await buildPdf(file.data, part.pages));
  }
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  return downloadBlob(blob, `${file.name}_split.zip`).ok;
}
