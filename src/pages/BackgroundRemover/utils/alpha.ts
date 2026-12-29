/**
 * Pixel-level refinement for a background mask. Everything here works on an
 * 8-bit alpha channel (`Uint8ClampedArray`, one byte per pixel, row-major).
 * These functions are pure so they can be unit tested without a browser.
 */

/** Box blur of the alpha channel, separable, with edges clamped. radius 0 returns a copy. */
export function featherAlpha(alpha: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const r = Math.max(0, Math.round(radius));
  if (r === 0) return Uint8ClampedArray.from(alpha);
  const tmp = new Float32Array(w * h);
  const out = new Uint8ClampedArray(w * h);
  const span = 2 * r + 1;

  // Horizontal pass.
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += alpha[row + clamp(i, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / span;
      sum += alpha[row + clamp(x + r + 1, 0, w - 1)] - alpha[row + clamp(x - r, 0, w - 1)];
    }
  }

  // Vertical pass.
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += tmp[clamp(i, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = Math.round(sum / span);
      sum += tmp[clamp(y + r + 1, 0, h - 1) * w + x] - tmp[clamp(y - r, 0, h - 1) * w + x];
    }
  }
  return out;
}

/**
 * Edge cleanup. Pushes faint semi-transparent halo pixels to fully transparent
 * and keeps the solid interior solid. amount 0 leaves the mask unchanged;
 * 100 removes everything below about 120/255 and re-stretches the rest.
 */
export function cleanAlpha(alpha: Uint8ClampedArray, amount: number): Uint8ClampedArray {
  const a = clamp(Math.round(amount), 0, 100);
  if (a === 0) return Uint8ClampedArray.from(alpha);
  const lo = Math.round(a * 1.2);
  const scale = 255 / (255 - lo);
  const out = new Uint8ClampedArray(alpha.length);
  for (let i = 0; i < alpha.length; i++) {
    out[i] = alpha[i] <= lo ? 0 : Math.min(255, Math.round((alpha[i] - lo) * scale));
  }
  return out;
}

/** Feather first (soft edge), then clean (remove halo). Order matches what the user sees in the sliders. */
export function refineAlpha(
  base: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { feather: number; clean: number },
): Uint8ClampedArray {
  return cleanAlpha(featherAlpha(base, w, h, opts.feather), opts.clean);
}

/**
 * Soft round brush. 'erase' lowers alpha toward 0; 'restore' raises alpha back
 * toward the model's original value. Strength is 0..1 per stamp. Mutates `alpha`.
 */
export function brushStamp(
  alpha: Uint8ClampedArray,
  original: Uint8ClampedArray,
  w: number,
  h: number,
  cx: number,
  cy: number,
  radius: number,
  mode: 'erase' | 'restore',
  strength = 1,
): void {
  const r = Math.max(1, radius);
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
      if (d >= 1) continue;
      const falloff = (1 - d * d) * strength; // soft edge, strongest at the centre
      const i = y * w + x;
      if (mode === 'erase') {
        alpha[i] = Math.round(alpha[i] * (1 - falloff));
      } else {
        alpha[i] = Math.round(alpha[i] + (original[i] - alpha[i]) * falloff);
      }
    }
  }
}

/**
 * Writes the foreground colours with the given alpha into `dst` (RGBA).
 * `src` is the original RGBA pixels at the same size. Colours are copied
 * unchanged; only the alpha channel differs.
 */
export function applyAlpha(src: Uint8ClampedArray, alpha: Uint8ClampedArray, dst: Uint8ClampedArray): void {
  for (let i = 0, p = 0; i < alpha.length; i++, p += 4) {
    dst[p] = src[p];
    dst[p + 1] = src[p + 1];
    dst[p + 2] = src[p + 2];
    dst[p + 3] = alpha[i];
  }
}

/** Pixel size that keeps the longest side within `maxSide` and the total within `maxPixels`. */
export function fitWithin(w: number, h: number, maxSide: number, maxPixels: number): { w: number; h: number; scaled: boolean } {
  const bySide = Math.min(1, maxSide / Math.max(w, h));
  const byPixels = Math.min(1, Math.sqrt(maxPixels / (w * h)));
  const s = Math.min(bySide, byPixels);
  if (s >= 1) return { w, h, scaled: false };
  return { w: Math.max(1, Math.floor(w * s)), h: Math.max(1, Math.floor(h * s)), scaled: true };
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}
