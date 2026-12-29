import { test } from 'node:test';
import assert from 'node:assert/strict';
import { featherAlpha, cleanAlpha, refineAlpha, brushStamp, applyAlpha, fitWithin } from '../utils/alpha';

/** 8x8 mask: solid square in the middle, transparent outside. */
function squareMask(w = 8, h = 8): Uint8ClampedArray {
  const a = new Uint8ClampedArray(w * h);
  for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) a[y * w + x] = 255;
  return a;
}

test('feather with radius 0 returns an identical copy', () => {
  const m = squareMask();
  assert.deepEqual(Array.from(featherAlpha(m, 8, 8, 0)), Array.from(m));
});

test('feather softens the edge and roughly preserves total coverage', () => {
  const m = squareMask();
  const f = featherAlpha(m, 8, 8, 1);
  const edge = f[2 * 8 + 1]; // just outside the square
  assert.ok(edge > 0 && edge < 255, `expected a soft edge, got ${edge}`);
  const before = m.reduce((s, v) => s + v, 0);
  const after = f.reduce((s, v) => s + v, 0);
  assert.ok(Math.abs(after - before) / before < 0.15, `coverage drifted: ${before} -> ${after}`);
});

test('clean with amount 0 is identity', () => {
  const m = Uint8ClampedArray.from([0, 40, 128, 255]);
  assert.deepEqual(Array.from(cleanAlpha(m, 0)), [0, 40, 128, 255]);
});

test('clean removes faint halo pixels and keeps solid pixels solid', () => {
  const m = Uint8ClampedArray.from([0, 30, 100, 255]);
  const c = cleanAlpha(m, 100);
  assert.equal(c[0], 0);
  assert.equal(c[1], 0, 'faint halo should be removed');
  assert.equal(c[3], 255, 'solid pixel should stay solid');
});

test('clean is monotonic: a more opaque input never gets a lower output', () => {
  const m = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) m[i] = i;
  const c = cleanAlpha(m, 60);
  for (let i = 1; i < 256; i++) assert.ok(c[i] >= c[i - 1], `non-monotonic at ${i}`);
});

test('refineAlpha applies feather then clean', () => {
  const m = squareMask();
  const direct = cleanAlpha(featherAlpha(m, 8, 8, 1), 40);
  assert.deepEqual(Array.from(refineAlpha(m, 8, 8, { feather: 1, clean: 40 })), Array.from(direct));
});

test('brush erase lowers alpha at the centre and leaves far pixels alone', () => {
  const m = squareMask();
  const original = Uint8ClampedArray.from(m);
  brushStamp(m, original, 8, 8, 3.5, 3.5, 2, 'erase', 1);
  assert.ok(m[3 * 8 + 3] < 255, 'centre should be erased');
  assert.equal(m[7 * 8 + 7], 0, 'far corner was already transparent and stays so');
  assert.equal(m[0], 0);
});

test('brush restore brings erased pixels back toward the original mask', () => {
  const original = squareMask();
  const m = Uint8ClampedArray.from(original);
  brushStamp(m, original, 8, 8, 3.5, 3.5, 2, 'erase', 1);
  const erasedCentre = m[3 * 8 + 3];
  brushStamp(m, original, 8, 8, 3.5, 3.5, 2, 'restore', 1);
  assert.ok(m[3 * 8 + 3] > erasedCentre);
  assert.equal(m[3 * 8 + 3], 255);
});

test('applyAlpha copies colour unchanged and writes the alpha channel', () => {
  const src = Uint8ClampedArray.from([10, 20, 30, 255, 40, 50, 60, 255]);
  const alpha = Uint8ClampedArray.from([0, 128]);
  const dst = new Uint8ClampedArray(8);
  applyAlpha(src, alpha, dst);
  assert.deepEqual(Array.from(dst), [10, 20, 30, 0, 40, 50, 60, 128]);
});

test('fitWithin keeps large photos inside the side and pixel budget', () => {
  const r = fitWithin(8000, 6000, 4096, 16_000_000);
  assert.equal(r.scaled, true);
  assert.ok(Math.max(r.w, r.h) <= 4096);
  assert.ok(r.w * r.h <= 16_000_000);
});

test('fitWithin leaves small images untouched', () => {
  assert.deepEqual(fitWithin(1200, 800, 4096, 16_000_000), { w: 1200, h: 800, scaled: false });
});
