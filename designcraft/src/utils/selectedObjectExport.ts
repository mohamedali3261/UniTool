import { fabric } from 'fabric';
import { deviceRasterBudget, rasterWithinBudget } from './rasterBudget';
import { downloadFile } from './download';

export type SelectedAssetFormat = 'png' | 'svg';

function safeFilePart(value: string, fallback: string): string {
  const cleaned = value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 48);
  return cleaned.replace(/^[-.]+|[-.]+$/g, '') || fallback;
}

function shadowPadding(object: any): number {
  const own = object?.shadow
    ? (Number(object.shadow.blur) || 0) * 2 + Math.max(Math.abs(Number(object.shadow.offsetX) || 0), Math.abs(Number(object.shadow.offsetY) || 0))
    : 0;
  const children = object?.type === 'group' ? object.getObjects?.() || object._objects || [] : [];
  return Math.max(own, ...children.map(shadowPadding), 0);
}

function boundsOf(object: any) {
  const bounds = object.getBoundingRect(true, true);
  const padding = Math.ceil(Math.max(4, shadowPadding(object) + 4));
  return {
    left: bounds.left - padding,
    top: bounds.top - padding,
    width: Math.max(1, bounds.width + padding * 2),
    height: Math.max(1, bounds.height + padding * 2),
    padding,
  };
}

function serializedObject(object: any): any {
  return object.toObject([
    'id', 'name', 'locked', 'lockMovementX', 'lockMovementY', 'lockScalingX', 'lockScalingY', 'lockRotation',
    'clipCornerTL', 'clipCornerTR', 'clipCornerBR', 'clipCornerBL', 'cropTop', 'cropBottom', 'cropLeft', 'cropRight',
    'fadeTop', 'fadeBottom', 'fadeLeft', 'fadeRight', 'fadeRadial', '_originalSrc', 'responsiveConstraints',
  ]);
}

async function renderOne(
  object: any,
  format: SelectedAssetFormat,
  multiplier: number,
): Promise<Blob | string> {
  const bounds = boundsOf(object);
  const width = Math.ceil(bounds.width);
  const height = Math.ceil(bounds.height);
  const scale = format === 'png' ? multiplier : 1;
  if (format === 'png' && !rasterWithinBudget(width, height, scale, deviceRasterBudget())) throw Error('SELECTION_RASTER_LIMIT');
  if (format === 'svg' && (width > 30_000 || height > 30_000 || width * height > 300_000_000)) throw Error('SELECTION_VECTOR_LIMIT');

  const outputWidth = Math.max(1, Math.round(width * scale));
  const outputHeight = Math.max(1, Math.round(height * scale));
  const element = document.createElement('canvas');
  element.width = outputWidth;
  element.height = outputHeight;
  const staticCanvas = new fabric.StaticCanvas(element, {
    width: outputWidth,
    height: outputHeight,
    enableRetinaScaling: false,
    renderOnAddRemove: false,
    backgroundColor: undefined,
  });
  try {
    const json = serializedObject(object);
    const enlivened = await new Promise<any[]>((resolve, reject) => {
      fabric.util.enlivenObjects([json], (objects: any[]) => {
        if (!objects?.length) reject(Error('OBJECT_CLONE_FAILED'));
        else resolve(objects);
      });
    });
    const clone = enlivened[0];
    const matrix = typeof object.calcTransformMatrix === 'function' ? object.calcTransformMatrix() : null;
    const decompose = (fabric.util as any).qrDecompose;
    const transform = matrix && typeof decompose === 'function' ? decompose(matrix) : null;
    if (transform && [transform.translateX, transform.translateY, transform.angle, transform.scaleX, transform.scaleY, transform.skewX].every(Number.isFinite)) {
      clone.set({
        originX: 'center',
        originY: 'center',
        left: transform.translateX - bounds.left,
        top: transform.translateY - bounds.top,
        angle: transform.angle,
        scaleX: Math.abs(transform.scaleX),
        scaleY: Math.abs(transform.scaleY),
        skewX: transform.skewX,
        skewY: 0,
        flipX: false,
        flipY: transform.scaleY < 0,
      });
    } else {
      const cloneBounds = clone.getBoundingRect(true, true);
      clone.set({
        left: (Number(clone.left) || 0) + bounds.padding - cloneBounds.left,
        top: (Number(clone.top) || 0) + bounds.padding - cloneBounds.top,
      });
    }
    clone.setCoords?.();
    if (clone.type === 'image') clone.applyFilters?.();
    staticCanvas.add(clone);
    if (scale !== 1) staticCanvas.setZoom(scale);
    await document.fonts?.ready;
    staticCanvas.renderAll();
    if (format === 'svg') {
      return staticCanvas.toSVG({
        suppressPreamble: false,
        width,
        height,
        viewBox: { x: 0, y: 0, width, height },
      });
    }
    return await new Promise<Blob>((resolve, reject) => {
      element.toBlob((blob) => blob ? resolve(blob) : reject(Error('SELECTION_ENCODING_FAILED')), 'image/png');
    });
  } finally {
    staticCanvas.dispose();
    element.width = 1;
    element.height = 1;
  }
}

/** Download selected top-level canvas objects as independent transparent PNG/SVG files in a ZIP. */
export async function exportSelectedObjectsZip(
  canvas: fabric.Canvas,
  format: SelectedAssetFormat,
  multiplier: number,
  archiveTitle: string,
): Promise<void> {
  const objects = canvas.getActiveObjects();
  if (!objects.length) throw Error('SELECT_OBJECTS_FIRST');
  if (objects.length > 100) throw Error('SELECTION_COUNT_LIMIT');
  if (!Number.isFinite(multiplier) || multiplier < 0.25 || multiplier > 3) throw Error('SELECTION_SCALE_INVALID');
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const extension = format;
  const totalPixelLimit = deviceRasterBudget() * 4;
  let totalPixels = 0;

  for (let index = 0; index < objects.length; index += 1) {
    const object = objects[index] as any;
    const bounds = boundsOf(object);
    if (format === 'png') {
      totalPixels += Math.ceil(bounds.width * multiplier) * Math.ceil(bounds.height * multiplier);
      if (totalPixels > totalPixelLimit) throw Error('SELECTION_TOTAL_SIZE_LIMIT');
    }
    const label = object.name || (object.type === 'textbox' || object.type === 'i-text' || object.type === 'text'
      ? String(object.text || '').slice(0, 24)
      : String(object.type || 'element'));
    const base = safeFilePart(label, `element-${index + 1}`);
    const content = await renderOne(object, format, multiplier);
    zip.file(`${String(index + 1).padStart(2, '0')}-${base}.${extension}`, content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const title = safeFilePart(archiveTitle || 'design', 'design');
  downloadFile(blob, `${title}-elements.zip`);
}
