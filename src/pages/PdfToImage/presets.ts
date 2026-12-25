import { FileText, Image, Shrink } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ExportOptions } from './types';

export type PresetId = 'web' | 'print' | 'light';

export interface ExportPreset {
  id: PresetId;
  icon: LucideIcon;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  options: ExportOptions;
}

export const EXPORT_PRESETS: ExportPreset[] = [
  {
    id: 'web', icon: Image,
    labelAr: 'للويب', labelEn: 'For web',
    descAr: 'JPG بدقة 150 DPI', descEn: 'JPG at 150 DPI',
    options: { format: 'jpeg', dpi: 150, quality: 0.85 },
  },
  {
    id: 'print', icon: FileText,
    labelAr: 'للطباعة', labelEn: 'For print',
    descAr: 'PNG بدقة 300 DPI', descEn: 'PNG at 300 DPI',
    options: { format: 'png', dpi: 300, quality: 1 },
  },
  {
    id: 'light', icon: Shrink,
    labelAr: 'خفيف', labelEn: 'Light',
    descAr: 'WebP بدقة 72 DPI', descEn: 'WebP at 72 DPI',
    options: { format: 'webp', dpi: 72, quality: 0.8 },
  },
];
