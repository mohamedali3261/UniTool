export type MobileTab = 'upload' | 'preview' | 'export';
export type PageSize = 'a4' | 'letter';
export type MarginPreset = 'narrow' | 'normal' | 'wide';
export type Quality = 1 | 2 | 3;
export type TextDirection = 'auto' | 'rtl' | 'ltr';

export interface WordPdfOptions {
  pageSize: PageSize;
  landscape: boolean;
  margin: MarginPreset;
  quality: Quality;
  direction: TextDirection;
}

export const DEFAULT_WORD_OPTIONS: WordPdfOptions = {
  pageSize: 'a4',
  landscape: false,
  margin: 'normal',
  quality: 2,
  direction: 'auto',
};

/** Paper sizes in millimetres (portrait). */
export const PAGE_MM: Record<PageSize, { w: number; h: number }> = {
  a4: { w: 210, h: 297 },
  letter: { w: 215.9, h: 279.4 },
};

/** Margins in millimetres. */
export const MARGIN_MM: Record<MarginPreset, number> = { narrow: 8, normal: 15, wide: 25 };
