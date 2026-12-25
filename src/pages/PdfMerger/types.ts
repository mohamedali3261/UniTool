export interface PdfMergerProps {
  t: any;
  lang: 'ar' | 'en';
}

export interface PdfFile {
  id: number;
  name: string;
  size: number;
  data: Uint8Array;
  pageCount: number;
  /** Optional page selection such as "1-3, 5". Empty means all pages. */
  range: string;
}

export interface MergeOptions {
  outputName: string;
  pageNumbers: boolean;
}
