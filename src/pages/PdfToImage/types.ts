import type { PDFDocumentProxy } from 'pdfjs-dist';

export interface PageImage {
  id: number;
  /** Preview image (PNG data URL). Replaced by the cropped result after cropping. */
  dataUrl: string;
  /** Preview dimensions in pixels. */
  width: number;
  height: number;
  name: string;
  /** Set for pages that come from a PDF: export re-renders them at the chosen DPI. */
  doc?: PDFDocumentProxy;
  pageNumber?: number;
  originalDataUrl?: string;
  originalWidth?: number;
  originalHeight?: number;
}

export type ImageFormat = 'png' | 'jpeg' | 'webp';
export type Dpi = 72 | 150 | 300;

export interface ExportOptions {
  format: ImageFormat;
  quality: number;
  dpi: Dpi;
}
