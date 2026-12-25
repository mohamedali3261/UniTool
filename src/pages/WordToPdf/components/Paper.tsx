import type { RefObject } from 'react';
import type { WordPdfOptions } from '../types';
import { sheetGeometry } from '../utils/pdf';

interface Props {
  html: string;
  options: WordPdfOptions;
  direction: 'rtl' | 'ltr';
  sheetRef: RefObject<HTMLDivElement | null>;
}

/** The document laid out on a sheet of the chosen size. This element is what gets exported. */
export function Paper({ html, options, direction, sheetRef }: Props) {
  const geo = sheetGeometry(options);
  return (
    <div className="w2p-paper-wrap">
      <div
        ref={sheetRef}
        dir={direction}
        className="w2p-sheet"
        style={{
          width: geo.widthPx,
          paddingLeft: geo.paddingPx,
          paddingRight: geo.paddingPx,
          paddingTop: 0,
          paddingBottom: 0,
          textAlign: direction === 'rtl' ? 'right' : 'left',
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <style>{`
        .w2p-paper-wrap { display: flex; justify-content: center; padding: 16px; }
        .w2p-sheet {
          background: #ffffff; color: #111827; box-shadow: 0 10px 30px rgba(0,0,0,.45);
          font-family: Arial, 'Noto Sans Arabic', sans-serif; font-size: 12pt; line-height: 1.6;
          box-sizing: border-box; overflow: hidden;
        }
        .w2p-sheet h1, .w2p-sheet h2, .w2p-sheet h3 { color: #0f172a; margin: .8em 0 .4em; line-height: 1.3; }
        .w2p-sheet h1 { font-size: 22pt; } .w2p-sheet h2 { font-size: 16pt; } .w2p-sheet h3 { font-size: 13pt; }
        .w2p-sheet p { margin: 0 0 .7em; }
        .w2p-sheet table { border-collapse: collapse; width: 100%; margin: .6em 0; }
        .w2p-sheet td, .w2p-sheet th { border: 1px solid #cbd5e1; padding: 4px 6px; }
        .w2p-sheet img { max-width: 100%; height: auto; }
        .w2p-sheet ul, .w2p-sheet ol { padding-inline-start: 1.4em; }
      `}</style>
    </div>
  );
}
