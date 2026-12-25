export interface PdfSplitterProps {
  t: any;
  lang: 'ar' | 'en';
}

export interface SplitFile {
  name: string;
  data: Uint8Array;
  pageCount: number;
}

/** extract / remove use the page grid; every and ranges create several files. */
export type SplitMode = 'extract' | 'remove' | 'every' | 'ranges';

/** One output file: its name and the 1-based pages it contains. */
export interface SplitPart {
  name: string;
  pages: number[];
}
