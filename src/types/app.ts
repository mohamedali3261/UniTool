export type PageId =
  | 'siteStorage'
  | 'toolsHome'
  | 'compress'
  | 'splitter'
  | 'videoLogo'
  | 'imageCropper'
  | 'backgroundRemover'
  | 'speechToText'
  | 'audioTranscriber'
  | 'videoSubtitles'
  | 'audioExtractor'
  | 'videoMerger'
  | 'pdfToImage'
  | 'imageCompressor'
  | 'imageTools'
  | 'officeCompressor'
  | 'compressionTools'
  | 'videoCompressor'
  | 'pdfCompressor'
  | 'qrCode'
  | 'videoToGif'
  | 'imageToPdf'
  | 'pdfToWord'
  | 'wordToPdf'
  | 'pdfTools'
  | 'pdfMerger'
  | 'pdfSplitter'
  | 'pdfUnlock'
  | 'pdfProtect'
  | 'documentScanner'
  | 'qrScanner'
  | 'formatConverter'
  | 'videoFrames'
  | 'videoCutter'
  | 'pdfSigner';

export type FileHandoffTarget = 'imageCropper' | 'imageCompressor' | 'imageToPdf' | 'documentScanner';

export interface FileHandoff {
  id: number;
  target: FileHandoffTarget;
  files: File[];
}
