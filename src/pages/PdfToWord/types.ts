import type { Paragraph } from './utils/text';

export interface PdfPage {
  pageNum: number;
  paragraphs: Paragraph[];
  words: number;
  chars: number;
  /** True when most letters on the page are Arabic. */
  rtl: boolean;
}

export type MobileTab = 'upload' | 'preview' | 'export';
export type TextDirection = 'auto' | 'rtl' | 'ltr';

export interface ConvertOptions {
  direction: TextDirection;
  fontSize: 10 | 11 | 12 | 14;
  pageHeadings: boolean;
  pageBreaks: boolean;
}
