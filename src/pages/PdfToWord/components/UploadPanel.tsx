import type { RefObject } from 'react';
import { Upload, Loader2, FileText, Trash2, FileDown } from 'lucide-react';
import type { PdfPage, ConvertOptions, TextDirection } from '../types';

export type OutputFormat = 'docx' | 'txt';

interface Props {
  lang: 'ar' | 'en';
  pdfFile: File | null;
  pages: PdfPage[];
  generating: boolean;
  error: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  options: ConvertOptions;
  format: OutputFormat;
  onOptionsChange: (o: ConvertOptions) => void;
  onFormatChange: (f: OutputFormat) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onGenerate: () => void;
  onRemove: () => void;
}

const DIRECTIONS: { id: TextDirection; en: string; ar: string }[] = [
  { id: 'auto', en: 'Auto', ar: 'تلقائي' },
  { id: 'rtl', en: 'RTL', ar: 'من اليمين' },
  { id: 'ltr', en: 'LTR', ar: 'من اليسار' },
];

export function UploadPanel({
  lang, pdfFile, pages, generating, error, fileInputRef, options, format,
  onOptionsChange, onFormatChange, onFileUpload, onGenerate, onRemove,
}: Props) {
  const ar = lang === 'ar';
  const set = <K extends keyof ConvertOptions>(key: K, value: ConvertOptions[K]) => onOptionsChange({ ...options, [key]: value });
  const hasText = pages.some(p => p.chars > 0);

  return (
    <div className="p-3 space-y-4 sm:p-4">
      {!pdfFile ? (
        <label className="group relative flex flex-col items-center justify-center gap-2 p-6 bg-[#0F1115] border-2 border-dashed border-[#2D3139] hover:border-blue-500/50 rounded-lg transition-all cursor-pointer">
          <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
            <Upload size={20} className="text-blue-500" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-xs text-gray-300 font-medium">
              {ar ? 'انقر لاختيار ملف PDF' : 'Click to select PDF'}
            </p>
            <p className="text-[8px] text-gray-500 font-mono uppercase">PDF</p>
          </div>
          <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" onChange={onFileUpload} className="hidden" />
        </label>
      ) : (
        <div className="space-y-4">
          <div className="bg-[#0F1115] border border-[#2D3139] rounded-lg p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
              <FileText size={18} className="text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-white font-medium truncate" dir="ltr">{pdfFile.name}</p>
              <p className="text-[8px] text-gray-500 font-mono">
                {(pdfFile.size / 1024).toFixed(1)} KB · {pages.length} {ar ? 'صفحة' : 'pages'}
              </p>
            </div>
            <button onClick={onRemove} aria-label={ar ? 'إزالة الملف' : 'Remove file'} className="p-1.5 hover:bg-red-500/20 rounded text-red-400 transition-colors">
              <Trash2 size={14} />
            </button>
          </div>

          <fieldset className="space-y-2" disabled={generating}>
            <legend className="text-[9px] font-mono uppercase text-gray-500 mb-2">{ar ? 'اتجاه النص' : 'Text direction'}</legend>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0F1115] rounded-lg">
              {DIRECTIONS.map(d => (
                <button
                  key={d.id}
                  onClick={() => set('direction', d.id)}
                  aria-pressed={options.direction === d.id}
                  className={`py-1.5 rounded text-[9px] font-bold transition-colors ${options.direction === d.id ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-white/5'}`}
                >
                  {ar ? d.ar : d.en}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2" disabled={generating}>
            <legend className="text-[9px] font-mono uppercase text-gray-500 mb-2">{ar ? 'حجم الخط' : 'Font size'}</legend>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[#0F1115] rounded-lg">
              {([10, 11, 12, 14] as const).map(size => (
                <button
                  key={size}
                  onClick={() => set('fontSize', size)}
                  aria-pressed={options.fontSize === size}
                  className={`py-1.5 rounded text-[9px] font-bold font-mono transition-colors ${options.fontSize === size ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-white/5'}`}
                >
                  {size}pt
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2" disabled={generating}>
            <legend className="text-[9px] font-mono uppercase text-gray-500 mb-2">{ar ? 'الإعدادات' : 'Options'}</legend>
            <label className="flex items-center justify-between text-[10px] text-gray-300">
              {ar ? 'عناوين الصفحات' : 'Page headings'}
              <input type="checkbox" className="accent-emerald-500" checked={options.pageHeadings} onChange={e => set('pageHeadings', e.target.checked)} />
            </label>
            <label className="flex items-center justify-between text-[10px] text-gray-300">
              {ar ? 'فاصل صفحة بين الصفحات' : 'Page break between pages'}
              <input type="checkbox" className="accent-emerald-500" checked={options.pageBreaks} onChange={e => set('pageBreaks', e.target.checked)} />
            </label>
          </fieldset>

          <fieldset className="space-y-2" disabled={generating}>
            <legend className="text-[9px] font-mono uppercase text-gray-500 mb-2">{ar ? 'صيغة الملف' : 'File format'}</legend>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F1115] rounded-lg">
              {(['docx', 'txt'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => onFormatChange(f)}
                  aria-pressed={format === f}
                  className={`py-1.5 rounded text-[9px] font-bold font-mono uppercase transition-colors ${format === f ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-white/5'}`}
                >
                  {f === 'docx' ? 'Word (.docx)' : (ar ? 'نص (.txt)' : 'Text (.txt)')}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            onClick={onGenerate}
            disabled={pages.length === 0 || generating || !hasText}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 disabled:from-gray-800 disabled:to-gray-800 text-white rounded-lg transition-all font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-500/30 disabled:shadow-none disabled:cursor-not-allowed"
          >
            {generating ? (
              <><Loader2 size={14} className="animate-spin" />{ar ? 'جاري التحويل...' : 'Converting...'}</>
            ) : (
              <><FileDown size={14} />{ar ? 'تحويل' : 'Convert'}</>
            )}
          </button>

          {error && (
            <div className="p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-[9px] text-red-400 font-mono">{error}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
