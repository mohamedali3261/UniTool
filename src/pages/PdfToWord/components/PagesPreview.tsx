import { Download, FileText, FileDown, ScanText } from 'lucide-react';
import type { PdfPage } from '../types';
import { HowItWorks } from './HowItWorks';

interface Props {
  lang: 'ar' | 'en';
  pages: PdfPage[];
  loading: boolean;
  resultBlob: Blob | null;
  resultName: string | null;
  onDownload: () => void;
}

export function PagesPreview({ lang, pages, loading, resultBlob, resultName, onDownload }: Props) {
  const ar = lang === 'ar';
  if (pages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md text-center">
          {loading ? (
            <p className="text-[10px] text-gray-500 font-mono">{ar ? 'جاري تحليل ملف PDF...' : 'Analyzing PDF...'}</p>
          ) : (
            <>
              <HowItWorks lang={lang} />
              <h2 className="text-base font-bold text-white mb-1">{ar ? 'لم تُضف ملفًا بعد' : 'No file yet'}</h2>
              <p className="text-xs text-gray-500">{ar ? 'ارفع ملف PDF للبدء' : 'Upload a PDF to get started'}</p>
            </>
          )}
        </div>
      </div>
    );
  }

  const totalWords = pages.reduce((sum, p) => sum + p.words, 0);
  const emptyPages = pages.filter(p => p.chars === 0).map(p => p.pageNum);
  const scanned = emptyPages.length === pages.length;

  return (
    <div className="flex-1 overflow-y-auto settings-scroll p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-[8px] font-mono text-gray-500">
        <span className="px-2 py-1 rounded bg-white/[0.04]">{pages.length} {ar ? 'صفحة' : 'pages'}</span>
        <span className="px-2 py-1 rounded bg-white/[0.04]">{totalWords.toLocaleString()} {ar ? 'كلمة' : 'words'}</span>
        {!scanned && emptyPages.length > 0 && (
          <span className="px-2 py-1 rounded bg-amber-500/10 text-amber-300">
            {ar ? `صفحات بدون نص: ${emptyPages.join('، ')}` : `Pages without text: ${emptyPages.join(', ')}`}
          </span>
        )}
      </div>

      {scanned && (
        <div className="flex gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
          <ScanText size={18} className="text-amber-300 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-[10px] text-amber-200 font-bold">
              {ar ? 'هذا الملف يبدو ممسوحًا ضوئيًا' : 'This looks like a scanned PDF'}
            </p>
            <p className="text-[9px] text-amber-100/80 leading-relaxed">
              {ar
                ? 'الملف لا يحتوي على طبقة نص، لذلك لن يُستخرج أي نص. استخدم أداة التعرف على النص (OCR) أولًا ثم أعد التحويل.'
                : 'The file has no text layer, so no text can be extracted. Run OCR first, then convert again.'}
            </p>
          </div>
        </div>
      )}

      {pages.map(page => (
        <div key={page.pageNum} className="bg-[#14171C] border border-[#2D3139] rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#2D3139]">
            <span className="text-[9px] font-mono text-blue-400 font-bold">
              {ar ? `صفحة ${page.pageNum}` : `Page ${page.pageNum}`}
            </span>
            <span className="flex items-center gap-2 text-[8px] font-mono text-gray-600">
              {page.rtl && <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300">RTL</span>}
              <span>{page.words} {ar ? 'كلمة' : 'words'}</span>
            </span>
          </div>
          <div className="p-3 space-y-2" dir={page.rtl ? 'rtl' : 'ltr'}>
            {page.paragraphs.length > 0 ? page.paragraphs.map((p, i) => (
              <p key={i} dir={p.rtl ? 'rtl' : 'ltr'} className={`text-[10px] text-gray-300 leading-relaxed break-words ${p.rtl ? 'text-right' : 'text-left'}`}>
                {p.text}
              </p>
            )) : (
              <p className="text-[9px] text-gray-600 italic">
                {ar ? 'صفحة بدون نص قابل للاستخراج' : 'Page with no extractable text'}
              </p>
            )}
          </div>
        </div>
      ))}

      {resultBlob && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileDown size={16} className="text-green-400" />
            <div>
              <p className="text-[10px] text-green-400 font-bold">
                {ar ? 'جاهز للتحميل' : 'Ready to download'}
              </p>
              <p className="text-[8px] text-gray-500 font-mono truncate max-w-[200px]">{resultName}</p>
            </div>
          </div>
          <button
            onClick={onDownload}
            className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-lg text-[9px] font-bold uppercase transition-all"
          >
            <Download size={12} />
            {ar ? 'تحميل' : 'Download'}
          </button>
        </div>
      )}
    </div>
  );
}
