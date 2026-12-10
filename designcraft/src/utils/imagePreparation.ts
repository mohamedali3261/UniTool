export type ImageSource = string | Blob;

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface PreparedImageSource extends ImageDimensions {
  src: string;
  resized: boolean;
}

export const MAX_CANVAS_IMAGE_EDGE = 4096;
export const MAX_CANVAS_IMAGE_PIXELS = 8_000_000;
export const MAX_IMAGE_INPUT_BYTES = 100 * 1024 * 1024;
export const MAX_UNOPTIMIZED_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_PERSISTED_IMAGE_BYTES = 14 * 1024 * 1024;
export const MAX_PERSISTED_IMAGE_DATA_URL_CHARS = 20_000_000;

/** Avoid serializing the same large source twice when no image effect is applied. */
export function removeRedundantOriginalImageSources<T>(serialized: T): T {
  const visit = (value: any): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (value.type === 'image' && typeof value.src === 'string' && value._originalSrc === value.src) {
      delete value._originalSrc;
    }
    for (const key of Object.keys(value)) {
      if (key !== 'src' && key !== '_originalSrc') visit(value[key]);
    }
  };
  visit(serialized);
  return serialized;
}

const JPEG_START_OF_FRAME_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
  0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] * 0x1000000 +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3];
}

function readUint24LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] + (bytes[offset + 1] << 8) + (bytes[offset + 2] << 16);
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}

function parseIsoBmffImageDimensions(bytes: Uint8Array): ImageDimensions | undefined {
  if (bytes.length < 20 || ascii(bytes, 4, 8) !== 'ftyp') return undefined;
  const supportedBrand = new Set(['avif', 'avis', 'heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1']);
  let hasImageBrand = false;
  for (let offset = 8; offset + 4 <= Math.min(bytes.length, 64); offset += 4) {
    if (supportedBrand.has(ascii(bytes, offset, offset + 4))) {
      hasImageBrand = true;
      break;
    }
  }
  if (!hasImageBrand) return undefined;

  let largest: ImageDimensions | undefined;
  for (let offset = 20; offset + 16 <= bytes.length; offset += 1) {
    if (ascii(bytes, offset, offset + 4) !== 'ispe') continue;
    const boxStart = offset - 4;
    const boxSize = readUint32BE(bytes, boxStart);
    if (boxSize < 20 || boxStart + boxSize > bytes.length) continue;
    const width = readUint32BE(bytes, offset + 8);
    const height = readUint32BE(bytes, offset + 12);
    if (width > 0 && height > 0 && (!largest || width * height > largest.width * largest.height)) {
      largest = { width, height };
    }
  }
  return largest;
}

function parseJpegDimensions(bytes: Uint8Array): ImageDimensions | undefined {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return undefined;
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset];
    offset += 1;
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (offset + 2 > bytes.length) break;
    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > bytes.length) break;
    if (JPEG_START_OF_FRAME_MARKERS.has(marker) && segmentLength >= 7) {
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      if (width > 0 && height > 0) return { width, height };
    }
    offset += segmentLength;
  }
  return undefined;
}

function parseSvgDimensions(text: string): ImageDimensions | undefined {
  const svgOpen = text.match(/<svg\b[^>]*>/i)?.[0];
  if (!svgOpen) return undefined;
  const numericAttribute = (name: string): number | undefined => {
    const raw = svgOpen.match(new RegExp(`\\b${name}\\s*=\\s*["']\\s*([0-9]+(?:\\.[0-9]+)?)`, 'i'))?.[1];
    const value = raw ? Number(raw) : NaN;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  };
  const width = numericAttribute('width');
  const height = numericAttribute('height');
  if (width && height) return { width: Math.ceil(width), height: Math.ceil(height) };
  const viewBox = svgOpen.match(/\bviewBox\s*=\s*["']\s*[-+\d.e]+[\s,]+[-+\d.e]+[\s,]+([\d.e+\-]+)[\s,]+([\d.e+\-]+)/i);
  if (viewBox) {
    const viewWidth = Number(viewBox[1]);
    const viewHeight = Number(viewBox[2]);
    if (viewWidth > 0 && viewHeight > 0) return { width: Math.ceil(viewWidth), height: Math.ceil(viewHeight) };
  }
  return undefined;
}

/** Read common raster dimensions from headers without decoding a full-resolution bitmap. */
export async function readImageDimensions(blob: Blob): Promise<ImageDimensions | undefined> {
  const header = new Uint8Array(await blob.slice(0, Math.min(blob.size, 512 * 1024)).arrayBuffer());
  if (header.length >= 24 && ascii(header, 1, 4) === 'PNG') {
    const width = readUint32BE(header, 16);
    const height = readUint32BE(header, 20);
    return width > 0 && height > 0 ? { width, height } : undefined;
  }
  if (header.length >= 10 && (ascii(header, 0, 6) === 'GIF87a' || ascii(header, 0, 6) === 'GIF89a')) {
    const width = header[6] | (header[7] << 8);
    const height = header[8] | (header[9] << 8);
    return width > 0 && height > 0 ? { width, height } : undefined;
  }
  if (header.length >= 26 && ascii(header, 0, 2) === 'BM') {
    const dib = new DataView(header.buffer, header.byteOffset, header.byteLength);
    const width = Math.abs(dib.getInt32(18, true));
    const height = Math.abs(dib.getInt32(22, true));
    return width > 0 && height > 0 ? { width, height } : undefined;
  }
  const jpeg = parseJpegDimensions(header);
  if (jpeg) return jpeg;
  if (header.length >= 30 && ascii(header, 8, 12) === 'WEBP') {
    const chunk = ascii(header, 12, 16);
    if (chunk === 'VP8X') {
      const width = readUint24LE(header, 24) + 1;
      const height = readUint24LE(header, 27) + 1;
      if (width > 0 && height > 0) return { width, height };
    }
    if (chunk === 'VP8 ' && header[23] === 0x9d && header[24] === 0x01 && header[25] === 0x2a) {
      const width = (header[26] | (header[27] << 8)) & 0x3fff;
      const height = (header[28] | (header[29] << 8)) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    }
    if (chunk === 'VP8L' && header[20] === 0x2f) {
      const width = 1 + header[21] + ((header[22] & 0x3f) << 8);
      const height = 1 + (header[22] >> 6) + (header[23] << 2) + ((header[24] & 0x0f) << 10);
      if (width > 0 && height > 0) return { width, height };
    }
  }
  const isoBmff = parseIsoBmffImageDimensions(header);
  if (isoBmff) return isoBmff;
  if (blob.type.includes('svg') || (header[0] === 0x3c && header.length < 512 * 1024)) {
    try {
      return parseSvgDimensions(await blob.slice(0, 512 * 1024).text());
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function fitImageDimensions(
  width: number,
  height: number,
  maxEdge = MAX_CANVAS_IMAGE_EDGE,
  maxPixels = MAX_CANVAS_IMAGE_PIXELS,
): ImageDimensions {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw Error('INVALID_IMAGE_DIMENSIONS');
  }
  const scale = Math.min(
    1,
    maxEdge / Math.max(width, height),
    Math.sqrt(maxPixels / (width * height)),
  );
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
  };
}

function needsResize(dimensions: ImageDimensions): boolean {
  return dimensions.width > MAX_CANVAS_IMAGE_EDGE ||
    dimensions.height > MAX_CANVAS_IMAGE_EDGE ||
    dimensions.width * dimensions.height > MAX_CANVAS_IMAGE_PIXELS;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || Error('IMAGE_READ_FAILED'));
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result)
      : reject(Error('IMAGE_READ_FAILED'));
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(Error('IMAGE_ENCODE_FAILED')), type, quality);
  });
}

async function readBoundedResponseBlob(response: Response): Promise<Blob> {
  const contentType = response.headers.get('content-type') || '';
  const contentLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_INPUT_BYTES) {
    await response.body?.cancel().catch(() => undefined);
    throw Error('IMAGE_INPUT_TOO_LARGE');
  }

  const reader = response.body?.getReader();
  if (!reader) {
    const blob = await response.blob();
    if (blob.size > MAX_IMAGE_INPUT_BYTES) throw Error('IMAGE_INPUT_TOO_LARGE');
    return blob;
  }

  const chunks: BlobPart[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_IMAGE_INPUT_BYTES) throw Error('IMAGE_INPUT_TOO_LARGE');
      chunks.push(value);
    }
    return new Blob(chunks, { type: contentType });
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  }
}

async function fetchSourceBlob(source: string | Blob): Promise<{ blob: Blob; sourceUrl?: string; externalUrl: boolean }> {
  if (typeof source !== 'string') return { blob: source, externalUrl: false };
  const externalUrl = /^https?:\/\//i.test(source);
  try {
    const response = await fetch(source, externalUrl ? { mode: 'cors', credentials: 'omit' } : undefined);
    if (!response.ok) throw Error(`IMAGE_HTTP_${response.status}`);
    const blob = await readBoundedResponseBlob(response);
    if (!blob.type.startsWith('image/')) throw Error('UNSUPPORTED_IMAGE_TYPE');
    return { blob, sourceUrl: source, externalUrl };
  } catch (err) {
    if (externalUrl) throw err;
    throw Error('IMAGE_READ_FAILED');
  }
}

async function createResizedImageBlob(
  source: Blob,
  sourceDimensions: ImageDimensions,
): Promise<{ blob: Blob; width: number; height: number }> {
  if (typeof document === 'undefined') throw Error('IMAGE_PROCESSING_UNAVAILABLE');
  if (typeof createImageBitmap !== 'function' && needsResize(sourceDimensions)) {
    throw Error('IMAGE_RESIZE_UNAVAILABLE');
  }
  let target = fitImageDimensions(sourceDimensions.width, sourceDimensions.height);
  const canvas = document.createElement('canvas');
  let lastError: unknown;
  try {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      let bitmap: ImageBitmap | undefined;
      try {
        if (typeof createImageBitmap === 'function') {
          bitmap = await createImageBitmap(source, {
            resizeWidth: target.width,
            resizeHeight: target.height,
            resizeQuality: 'high',
          });
          if (needsResize({ width: bitmap.width, height: bitmap.height })) {
            throw Error('IMAGE_RESIZE_UNAVAILABLE');
          }
        } else {
          const objectUrl = URL.createObjectURL(source);
          try {
            const image = new Image();
            image.decoding = 'async';
            image.src = objectUrl;
            await image.decode();
            canvas.width = target.width;
            canvas.height = target.height;
            const context = canvas.getContext('2d', { alpha: true });
            if (!context) throw Error('CANVAS_CONTEXT_UNAVAILABLE');
            context.drawImage(image, 0, 0, target.width, target.height);
          } finally {
            URL.revokeObjectURL(objectUrl);
          }
        }
        if (bitmap) {
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const context = canvas.getContext('2d', { alpha: true });
          if (!context) throw Error('CANVAS_CONTEXT_UNAVAILABLE');
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        }
        let output = await canvasToBlob(canvas, 'image/webp', 0.88);
        if (!output.type.includes('webp')) output = await canvasToBlob(canvas, 'image/png');
        if (output.size <= MAX_PERSISTED_IMAGE_BYTES) {
          return { blob: output, width: canvas.width, height: canvas.height };
        }
        lastError = Error('OPTIMIZED_IMAGE_TOO_LARGE');
        target = { width: Math.max(1, Math.floor(target.width * 0.8)), height: Math.max(1, Math.floor(target.height * 0.8)) };
      } catch (err) {
        lastError = err;
        if (err instanceof Error && err.message === 'IMAGE_RESIZE_UNAVAILABLE') throw err;
        if (attempt >= 2) throw err;
        target = { width: Math.max(1, Math.floor(target.width * 0.75)), height: Math.max(1, Math.floor(target.height * 0.75)) };
      } finally {
        bitmap?.close();
        canvas.width = 1;
        canvas.height = 1;
      }
    }
    throw lastError instanceof Error ? lastError : Error('IMAGE_ENCODE_FAILED');
  } finally {
    canvas.width = 1;
    canvas.height = 1;
  }
}

/**
 * Keep imported artwork within a predictable decode/cache budget. Raster files
 * are resized by the browser while creating an ImageBitmap, before Fabric sees
 * them; compact data URLs remain portable across saves and session restores.
 */
export async function prepareImageForCanvas(source: ImageSource): Promise<PreparedImageSource> {
  if (typeof source === 'string' && !/^(?:data:image\/|blob:|https?:\/\/)/i.test(source)) {
    throw Error('UNSUPPORTED_IMAGE_SOURCE');
  }
  if (typeof source !== 'string' && source.size > MAX_IMAGE_INPUT_BYTES) throw Error('IMAGE_INPUT_TOO_LARGE');
  if (typeof source === 'string' && source.startsWith('data:image/') && source.length > Math.ceil(MAX_IMAGE_INPUT_BYTES * 4 / 3) + 1024) {
    throw Error('IMAGE_INPUT_TOO_LARGE');
  }
  const { blob, sourceUrl, externalUrl } = await fetchSourceBlob(source);
  if (blob.size > MAX_IMAGE_INPUT_BYTES) throw Error('IMAGE_INPUT_TOO_LARGE');

  const dimensions = await readImageDimensions(blob);
  // Don't decode an unknown full-resolution image merely to learn its size: a
  // compressed decompression bomb could otherwise stall the editor before limits apply.
  if (!dimensions) throw Error('IMAGE_DIMENSIONS_UNAVAILABLE');

  const resize = needsResize(dimensions);
  const shouldReencode = blob.size > MAX_UNOPTIMIZED_IMAGE_BYTES;
  if (resize || shouldReencode) {
    const optimized = await createResizedImageBlob(blob, dimensions);
    const dataUrl = await blobToDataUrl(optimized.blob);
    if (dataUrl.length > MAX_PERSISTED_IMAGE_DATA_URL_CHARS) throw Error('OPTIMIZED_IMAGE_TOO_LARGE');
    return { src: dataUrl, width: optimized.width, height: optimized.height, resized: resize };
  }

  if (typeof source === 'string' && externalUrl && sourceUrl) {
    return { src: source, width: dimensions.width, height: dimensions.height, resized: false };
  }
  if (typeof source === 'string' && source.startsWith('data:image/')) {
    if (source.length > MAX_PERSISTED_IMAGE_DATA_URL_CHARS) {
      const dataUrl = await blobToDataUrl(blob);
      if (dataUrl.length > MAX_PERSISTED_IMAGE_DATA_URL_CHARS) throw Error('IMAGE_INPUT_TOO_LARGE');
      return { src: dataUrl, width: dimensions.width, height: dimensions.height, resized: false };
    }
    return { src: source, width: dimensions.width, height: dimensions.height, resized: false };
  }

  const dataUrl = await blobToDataUrl(blob);
  if (dataUrl.length > MAX_PERSISTED_IMAGE_DATA_URL_CHARS) throw Error('IMAGE_INPUT_TOO_LARGE');
  return { src: dataUrl, width: dimensions.width, height: dimensions.height, resized: false };
}
