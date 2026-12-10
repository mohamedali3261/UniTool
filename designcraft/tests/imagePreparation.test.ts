import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fitImageDimensions,
  MAX_CANVAS_IMAGE_EDGE,
  MAX_CANVAS_IMAGE_PIXELS,
  readImageDimensions,
  removeRedundantOriginalImageSources,
} from '../src/utils/imagePreparation';

function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52], 8);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

test('reads PNG, JPEG, WebP, AVIF and BMP dimensions from headers without decoding image pixels', async () => {
  const png = await readImageDimensions(new Blob([pngHeader(6000, 4000)], { type: 'image/png' }));
  assert.deepEqual(png, { width: 6000, height: 4000 });

  const jpegBytes = new Uint8Array(13);
  jpegBytes.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x07, 0x08, 0x03, 0xe8, 0x07, 0xd0, 0x00, 0x00]);
  const jpeg = await readImageDimensions(new Blob([jpegBytes], { type: 'image/jpeg' }));
  assert.deepEqual(jpeg, { width: 2000, height: 1000 });

  const webpBytes = new Uint8Array(30);
  webpBytes.set([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP'), ...Buffer.from('VP8X')]);
  webpBytes[24] = 0xaf; webpBytes[25] = 0x0f; webpBytes[26] = 0x00; // 4016 - 1
  webpBytes[27] = 0x5f; webpBytes[28] = 0x07; webpBytes[29] = 0x00; // 1888 - 1
  const webp = await readImageDimensions(new Blob([webpBytes], { type: 'image/webp' }));
  assert.deepEqual(webp, { width: 4016, height: 1888 });

  const bmpBytes = new Uint8Array(26);
  bmpBytes.set([0x42, 0x4d]);
  new DataView(bmpBytes.buffer).setInt32(18, 2400, true);
  new DataView(bmpBytes.buffer).setInt32(22, 1600, true);
  const bmp = await readImageDimensions(new Blob([bmpBytes], { type: 'image/bmp' }));
  assert.deepEqual(bmp, { width: 2400, height: 1600 });
  new DataView(bmpBytes.buffer).setInt32(22, -1600, true); // top-down BMPs store a negative height
  assert.deepEqual(
    await readImageDimensions(new Blob([bmpBytes], { type: 'image/bmp' })),
    { width: 2400, height: 1600 },
  );

  const avifBytes = new Uint8Array(36);
  const avifView = new DataView(avifBytes.buffer);
  avifView.setUint32(0, 16);
  avifBytes.set(Buffer.from('ftyp'), 4);
  avifBytes.set(Buffer.from('avif'), 8);
  avifView.setUint32(16, 20);
  avifBytes.set(Buffer.from('ispe'), 20);
  avifView.setUint32(28, 4096);
  avifView.setUint32(32, 2160);
  assert.deepEqual(
    await readImageDimensions(new Blob([avifBytes], { type: 'image/avif' })),
    { width: 4096, height: 2160 },
  );
});

test('SVG dimensions are read from width/height or viewBox', async () => {
  assert.deepEqual(
    await readImageDimensions(new Blob(['<svg width="800px" height="400px"></svg>'], { type: 'image/svg+xml' })),
    { width: 800, height: 400 },
  );
  assert.deepEqual(
    await readImageDimensions(new Blob(['<svg viewBox="0 0 640 480"></svg>'], { type: 'image/svg+xml' })),
    { width: 640, height: 480 },
  );
});

test('history snapshots omit only redundant original image data while retaining faded sources', () => {
  const repeated = 'data:image/webp;base64,small-image';
  const fadedSource = 'data:image/webp;base64,original';
  const data = {
    objects: [
      { type: 'image', src: repeated, _originalSrc: repeated },
      { type: 'image', src: 'data:image/png;base64,faded', _originalSrc: fadedSource },
      { type: 'group', objects: [{ type: 'image', src: repeated, _originalSrc: repeated }] },
    ],
  };

  const compacted = removeRedundantOriginalImageSources(data);
  assert.equal('_originalSrc' in compacted.objects[0], false);
  assert.equal(compacted.objects[1]._originalSrc, fadedSource);
  assert.equal('_originalSrc' in compacted.objects[2].objects[0], false);
});

test('image dimensions are proportionally bounded by both edge and pixel budgets', () => {
  const resized = fitImageDimensions(12000, 8000);
  assert.ok(resized.width <= MAX_CANVAS_IMAGE_EDGE);
  assert.ok(resized.height <= MAX_CANVAS_IMAGE_EDGE);
  assert.ok(resized.width * resized.height <= MAX_CANVAS_IMAGE_PIXELS);
  assert.ok(Math.abs(resized.width / resized.height - 1.5) < 0.001);
  assert.deepEqual(fitImageDimensions(1080, 1920), { width: 1080, height: 1920 });
  assert.throws(() => fitImageDimensions(0, 100), /INVALID_IMAGE_DIMENSIONS/);
});
