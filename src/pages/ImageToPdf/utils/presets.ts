import { FileText, Image, Shrink, LayoutGrid, ScanLine } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PdfSettings } from '../types';

export type PresetId = 'document' | 'photo' | 'small' | 'contact' | 'scan';

export interface PdfPreset {
  id: PresetId;
  icon: LucideIcon;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  patch: Partial<PdfSettings>;
}

export const PDF_PRESETS: PdfPreset[] = [
  {
    id: 'document',
    icon: FileText,
    labelAr: 'مستند', labelEn: 'Document',
    descAr: 'A4 بهامش مريح وترقيم', descEn: 'A4 with comfortable margins & page numbers',
    patch: { pageSize: 'a4', orientation: 'auto', fitMode: 'contain', margin: 36, imagesPerPage: 1, quality: 0.92, imageFormat: 'auto', grayscale: false, bgColor: '#ffffff', showPageNumbers: true },
  },
  {
    id: 'photo',
    icon: Image,
    labelAr: 'صور', labelEn: 'Photos',
    descAr: 'كل صورة بحجمها الأصلي', descEn: 'Each photo at its original size',
    patch: { pageSize: 'fit', fitMode: 'contain', margin: 0, imagesPerPage: 1, quality: 0.95, imageFormat: 'auto', grayscale: false, bgColor: '#ffffff', showPageNumbers: false },
  },
  {
    id: 'small',
    icon: Shrink,
    labelAr: 'حجم صغير', labelEn: 'Small file',
    descAr: 'ضغط أكبر لإرسال أسرع', descEn: 'Stronger compression for easy sharing',
    patch: { pageSize: 'a4', orientation: 'auto', fitMode: 'contain', margin: 24, imagesPerPage: 1, quality: 0.6, imageFormat: 'jpeg', grayscale: false, bgColor: '#ffffff', showPageNumbers: false },
  },
  {
    id: 'contact',
    icon: LayoutGrid,
    labelAr: 'شبكة 4 صور', labelEn: 'Contact sheet',
    descAr: '4 صور في كل صفحة', descEn: '4 images per page',
    patch: { pageSize: 'a4', orientation: 'portrait', fitMode: 'contain', margin: 24, imagesPerPage: 4, quality: 0.85, imageFormat: 'auto', grayscale: false, bgColor: '#ffffff', showPageNumbers: true },
  },
  {
    id: 'scan',
    icon: ScanLine,
    labelAr: 'مسح أبيض وأسود', labelEn: 'B&W scan',
    descAr: 'مناسب للمستندات الممسوحة', descEn: 'Good for scanned documents',
    patch: { pageSize: 'a4', orientation: 'auto', fitMode: 'contain', margin: 24, imagesPerPage: 1, quality: 0.8, imageFormat: 'jpeg', grayscale: true, bgColor: '#ffffff', showPageNumbers: false },
  },
];
