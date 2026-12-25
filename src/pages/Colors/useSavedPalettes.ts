import { useEffect, useState } from "react";
import { normalizeHex } from "./colorUtils";

export interface SavedPalette {
  id: string;
  name: string;
  colors: string[];
  createdAt: number;
}

const STORAGE_KEY = "unitool.colors.saved.v1";
let savedIdCounter = 0;

function nextSavedId(): string {
  savedIdCounter += 1;
  return `${Date.now().toString(36)}-${savedIdCounter.toString(36)}`;
}

function readSavedPalettes(): SavedPalette[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => {
      if (!item || typeof item.name !== "string") return [];
      const colors = Array.isArray(item.colors)
        ? item.colors.map((color: unknown) => normalizeHex(String(color))).filter((color: string | null): color is string => Boolean(color))
        : [];
      if (colors.length < 3 || colors.length > 8) return [];
      return [{
        id: String(item.id || nextSavedId()),
        name: item.name.trim().slice(0, 80) || "Untitled palette",
        colors,
        createdAt: Number(item.createdAt) || Date.now(),
      }];
    });
  } catch {
    return [];
  }
}

export function useSavedPalettes() {
  const [savedPalettes, setSavedPalettes] = useState<SavedPalette[]>(readSavedPalettes);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPalettes)); } catch { /* In-memory fallback. */ }
  }, [savedPalettes]);

  const savePalette = (colors: string[], name: string): boolean => {
    const cleanName = name.trim();
    const cleanColors = colors.map((color) => normalizeHex(color)).filter((color): color is string => Boolean(color));
    if (!cleanName || cleanColors.length < 3 || cleanColors.length > 8) return false;
    const entry: SavedPalette = {
      id: nextSavedId(),
      name: cleanName.slice(0, 80),
      colors: cleanColors,
      createdAt: Date.now(),
    };
    setSavedPalettes((current) => [entry, ...current]);
    return true;
  };

  const deleteSavedPalette = (id: string) => {
    setSavedPalettes((current) => current.filter((item) => item.id !== id));
  };

  return { savedPalettes, savePalette, deleteSavedPalette };
}
