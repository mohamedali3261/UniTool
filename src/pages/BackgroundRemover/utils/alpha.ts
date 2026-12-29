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

/** Luminance (0..1) of an RGBA buffer, one value per pixel. */
export function luminance(rgba: Uint8ClampedArray, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    out[i] = (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) / 255;
  }
  return out;
}

/** Separable box mean over (2r+1)² with clamped edges, on float buffers. */
function boxMean(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const span = 2 * r + 1;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += src[row + clamp(i, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / span;
      sum += src[row + clamp(x + r + 1, 0, w - 1)] - src[row + clamp(x - r, 0, w - 1)];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += tmp[clamp(i, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = sum / span;
      sum += tmp[clamp(y + r + 1, 0, h - 1) * w + x] - tmp[clamp(y - r, 0, h - 1) * w + x];
    }
  }
  return out;
}

/**
 * Guided filter (He et al.) of the mask, using the photo luminance as the guide.
 * Only a band around each mask transition is refined (within ~2px of an edge).
 * Soft mask edges and hard model edges snap to real edges in the photo (hair,
 * fabric, glass). Flat interior and far background are left exactly as the model
 * produced them.
 */
export function guidedAlpha(
  alpha: Uint8ClampedArray,
  guide: Float32Array,
  w: number,
  h: number,
  opts: { radius?: number; eps?: number } = {},
): Uint8ClampedArray {
  const r = opts.radius ?? clamp(Math.round(Math.min(w, h) / 200), 2, 12);
  const eps = opts.eps ?? 5e-4;
  const n = w * h;

  // Band: pixels with a large mask change within 2px.
  const band = new Uint8Array(n);
  const offs = [-2, 0, 2];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let lo = 255, hi = 0;
      for (const dy of offs) {
        const yy = clamp(y + dy, 0, h - 1) * w;
        for (const dx of offs) {
          const v = alpha[yy + clamp(x + dx, 0, w - 1)];
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      if (hi - lo > 64) band[y * w + x] = 1;
    }
  }

  const p = new Float32Array(n);
  const gII = new Float32Array(n);
  const gIp = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p[i] = alpha[i] / 255;
    gII[i] = guide[i] * guide[i];
    gIp[i] = guide[i] * p[i];
  }
  const meanI = boxMean(guide, w, h, r);
  const meanP = boxMean(p, w, h, r);
  const meanII = boxMean(gII, w, h, r);
  const meanIp = boxMean(gIp, w, h, r);
  const a = new Float32Array(n);
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const varI = meanII[i] - meanI[i] * meanI[i];
    const cov = meanIp[i] - meanI[i] * meanP[i];
    a[i] = cov / (varI + eps);
    b[i] = meanP[i] - a[i] * meanI[i];
  }
  const meanA = boxMean(a, w, h, r);
  const meanB = boxMean(b, w, h, r);
  const out = Uint8ClampedArray.from(alpha);
  for (let i = 0; i < n; i++) {
    if (!band[i]) continue;
    const q = meanA[i] * guide[i] + meanB[i];
    out[i] = Math.round(clamp(q, 0, 1) * 255);
  }
  return out;
}

/**
 * Removes stray specks: connected foreground blobs (alpha >= 128, 4-connected)
 * whose area is below `minFraction` of the largest blob are set to transparent.
 * Large parts of the subject stay even if they are not joined to the main body.
 */
export function keepLargestComponents(mask: Uint8ClampedArray, w: number, h: number, minFraction = 0.005): Uint8ClampedArray {
  const n = w * h;
  const label = new Int32Array(n);
  const queue = new Int32Array(n);
  const sizes: number[] = [0];
  for (let start = 0; start < n; start++) {
    if (mask[start] < 128 || label[start] !== 0) continue;
    const id = sizes.length;
    let head = 0, tail = 0, count = 0;
    queue[tail++] = start;
    label[start] = id;
    while (head < tail) {
      const i = queue[head++];
      count++;
      const x = i % w, y = (i - x) / w;
      if (x > 0 && mask[i - 1] >= 128 && label[i - 1] === 0) { label[i - 1] = id; queue[tail++] = i - 1; }
      if (x < w - 1 && mask[i + 1] >= 128 && label[i + 1] === 0) { label[i + 1] = id; queue[tail++] = i + 1; }
      if (y > 0 && mask[i - w] >= 128 && label[i - w] === 0) { label[i - w] = id; queue[tail++] = i - w; }
      if (y < h - 1 && mask[i + w] >= 128 && label[i + w] === 0) { label[i + w] = id; queue[tail++] = i + w; }
    }
    sizes.push(count);
  }
  const largest = Math.max(0, ...sizes);
  const minSize = Math.max(32, Math.round(largest * minFraction));
  const out = Uint8ClampedArray.from(mask);
  for (let i = 0; i < n; i++) {
    const id = label[i];
    if (id !== 0 && sizes[id] < minSize) out[i] = 0;
  }
  return out;
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}
