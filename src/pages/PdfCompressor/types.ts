export interface PdfFile {
  id: number;
  name: string;
  originalSize: number;
  compressedSize: number;
  compressedBlob: Blob | null;
  keptOriginal: boolean;
  pages: number;
}

export type PresetId = 'light' | 'balanced' | 'strong' | 'custom';

export interface Preset {
  id: PresetId;
  quality: number; // JPEG quality, 0–100
  dpi: number;
}

export const PRESETS: Record<Exclude<PresetId, 'custom'>, Preset> = {
  light: { id: 'light', quality: 85, dpi: 150 },
  balanced: { id: 'balanced', quality: 70, dpi: 110 },
  strong: { id: 'strong', quality: 50, dpi: 96 },
};
