import { BRAND_PRESETS } from "./data";

export type PaletteMode =
  | "balanced"
  | "analogous"
  | "complementary"
  | "monochrome"
  | "pastel"
  | "bold";

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export const clamp = (value: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, value));

/** Accepts #rgb, #rrggbb, and the same values without a hash. */
export function normalizeHex(input: string): string | null {
  let value = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(value)) {
    value = value
      .split("")
      .map((character) => character + character)
      .join("");
  }
  if (!/^[0-9a-f]{6}$/i.test(value)) return null;
  return `#${value.toUpperCase()}`;
}

export function hexToRgb(hex: string): Rgb {
  const value = normalizeHex(hex) || "#000000";
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const channel = (value: number) =>
    Math.round(clamp(value, 0, 255)).toString(16).padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

export function hexToHsl(hex: string): Hsl {
  const { r, g, b } = hexToRgb(hex);
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  if (delta !== 0) {
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }
  if (hue < 0) hue += 360;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return { h: hue, s: saturation * 100, l: lightness * 100 };
}

export function hslToHex(hue: number, saturation: number, lightness: number): string {
  const h = ((hue % 360) + 360) % 360;
  const s = clamp(saturation) / 100;
  const l = clamp(lightness) / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - chroma / 2;
  let rgb: [number, number, number] = [0, 0, 0];
  if (h < 60) rgb = [chroma, x, 0];
  else if (h < 120) rgb = [x, chroma, 0];
  else if (h < 180) rgb = [0, chroma, x];
  else if (h < 240) rgb = [0, x, chroma];
  else if (h < 300) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];
  return rgbToHex({
    r: (rgb[0] + m) * 255,
    g: (rgb[1] + m) * 255,
    b: (rgb[2] + m) * 255,
  });
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

/** WCAG 2.x contrast ratio, from 1:1 (same color) to 21:1 (black/white). */
export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function readableInk(hex: string): string {
  return contrastRatio(hex, "#FFFFFF") >= contrastRatio(hex, "#101010")
    ? "#FFFFFF"
    : "#101010";
}

export function bestTextColor(background: string, colors: string[]): string {
  const candidates = Array.from(new Set([...colors, "#FFFFFF", "#101010"]));
  return candidates.reduce((best, color) =>
    contrastRatio(color, background) > contrastRatio(best, background) ? color : best,
  candidates[0] || "#101010");
}

/**
 * @deprecated Use applyPreset with a documented BRAND_PRESETS entry instead.
 * Kept as a deterministic compatibility helper for older callers; it never uses randomness.
 */
export function generatePalette(
  seed: string,
  count: number,
  mode: PaletteMode,
  locked: (string | null)[] = [],
): string[] {
  const size = clamp(Math.round(count), 3, 8);
  const seedHash = Array.from(`${seed}:${mode}`).reduce((hash, character) =>
    (hash * 31 + character.charCodeAt(0)) >>> 0, 0);
  const curated = BRAND_PRESETS[seedHash % BRAND_PRESETS.length].colors;
  return Array.from({ length: size }, (_, index) =>
    normalizeHex(locked[index] || "") || curated[index % curated.length],
  );
}

export function bestContrastPair(colors: string[]): { fg: string; bg: string; ratio: number } {
  const first = colors[0] || "#101010";
  const second = colors[0] || "#FFFFFF";
  let best = { fg: first, bg: second, ratio: contrastRatio(first, second) };
  for (const bg of colors) {
    for (const fg of colors) {
      const ratio = contrastRatio(fg, bg);
      if (ratio > best.ratio) best = { fg, bg, ratio };
    }
  }
  return best;
}
