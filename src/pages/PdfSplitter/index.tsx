import { useMemo, useRef, useState } from 'react';
import { Scissors, Upload, Loader2, Trash2, Download, Info } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { PdfSplitterProps, SplitFile, SplitMode } from './types';
import { readPdfFile, buildParts, exportParts } from './utils';

const MODES: { id: SplitMode; en: string; ar: string; hint: { en: string; ar: string } }[] = [
  { id: 'extract', en: 'Extract', ar: 'استخراج', hint: { en: 'Keep only the selected pages', ar: 'احتفظ بالصفحات المحددة فقط' } },
  { id: 'remove', en: 'Remove', ar: 'حذف', hint: { en: 'Drop the selected pages', ar: 'احذف الصفحات المحددة' } },
  { id: 'every', en: 'Every N', ar: 'كل N صفحة', hint: { en: 'One file per N pages', ar: 'ملف لكل N صفحة' } },
  { id: 'ranges', en: 'Ranges', ar: 'نطاقات', hint: { en: 'Each group becomes a file', ar: 'كل مجموعة تصبح ملفًا' } },
];

export function PdfSplitter({ lang }: PdfSplitterProps) {
  const ar = lang === 'ar';
  const [file, setFile] = useState<SplitFile | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<SplitMode>('extract');
  const [everyN, setEveryN] = useState(2);
  const [rangeText, setRangeText] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragSelect, setDragSelect] = useState<boolean | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFile = async (f: File) => {
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) {
      setError(ar ? 'اختر ملف PDF فقط' : 'Please choose a PDF file');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setFile(await readPdfFile(f));
      setSelected(new Set());
    } catch {
      setError(ar ? 'تعذّر فتح الملف. قد يكون تالفًا أو محميًا بكلمة مرور.' : 'Could not open this file. It may be corrupted or protected.');
    } finally {
      setLoading(false);
    }
  };

  const togglePage = (page: number, value?: boolean) => {
    setSelected(prev => {
      const next = new Set(prev);
      const on = value ?? !next.has(page);
      if (on) next.add(page); else next.delete(page);
      return next;
    });
  };

  const setMany = (pages: number[], on: boolean) => {
    setSelected(prev => {
      const next = new Set(prev);
      pages.forEach(p => (on ? next.add(p) : next.delete(p)));
      return next;
    });
  };

  const result = useMemo(() => {
    if (!file) return null;
    return buildParts(file, mode, selected, everyN, rangeText);
  }, [file, mode, selected, everyN, rangeText]);

  const parts = result && 'parts' in result ? result.parts : [];
  const partError = result && 'error' in result ? result.error : null;
  const outputPages = parts.reduce((s, p) => s + p.pages.length, 0);
  const usesGrid = mode === 'extract' || mode === 'remove';

  const exportNow = async () => {
    if (!file || parts.length === 0) return;
    setExporting(true);
    setError(null);
    try {
      const ok = await exportParts(file, parts);
      if (!ok) setError(ar ? 'تعذّر تنزيل الملف' : 'Could not download the file');
    } catch {
      setError(ar ? 'خطأ أثناء التقسيم' : 'Error while splitting');
    } finally {
      setExporting(false);
    }
  };

  const partErrorText = partError === 'none'
    ? (ar ? (mode === 'extract' ? 'حدد صفحة واحدة على الأقل' : 'لا توجد صفحات متبقية بعد الحذف') : (mode === 'extract' ? 'Select at least one page' : 'No pages would remain'))
    : partError === 'every' ? (ar ? 'أدخل رقمًا أكبر من صفر' : 'Enter a number greater than zero')
    : partError === 'range' ? (ar ? 'نطاق غير صحيح، مثال: 1-3, 4-6' : 'Invalid range, e.g. 1-3, 4-6')
    : null;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Scissors size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'تقسيم PDF' : 'PDF Splitter'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'استخرج صفحات، احذف صفحات، أو قسّم الملف إلى أجزاء' : 'Extract pages, remove pages, or split a file into parts'}
          </p>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden flex-col lg:flex-row">
        <main className="flex-1 min-w-0 overflow-y-auto settings-scroll p-3 sm:p-5 space-y-4">
          {!file ? (
            <label
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) void loadFile(f); }}
              className={cn(
                'flex flex-col items-center justify-center gap-3 p-10 rounded-xl border-2 border-dashed cursor-pointer transition-colors',
                dragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#2D3139] bg-[#0F1115] hover:border-emerald-500/50',
              )}
            >
              <span className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                {loading ? <Loader2 size={18} className="text-emerald-300 animate-spin" /> : <Upload size={18} className="text-emerald-300" />}
              </span>
              <span className="text-xs text-gray-200 font-medium text-center">{ar ? 'اسحب ملف PDF هنا أو اضغط للاختيار' : 'Drop a PDF here or click to choose'}</span>
              <span className="text-[9px] font-mono text-gray-500">.PDF</span>
              <input ref={fileInputRef} type="file" accept="application/pdf,.pdf" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void loadFile(f); }} />
            </label>
          ) : (
            <>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#14171C] border border-[#2D3139]">
                <span className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-300 text-[9px] font-bold font-mono flex items-center justify-center shrink-0">PDF</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-white font-medium truncate" dir="ltr">{file.name}.pdf</p>
                  <p className="text-[9px] font-mono text-gray-500">{file.pageCount} {ar ? 'صفحة' : 'pages'}</p>
                </div>
                <button type="button" onClick={() => { setFile(null); setSelected(new Set()); setError(null); }} aria-label={ar ? 'إزالة' : 'Remove'}
                  className="p-1.5 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10">
                  <Trash2 size={14} />
                </button>
              </div>

              {usesGrid ? (
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setMany(Array.from({ length: file.pageCount }, (_, i) => i + 1), true)} className="px-2.5 py-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[9px] text-gray-300">{ar ? 'تحديد الكل' : 'Select all'}</button>
                    <button type="button" onClick={() => setMany(Array.from({ length: file.pageCount }, (_, i) => i + 1).filter(p => p % 2 === 1), true)} className="px-2.5 py-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[9px] text-gray-300">{ar ? 'الفردية' : 'Odd pages'}</button>
                    <button type="button" onClick={() => setMany(Array.from({ length: file.pageCount }, (_, i) => i + 1).filter(p => p % 2 === 0), true)} className="px-2.5 py-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[9px] text-gray-300">{ar ? 'الزوجية' : 'Even pages'}</button>
                    <button type="button" onClick={() => setSelected(new Set())} className="px-2.5 py-1.5 rounded-md text-[9px] text-gray-500 hover:text-gray-300">{ar ? 'مسح التحديد' : 'Clear'}</button>
                    <span className="ms-auto text-[9px] font-mono text-gray-500">{selected.size}/{file.pageCount} {ar ? 'محددة' : 'selected'}</span>
                  </div>
                  <p className="text-[9px] text-gray-500">{ar ? 'اضغط الصفحة للتحديد، أو اسحب فوق عدة صفحات.' : 'Click a page to select it, or drag across several pages.'}</p>
                  <div
                    className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-8 gap-2 select-none"
                    onMouseUp={() => setDragSelect(null)}
                    onMouseLeave={() => setDragSelect(null)}
                  >
                    {Array.from({ length: file.pageCount }, (_, i) => i + 1).map(page => {
                      const on = selected.has(page);
                      return (
                        <button
                          key={page}
                          type="button"
                          onMouseDown={e => { e.preventDefault(); const v = !on; setDragSelect(v); togglePage(page, v); }}
                          onMouseEnter={() => { if (dragSelect !== null) togglePage(page, dragSelect); }}
                          aria-pressed={on}
                          className={cn(
                            'relative aspect-[3/4] rounded-lg border-2 text-[11px] font-mono font-bold transition-colors',
                            on
                              ? mode === 'extract' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-red-500/15 border-red-400 text-red-200'
                              : 'bg-[#14171C] border-[#2D3139] text-gray-500 hover:border-gray-600',
                          )}
                        >
                          {page}
                          {on && <span className={cn('absolute top-1 end-1 w-2 h-2 rounded-full', mode === 'extract' ? 'bg-emerald-400' : 'bg-red-400')} />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : (
                <section className="rounded-xl bg-[#14171C] border border-[#2D3139] p-4 space-y-3">
                  {mode === 'every' ? (
                    <label className="block space-y-2">
                      <span className="text-[10px] text-gray-300">{ar ? 'عدد الصفحات في كل ملف' : 'Pages per file'}</span>
                      <input type="number" min={1} max={file.pageCount} value={everyN} onChange={e => setEveryN(parseInt(e.target.value, 10))} dir="ltr"
                        className="w-32 bg-[#0F1115] border border-[#2D3139] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500/60" />
                    </label>
                  ) : (
                    <label className="block space-y-2">
                      <span className="text-[10px] text-gray-300">{ar ? 'النطاقات (كل مجموعة ملف منفصل)' : 'Ranges (each group becomes a file)'}</span>
                      <input value={rangeText} onChange={e => setRangeText(e.target.value)} dir="ltr" placeholder={`1-${Math.min(3, file.pageCount)}, ${Math.min(4, file.pageCount)}-${file.pageCount}`}
                        className="w-full bg-[#0F1115] border border-[#2D3139] rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-gray-600 focus:outline-none focus:border-emerald-500/60" />
                    </label>
                  )}
                  <p className="flex items-start gap-1.5 text-[9px] text-gray-500"><Info size={11} className="mt-0.5 shrink-0" />
                    {ar ? 'عدد الملفات الناتجة يظهر في الجانب، وإذا كانت أكثر من ملف يتم تنزيلها في ZIP.' : 'The number of output files is shown on the side. Several files download as a ZIP.'}
                  </p>
                </section>
              )}
            </>
          )}

          {error && <div role="alert" className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-[10px] text-red-300">{error}</div>}
        </main>

        <aside className="w-full lg:w-80 shrink-0 bg-[#14171C] border-t lg:border-t-0 lg:border-s border-[#2D3139] overflow-y-auto settings-scroll p-4 space-y-5">
          <section className="space-y-2">
            <h3 className="text-[9px] font-mono uppercase tracking-wider text-gray-500">{ar ? 'الوضع' : 'Mode'}</h3>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map(m => (
                <button key={m.id} type="button" onClick={() => setMode(m.id)} aria-pressed={mode === m.id}
                  className={cn('text-start p-2.5 rounded-lg border transition-colors',
                    mode === m.id ? 'bg-emerald-600/20 border-emerald-500/60' : 'bg-[#0F1115] border-[#2D3139] hover:border-gray-600')}>
                  <span className="block text-[11px] font-semibold text-white">{ar ? m.ar : m.en}</span>
                  <span className="block text-[8px] text-gray-500">{ar ? m.hint.ar : m.hint.en}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl bg-[#0F1115] border border-[#2D3139] p-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[9px] text-gray-500">{ar ? 'ملفات ناتجة' : 'Output files'}</p>
              <p className="text-lg font-semibold text-white font-mono">{parts.length}</p>
            </div>
            <div>
              <p className="text-[9px] text-gray-500">{ar ? 'صفحات' : 'Pages'}</p>
              <p className="text-lg font-semibold text-emerald-300 font-mono">{outputPages}</p>
            </div>
          </section>

          {parts.length > 1 && (
            <ul className="space-y-1 max-h-48 overflow-y-auto settings-scroll">
              {parts.map(p => (
                <li key={p.name} className="flex items-center justify-between gap-2 text-[9px] font-mono text-gray-400 bg-[#0F1115] border border-[#2D3139] rounded-md px-2 py-1.5">
                  <span className="truncate" dir="ltr">{p.name}</span>
                  <span className="shrink-0 text-gray-500">{p.pages.length} {ar ? 'ص' : 'p'}</span>
                </li>
              ))}
            </ul>
          )}

          {partErrorText && file && <p className="text-[10px] text-amber-300">{partErrorText}</p>}

          <button type="button" onClick={exportNow} disabled={!file || parts.length === 0 || exporting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-white text-xs font-bold uppercase tracking-wider disabled:cursor-not-allowed">
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {parts.length > 1 ? (ar ? 'تنزيل ZIP' : 'Download ZIP') : (ar ? 'تنزيل PDF' : 'Download PDF')}
          </button>
        </aside>
      </div>
    </div>
  );
}
