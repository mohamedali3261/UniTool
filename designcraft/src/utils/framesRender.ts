import { fabric } from 'fabric';
import type { CanvasPage } from '../types';
import { computeBoardBounds } from './frames';
import { initFabricDefaults } from './fabricHelpers';
import { deviceRasterBudget, rasterWithinBudget } from './rasterBudget';
import { downloadFile } from './download';

function sanitizeFilePart(name: string, index: number): string {
  const cleaned = (name || `frame-${index + 1}`)
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  const prefix = String(index + 1).padStart(2, '0');
  return `${prefix}-${cleaned || `frame-${index + 1}`}`;
}

function cloneJson(data: any): any {
  if (!data || typeof data !== 'object') return { background: '#FFFFFF', objects: [] };
  return JSON.parse(JSON.stringify(data));
}

function loadStaticCanvas(
  frame: CanvasPage,
  scale: number
): Promise<{ staticCanvas: fabric.StaticCanvas; element: HTMLCanvasElement; width: number; height: number }> {
  initFabricDefaults();
  const w = Math.max(1, Math.round(frame.width));
  const h = Math.max(1, Math.round(frame.height));
  const outW = Math.max(1, Math.round(w * scale));
  const outH = Math.max(1, Math.round(h * scale));
  const el = document.createElement('canvas');
  el.width = outW;
  el.height = outH;

  const staticCanvas = new fabric.StaticCanvas(el, {
    width: outW,
    height: outH,
    backgroundColor: '#FFFFFF',
    enableRetinaScaling: false,
    renderOnAddRemove: false,
  });

  const payload = cloneJson(frame.canvasData);
  return new Promise((resolve) => {
    staticCanvas.loadFromJSON(payload, () => {
      try {
        staticCanvas.setZoom(scale);
        staticCanvas.setDimensions({ width: outW, height: outH });
        const ctx = staticCanvas.getContext();
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
        }
        if (payload.background && typeof payload.background === 'string' && !staticCanvas.backgroundColor) {
          staticCanvas.setBackgroundColor(payload.background, () => {});
        }
        staticCanvas.renderAll();
      } catch (err) {
        console.warn('Static frame render error:', err);
      }
      resolve({ staticCanvas, element: el, width: outW, height: outH });
    });
  });
}

export async function renderFramePreviewDataUrl(
  frame: CanvasPage,
  maxEdge = 1600,
  format: 'png' | 'jpeg' | 'webp' = 'png',
  quality = 0.94
): Promise<string> {
  const maxDim = Math.max(1, frame.width, frame.height);
  let scale = Math.min(2, maxEdge / maxDim);
  const budget = deviceRasterBudget();
  if (!rasterWithinBudget(frame.width, frame.height, scale, budget)) {
    scale = Math.min(1, 1000 / maxDim);
  }
  const { staticCanvas, element } = await loadStaticCanvas(frame, scale);
  try {
    return element.toDataURL(`image/${format === 'jpeg' ? 'jpeg' : format}`, quality);
  } finally {
    staticCanvas.dispose();
    element.width = element.height = 1;
  }
}

export async function renderFrameBlob(
  frame: CanvasPage,
  format: 'png' | 'jpeg' | 'webp' = 'png',
  quality = 0.95,
  multiplier = 1
): Promise<Blob> {
  if (!rasterWithinBudget(frame.width, frame.height, multiplier, deviceRasterBudget())) {
    throw Error('RASTER_SIZE_LIMIT');
  }
  const { staticCanvas, element } = await loadStaticCanvas(frame, multiplier);
  try {
    return await new Promise<Blob>((resolve, reject) => {
      element.toBlob(
        (blob) => (blob ? resolve(blob) : reject(Error('RASTER_ENCODING_FAILED'))),
        `image/${format === 'jpeg' ? 'jpeg' : format}`,
        quality
      );
    });
  } finally {
    staticCanvas.dispose();
    element.width = element.height = 1;
  }
}

export async function renderFrameSvg(frame: CanvasPage): Promise<string> {
  const { staticCanvas, element } = await loadStaticCanvas(frame, 1);
  try {
    return staticCanvas.toSVG({
      suppressPreamble: false,
      width: frame.width,
      height: frame.height,
      viewBox: { x: 0, y: 0, width: frame.width, height: frame.height },
    });
  } finally {
    staticCanvas.dispose();
    element.width = element.height = 1;
  }
}

export async function exportAllFramesZip(
  frames: CanvasPage[],
  format: 'png' | 'jpeg' | 'webp' | 'svg',
  quality: number,
  multiplier: number,
  archiveTitle: string
): Promise<void> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const ext = format === 'jpeg' ? 'jpg' : format;

  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    const baseName = sanitizeFilePart(frame.title, i);
    if (format === 'svg') {
      const svg = await renderFrameSvg(frame);
      zip.file(`${baseName}.svg`, svg);
    } else {
      const blob = await renderFrameBlob(frame, format, quality, multiplier);
      zip.file(`${baseName}.${ext}`, blob);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  downloadFile(zipBlob, `${(archiveTitle || 'designs').trim()}-frames.zip`);
}

export async function exportAllFramesPdf(
  frames: CanvasPage[],
  archiveTitle: string
): Promise<void> {
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  pdf.setTitle(archiveTitle || 'designs');
  const budget = deviceRasterBudget();

  for (const frame of frames) {
    const w = Math.max(1, frame.width);
    const h = Math.max(1, frame.height);
    const mult = Math.min(
      2,
      Math.sqrt((budget * 0.9) / (w * h)),
      16384 / Math.max(w, h)
    );
    const pngBlob = await renderFrameBlob(frame, 'png', 1, Math.max(0.25, mult));
    const embedded = await pdf.embedPng(await pngBlob.arrayBuffer());
    const page = pdf.addPage([w * 0.75, h * 0.75]);
    page.drawImage(embedded, { x: 0, y: 0, width: w * 0.75, height: h * 0.75 });
  }

  const bytes = await pdf.save();
  downloadFile(
    new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }),
    `${(archiveTitle || 'designs').trim()}-all-frames.pdf`
  );
}

export async function exportCompositeBoardBlob(
  frames: CanvasPage[],
  format: 'png' | 'jpeg' | 'webp' = 'png',
  quality = 0.95,
  multiplier = 1
): Promise<Blob> {
  const pad = 80;
  const headerH = 38;
  const bounds = computeBoardBounds(frames);
  const totalW = bounds.width + pad * 2;
  const totalH = bounds.height + pad * 2 + headerH;

  const budget = deviceRasterBudget();
  const maxSafeScale = Math.min(
    multiplier,
    Math.sqrt((budget * 0.92) / Math.max(1, totalW * totalH)),
    16384 / Math.max(1, totalW, totalH)
  );
  const scale = Math.max(0.1, maxSafeScale);

  const surface = document.createElement('canvas');
  surface.width = Math.max(1, Math.round(totalW * scale));
  surface.height = Math.max(1, Math.round(totalH * scale));
  const ctx = surface.getContext('2d');
  if (!ctx) throw Error('CANVAS_CONTEXT_FAILED');

  try {
    ctx.fillStyle = format === 'jpeg' ? '#e2e8f0' : '#0f172a';
    ctx.fillRect(0, 0, surface.width, surface.height);

    for (const frame of frames) {
      const fx = Math.round((frame.x - bounds.minX + pad) * scale);
      const fy = Math.round((frame.y - bounds.minY + pad + headerH) * scale);
      const fw = Math.max(1, Math.round(frame.width * scale));
      const fh = Math.max(1, Math.round(frame.height * scale));

      // Frame label above artboard
      const fontSize = Math.max(11, Math.min(20, Math.round(16 * scale)));
      ctx.save();
      ctx.fillStyle = format === 'jpeg' ? '#334155' : '#94a3b8';
      ctx.font = `600 ${fontSize}px Cairo, Inter, sans-serif`;
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${frame.title} (${Math.round(frame.width)}×${Math.round(frame.height)})`, fx, fy - Math.max(4, Math.round(8 * scale)));
      ctx.restore();

      const frameBlob = await renderFrameBlob(frame, 'png', 1, scale);
      const bmp = await createImageBitmap(frameBlob);
      try {
        ctx.drawImage(bmp, fx, fy, fw, fh);
      } finally {
        bmp.close();
      }
    }

    return await new Promise<Blob>((resolve, reject) => {
      surface.toBlob(
        (blob) => (blob ? resolve(blob) : reject(Error('RASTER_ENCODING_FAILED'))),
        `image/${format === 'jpeg' ? 'jpeg' : format}`,
        quality
      );
    });
  } finally {
    surface.width = surface.height = 1;
  }
}

export async function embedRemoteImagesInCanvasData(canvasData: any): Promise<any> {
  if (!canvasData || !Array.isArray(canvasData.objects)) return canvasData;
  const copy = cloneJson(canvasData);

  const processList = async (objs: any[]) => {
    for (const o of objs) {
      if (o?.type === 'image' && typeof o.src === 'string' && !/^data:image\//i.test(o.src)) {
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              const temp = document.createElement('canvas');
              temp.width = img.naturalWidth || img.width || 1;
              temp.height = img.naturalHeight || img.height || 1;
              try {
                const c = temp.getContext('2d');
                if (!c) { reject(Error('CANVAS')); return; }
                c.drawImage(img, 0, 0);
                resolve(temp.toDataURL('image/png'));
              } catch (err) { reject(err); }
              finally { temp.width = temp.height = 1; }
            };
            img.onerror = () => reject(Error('IMAGE_LOAD'));
            img.src = o.src;
          });
          o.src = dataUrl;
          if ('_originalSrc' in o) o._originalSrc = dataUrl;
        } catch {
          throw Error('IMAGE');
        }
      }
      if (Array.isArray(o?.objects)) await processList(o.objects);
    }
  };

  await processList(copy.objects);
  return copy;
}
