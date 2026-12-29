import { removeBackground, type Config } from '@imgly/background-removal';
import { fitWithin } from './alpha';

/** precise = larger ISNet model (best edges). fast = smaller model (quicker first run). */
export type ModelChoice = 'precise' | 'fast';

/** Longest side and total pixels we process. Above this, phones run out of memory or canvas breaks (iOS). */
export const MAX_SIDE = 4096;
export const MAX_PIXELS = 16_000_000;

export interface Decoded {
  /** RGBA pixels at the processing size. */
  data: ImageData;
  /** The PNG the model receives (same size as `data`). */
  png: Blob;
  originalWidth: number;
  originalHeight: number;
  scaled: boolean;
}

/**
 * Where the model files come from. In production this is the library's CDN
 * (default). For local development, set VITE_BG_MODEL_PUBLIC_PATH to a path
 * such as "/bg-model/". The browser worker needs an absolute URL, so a leading
 * slash is resolved against the current origin.
 */
export function modelPublicPath(): string | undefined {
  const configured = (import.meta.env.VITE_BG_MODEL_PUBLIC_PATH as string | undefined)?.trim();
  if (!configured) return undefined;
  if (/^https?:\/\//.test(configured)) return configured.endsWith('/') ? configured : `${configured}/`;
  const path = configured.startsWith('/') ? configured : `/${configured}`;
  return `${window.location.origin}${path.endsWith('/') ? path : `${path}/`}`;
}

/** Decode any browser-readable image, cap its size, and produce the PNG for the model. */
export async function decodeImage(file: File): Promise<Decoded> {
  const bitmap = await createImageBitmap(file);
  try {
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;
    const fit = fitWithin(originalWidth, originalHeight, MAX_SIDE, MAX_PIXELS);
    const canvas = document.createElement('canvas');
    canvas.width = fit.w;
    canvas.height = fit.h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('canvas-unavailable');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, fit.w, fit.h);
    const data = ctx.getImageData(0, 0, fit.w, fit.h);
    const png = await canvasToBlob(canvas, 'image/png');
    return { data, png, originalWidth, originalHeight, scaled: fit.scaled };
  } finally {
    bitmap.close();
  }
}

export interface SegmentProgress {
  stage: 'download' | 'compute';
  ratio: number;
}

/** Runs the model and returns the alpha channel at the same size as `png`. */
export async function segment(
  png: Blob,
  width: number,
  height: number,
  model: ModelChoice,
  onProgress: (p: SegmentProgress) => void,
): Promise<Uint8ClampedArray> {
  const config: Config = {
    model: model === 'precise' ? 'medium' : 'small',
    output: { format: 'image/png', quality: 1 },
    progress: (key, current, total) => {
      const ratio = total > 0 ? current / total : 0;
      onProgress({ stage: key.startsWith('fetch') ? 'download' : 'compute', ratio });
    },
  };
  const publicPath = modelPublicPath();
  if (publicPath) config.publicPath = publicPath;

  const resultBlob = await removeBackground(png, config);
  const bitmap = await createImageBitmap(resultBlob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('canvas-unavailable');
    ctx.drawImage(bitmap, 0, 0, width, height);
    const px = ctx.getImageData(0, 0, width, height).data;
    const alpha = new Uint8ClampedArray(width * height);
    for (let i = 0, p = 3; i < alpha.length; i++, p += 4) alpha[i] = px[p];
    return alpha;
  } finally {
    bitmap.close();
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('encode-failed'))), type, quality);
  });
}
