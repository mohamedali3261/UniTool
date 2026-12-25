import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { ExportOptions, ImageFormat, PageImage } from './types';
import { downloadDataUrl, downloadUrl as downloadUrlSafe } from '../../utils/download';
export { parsePageRange, uniqueName } from '../../utils/pageRange';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

/** PDF points are 72 per inch. */
export const PDF_BASE_DPI = 72;
/** Preview renders use 108 DPI so cropping and thumbnails stay sharp. */
const PREVIEW_SCALE = 1.5;

export const loadImageAsDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const loadImageToCanvas = (dataUrl: string): Promise<{ dataUrl: string; width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d')!.drawImage(img, 0, 0);
      resolve({ dataUrl: c.toDataURL('image/png'), width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
};

const newCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return { canvas: c, ctx };
};

/** Encode a canvas. WebP falls back to PNG on browsers that cannot encode it. */
export const encodeCanvas = (canvas: HTMLCanvasElement, format: ImageFormat, quality: number): Promise<{ blob: Blob; ext: string }> => {
  const mime = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  const q = format === 'png' ? undefined : quality;
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) return reject(new Error('Failed to encode image'));
      if (blob.type === mime) return resolve({ blob, ext: format === 'jpeg' ? 'jpg' : format });
      // Browser ignored the requested type (e.g. WebP on older Safari): use PNG.
      canvas.toBlob(png => (png ? resolve({ blob: png, ext: 'png' }) : reject(new Error('Failed to encode image'))), 'image/png');
    }, mime, q);
  });
};

const decodeToCanvas = (dataUrl: string): Promise<HTMLCanvasElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { canvas, ctx } = newCanvas(img.width, img.height);
      ctx.drawImage(img, 0, 0);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });

export const loadPdfPages = async (file: File, firstId: number): Promise<PageImage[]> => {
  const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const base = file.name.replace(/\.pdf$/i, '') || 'document';
  const result: PageImage[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: PREVIEW_SCALE });
    const { canvas, ctx } = newCanvas(viewport.width, viewport.height);
    await (page.render as any)({ canvas, canvasContext: ctx, viewport }).promise;
    result.push({
      id: firstId + i - 1,
      dataUrl: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
      name: `${base}_page_${i}`,
      doc,
      pageNumber: i,
    });
  }
  return result;
};

/** Render one PDF page at a given DPI and encode it. */
const renderPdfPage = async (doc: PDFDocumentProxy, pageNumber: number, opts: ExportOptions) => {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: opts.dpi / PDF_BASE_DPI });
  const { canvas, ctx } = newCanvas(viewport.width, viewport.height);
  await (page.render as any)({ canvas, canvasContext: ctx, viewport }).promise;
  return encodeCanvas(canvas, opts.format, opts.quality);
};

/**
 * Export a page. PDF pages are re-rendered at the chosen DPI unless they were
 * cropped, in which case the cropped preview is exported as-is.
 */
export const exportPage = async (page: PageImage, opts: ExportOptions): Promise<{ blob: Blob; ext: string }> => {
  if (page.doc && page.pageNumber && !page.originalDataUrl) {
    return renderPdfPage(page.doc, page.pageNumber, opts);
  }
  const canvas = await decodeToCanvas(page.dataUrl);
  return encodeCanvas(canvas, opts.format, opts.quality);
};

/** Output pixel size of a page at a given DPI (PDF pages) or its preview size (images). */
export const outputSize = async (page: PageImage, dpi: number) => {
  if (page.doc && page.pageNumber && !page.originalDataUrl) {
    const p = await page.doc.getPage(page.pageNumber);
    const vp = p.getViewport({ scale: dpi / PDF_BASE_DPI });
    return { width: Math.round(vp.width), height: Math.round(vp.height) };
  }
  return { width: page.width, height: page.height };
};

/**
 * Kept for API compatibility. Delegates to the Safari-safe helper so data URLs
 * are converted to blobs and the anchor outlives the click.
 */
export const downloadUrl = (url: string, filename: string) => {
  if (url.startsWith('data:')) return downloadDataUrl(url, filename);
  return downloadUrlSafe(url, filename);
};
