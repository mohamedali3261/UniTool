import mammoth from 'mammoth';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { PAGE_MM, MARGIN_MM, type WordPdfOptions } from '../types';

export { downloadBlob } from '../../../utils/download';

const MM_TO_PX = 96 / 25.4;

export interface ConvertedWord {
  html: string;
  warnings: string[];
  /** Share of Arabic letters in the text, used to pick the direction in "auto" mode. */
  arabicShare: number;
}

/** Reads a .docx file and returns HTML plus any conversion warnings (unsupported content). */
export async function convertWordToHtml(file: File): Promise<ConvertedWord> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const warnings = result.messages.map(m => m.message);
  const text = result.value.replace(/<[^>]+>/g, ' ');
  const letters = [...text].filter(ch => /\p{L}/u.test(ch));
  const arabic = letters.filter(ch => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(ch)).length;
  return { html: result.value, warnings, arabicShare: letters.length ? arabic / letters.length : 0 };
}

/** Pixel size of the sheet for the chosen paper, orientation and margins (CSS px at 96 dpi). */
export function sheetGeometry(opts: WordPdfOptions) {
  const base = PAGE_MM[opts.pageSize];
  const wMm = opts.landscape ? base.h : base.w;
  const hMm = opts.landscape ? base.w : base.h;
  const margin = MARGIN_MM[opts.margin];
  return {
    widthPx: Math.round(wMm * MM_TO_PX),
    minHeightPx: Math.round(hMm * MM_TO_PX),
    /** Horizontal padding only: top and bottom margins are added per page while slicing. */
    paddingPx: Math.round(margin * MM_TO_PX),
    wMm,
    hMm,
    margin,
  };
}

/**
 * Renders the sheet element to PDF pages. The element already has the page's
 * width and margins as padding, so each slice is a full-width band of the page.
 */
export async function generatePdfBlob(element: HTMLElement, opts: WordPdfOptions): Promise<{ blob: Blob; pages: number }> {
  const canvas = await html2canvas(element, {
    scale: opts.quality,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
  });

  const geo = sheetGeometry(opts);
  const pdf = new jsPDF({
    orientation: opts.landscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: opts.pageSize,
  });

  const pageW = geo.wMm;
  const pageH = geo.hMm;
  const usableH = pageH - geo.margin * 2;
  const contentW = pageW - geo.margin * 2;
  // The canvas is already scaled by `quality`; map its width to the usable content width.
  const pxPerMm = canvas.width / pageW;
  const sliceHeightPx = Math.floor(usableH * pxPerMm);

  let sourceY = 0;
  let first = true;
  while (sourceY < canvas.height) {
    if (!first) pdf.addPage();
    first = false;
    const h = Math.min(sliceHeightPx, canvas.height - sourceY);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = h;
    const ctx = slice.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, slice.width, h);
      ctx.drawImage(canvas, 0, sourceY, canvas.width, h, 0, 0, canvas.width, h);
    }
    const hMm = h / pxPerMm;
    pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', geo.margin, geo.margin, contentW, hMm);
    sourceY += h;
  }

  return { blob: pdf.output('blob'), pages: pdf.getNumberOfPages() };
}
