import { useEffect, useState } from "react";
import { bestContrastPair, bestTextColor, normalizeHex } from "./colorUtils";
import { BRAND_PRESETS, DEFAULT_PALETTE } from "./data";

const STORAGE_KEY = "unitool.colors.palette.v1";

function readPalette(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved)) {
      const colors = saved.map((color) => normalizeHex(String(color))).filter((color): color is string => Boolean(color));
      if (colors.length >= 3 && colors.length <= 8) return colors;
    }
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
  return [...DEFAULT_PALETTE];
}

export function usePaletteStudio() {
  const [palette, setPalette] = useState<string[]>(readPalette);
  const [count, setCount] = useState(() => palette.length);
  const [locked, setLocked] = useState<(string | null)[]>(() => palette.map(() => null));
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [textColor, setTextColor] = useState(() => bestContrastPair(palette).fg);
  const [backgroundColor, setBackgroundColor] = useState(() => bestContrastPair(palette).bg);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(palette));
    } catch {
      // Keep the in-memory palette when storage is blocked.
    }
  }, [palette]);

  /** Resize deterministically from the first curated palette; never generate random colors. */
  const changeCount = (value: number) => {
    const requested = Number.isFinite(value) ? Math.round(value) : palette.length;
    const nextCount = Math.min(8, Math.max(3, requested));
    const curated = BRAND_PRESETS[0].colors;
    setCount(nextCount);
    setPalette((current) => Array.from({ length: nextCount }, (_, index) =>
      current[index] || curated[index % curated.length] || DEFAULT_PALETTE[index % DEFAULT_PALETTE.length],
    ));
    setLocked((current) => Array.from({ length: nextCount }, (_, index) => current[index] || null));
    setSelectedIndex((index) => Math.min(index, nextCount - 1));
  };

  const updateColor = (index: number, value: string) => {
    const color = normalizeHex(value);
    if (!color) return;
    setPalette((current) => current.map((item, itemIndex) => itemIndex === index ? color : item));
    setLocked((current) => current.map((item, itemIndex) => itemIndex === index && item ? color : item));
    setSelectedIndex(index);
  };

  const toggleLock = (index: number) => {
    setLocked((current) => current.map((color, colorIndex) =>
      colorIndex === index ? (color ? null : palette[index]) : color,
    ));
  };

  const applyPreset = (colors: string[]) => {
    const next = colors.map((color) => normalizeHex(color)).filter((color): color is string => Boolean(color));
    if (next.length < 3 || next.length > 8) return;
    setPalette(next);
    setCount(next.length);
    setLocked(next.map(() => null));
    setSelectedIndex(0);
    const pair = bestContrastPair(next);
    setTextColor(pair.fg);
    setBackgroundColor(pair.bg);
  };

  const reset = () => applyPreset(DEFAULT_PALETTE);

  const swapContrast = () => {
    setTextColor(backgroundColor);
    setBackgroundColor(textColor);
  };

  const autoContrast = () => {
    setTextColor(bestTextColor(backgroundColor, palette));
  };

  return {
    palette,
    count,
    locked,
    selectedIndex,
    textColor,
    backgroundColor,
    setTextColor,
    setBackgroundColor,
    changeCount,
    updateColor,
    toggleLock,
    setSelectedIndex,
    applyPreset,
    reset,
    swapContrast,
    autoContrast,
  };
}

export type PaletteStudio = ReturnType<typeof usePaletteStudio>;
