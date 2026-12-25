import { useState, useRef } from 'react';
import { Merge, Upload, Loader2, GripVertical, ChevronUp, ChevronDown, Trash2, Download, FileDown, Eraser } from 'lucide-react';
import { cn } from '../../lib/utils';
import { downloadBlob } from '../../utils/download';
import type { PdfFile, PdfMergerProps, MergeOptions } from './types';
import { readPdfFiles, mergePdfFiles, formatSize, selectedPages } from './utils';
import { HowItWorks } from './components/HowItWorks';

export function PdfMerger({ lang }: PdfMergerProps) {
  const ar = lang === 'ar';
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [nextId, setNextId] = useState(1);
  const [loading, setLoading] = useState(false);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);
  const [options, setOptions] = useState<MergeOptions>({ outputName: 'merged', pageNumbers: false });
  const [result, setResult] = useState<{ blob: Blob; pages: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = async (list: File[]) => {
    setLoading(true);
    setError(null);
    try {
      const added = await readPdfFiles(list, nextId);
      if (added.length === 0) setError(ar ? 'اختر ملفات PDF فقط' : 'Please choose PDF files only');
      setFiles(prev => [...prev, ...added]);
      setNextId(n => n + added.length);
      setResult(null);
    } catch {
      setError(ar ? 'تعذّر فتح بعض الملفات. قد تكون تالفة أو محمية بكلمة مرور.' : 'Some files could not be opened. They may be corrupted or password-protected.');
    } finally {
      setLoading(false);
    }
  };

  const move = (id: number, dir: -1 | 1) => {
    setFiles(prev => {
      const i = prev.findIndex(f => f.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setResult(null);
  };

  const dropOn = (targetId: number) => {
    if (dragId === null || dragId === targetId) return;
    setFiles(prev => {
      const from = prev.findIndex(f => f.id === dragId);
      const to = prev.findIndex(f => f.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
    setOverId(null);
    setResult(null);
  };

  const setRange = (id: number, range: string) => {
    setFiles(prev => prev.map(f => (f.id === id ? { ...f, range } : f)));
    setResult(null);
  };

  const remove = (id: number) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    setResult(null);
  };

  const included = files.map(f => ({ file: f, sel: selectedPages(f) }));
  const totalPages = included.reduce((s, x) => s + ('pages' in x.sel ? x.sel.pages.length : 0), 0);
  const hasRangeError = included.some(x => 'error' in x.sel);
  const canMerge = files.length >= 2 && totalPages > 0 && !hasRangeError && !merging;

  const merge = async () => {
    if (!canMerge) return;
    setMerging(true);
    setError(null);
    try {
      const blob = await mergePdfFiles(files, options);
      setResult({ blob, pages: totalPages });
    } catch {
      setError(ar ? 'تعذّر دمج الملفات. تأكد من أنها غير تالفة.' : 'Could not merge the files. Make sure they are not corrupted.');
    } finally {
      setMerging(false);
    }
  };

  const outName = (options.outputName.trim() || 'merged').replace(/\.pdf$/i, '');

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 flex items-center justify-center shadow-lg shadow-teal-500/20">
          <Merge size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'دمج PDF' : 'PDF Merger'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'رتّب الملفات، اختر صفحات كل ملف، ثم ادمجها في ملف واحد' : 'Order files, pick pages from each, then merge into one PDF'}
          </p>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden flex-col lg:flex-row">
        <main className="flex-1 min-w-0 overflow-y-auto settings-scroll p-3 sm:p-5 space-y-3">
          <label
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); if (e.dataTransfer.files.length) void addFiles(Array.from(e.dataTransfer.files)); }}
            className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-[#2D3139] bg-[#0F1115] hover:border-teal-500/50 cursor-pointer transition-colors"
          >
            <span className="w-9 h-9 rounded-full bg-teal-500/15 flex items-center justify-center shrink-0">
              {loading ? <Loader2 size={16} className="text-teal-300 animate-spin" /> : <Upload size={16} className="text-teal-300" />}
            </span>
            <span className="text-xs text-gray-200">{ar ? 'أضف ملفات PDF (اسحب هنا أو اضغط)' : 'Add PDFs (drop here or click)'}</span>
            <input ref={inputRef} type="file" multiple accept="application/pdf,.pdf" className="hidden"
              onChange={e => { if (e.target.files?.length) void addFiles(Array.from(e.target.files)); e.target.value = ''; }} />
          </label>

          {files.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <HowItWorks lang={lang} />
              <p className="text-sm font-semibold text-gray-300">{ar ? 'أضف ملفين على الأقل' : 'Add at least two files'}</p>
              <p className="text-xs text-gray-500">{ar ? 'ستظهر الملفات هنا بالترتيب الذي ستُدمج به.' : 'Files appear here in the order they will be merged.'}</p>
            </div>
          ) : (
            <ol className="space-y-2">
              {files.map((f, idx) => {
                const sel = selectedPages(f);
                const err = 'error' in sel;
                const count = 'pages' in sel ? sel.pages.length : 0;
                return (
                  <li
                    key={f.id}
                    draggable
                    onDragStart={() => setDragId(f.id)}
                    onDragOver={e => { e.preventDefault(); setOverId(f.id); }}
                    onDragEnd={() => { setDragId(null); setOverId(null); }}
                    onDrop={e => { e.preventDefault(); dropOn(f.id); }}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-xl bg-[#14171C] border transition-colors',
                      overId === f.id && dragId !== f.id ? 'border-teal-400' : 'border-[#2D3139]',
                      dragId === f.id && 'opacity-50',
                    )}
                  >
                    <GripVertical size={16} className="text-gray-600 mt-2 cursor-grab shrink-0" aria-hidden="true" />
                    <span className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-200 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <p className="text-[11px] text-white font-medium truncate" dir="ltr">{f.name}.pdf</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[9px] text-gray-500">
                          {ar ? 'الصفحات' : 'Pages'}
                          <input
                            value={f.range}
                            onChange={e => setRange(f.id, e.target.value)}
                            placeholder={`1-${f.pageCount}`}
                            dir="ltr"
                            aria-invalid={err}
                            className={cn(
                              'w-28 bg-[#0F1115] border rounded-md px-2 py-1 text-[10px] font-mono text-gray-200 placeholder:text-gray-600 focus:outline-none',
                              err ? 'border-red-500/60' : 'border-[#2D3139] focus:border-teal-500/60',
                            )}
                          />
                        </label>
                        <span className={cn('text-[9px] font-mono', err ? 'text-red-400' : 'text-gray-500')}>
                          {err ? (ar ? 'نطاق غير صحيح' : 'Invalid range') : `${count}/${f.pageCount} ${ar ? 'صفحة' : 'pages'} · ${formatSize(f.size)}`}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button type="button" onClick={() => move(f.id, -1)} disabled={idx === 0} aria-label={ar ? 'للأعلى' : 'Move up'} className="p-1 rounded text-gray-500 hover:text-gray-200 disabled:opacity-30"><ChevronUp size={14} /></button>
                      <button type="button" onClick={() => move(f.id, 1)} disabled={idx === files.length - 1} aria-label={ar ? 'للأسفل' : 'Move down'} className="p-1 rounded text-gray-500 hover:text-gray-200 disabled:opacity-30"><ChevronDown size={14} /></button>
                    </div>
                    <button type="button" onClick={() => remove(f.id)} aria-label={ar ? 'إزالة' : 'Remove'} className="p-1 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10 shrink-0"><Trash2 size={14} /></button>
                  </li>
                );
              })}
            </ol>
          )}
        </main>

        <aside className="w-full lg:w-80 shrink-0 bg-[#14171C] border-t lg:border-t-0 lg:border-s border-[#2D3139] overflow-y-auto settings-scroll p-4 space-y-5">
          <section className="rounded-xl bg-[#0F1115] border border-[#2D3139] p-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[9px] text-gray-500">{ar ? 'الملفات' : 'Files'}</p>
              <p className="text-lg font-semibold text-white font-mono">{files.length}</p>
            </div>
            <div>
              <p className="text-[9px] text-gray-500">{ar ? 'صفحات الناتج' : 'Output pages'}</p>
              <p className="text-lg font-semibold text-teal-300 font-mono">{totalPages}</p>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-[9px] font-mono uppercase tracking-wider text-gray-500">{ar ? 'الخيارات' : 'Options'}</h3>
            <label className="block space-y-1">
              <span className="text-[10px] text-gray-300">{ar ? 'اسم الملف الناتج' : 'Output file name'}</span>
              <div className="flex items-center gap-1 bg-[#0F1115] border border-[#2D3139] rounded-lg px-2">
                <input
                  value={options.outputName}
                  onChange={e => { setOptions(o => ({ ...o, outputName: e.target.value })); setResult(null); }}
                  dir="ltr"
                  className="flex-1 min-w-0 bg-transparent py-2 text-xs text-white focus:outline-none"
                />
                <span className="text-[10px] text-gray-500 font-mono">.pdf</span>
              </div>
            </label>
            <label className="flex items-center justify-between text-[10px] text-gray-300">
              {ar ? 'أرقام الصفحات في أسفل كل صفحة' : 'Add page numbers at the bottom'}
              <input type="checkbox" className="accent-emerald-500" checked={options.pageNumbers}
                onChange={e => { setOptions(o => ({ ...o, pageNumbers: e.target.checked })); setResult(null); }} />
            </label>
          </section>

          <div className="space-y-2">
            <button type="button" onClick={merge} disabled={!canMerge}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-white text-xs font-bold uppercase tracking-wider disabled:cursor-not-allowed">
              {merging ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
              {ar ? 'دمج الملفات' : 'Merge files'}
            </button>
            {files.length > 0 && (
              <button type="button" onClick={() => { setFiles([]); setResult(null); }} className="w-full flex items-center justify-center gap-1.5 py-2 text-[10px] text-gray-500 hover:text-red-300">
                <Eraser size={11} />{ar ? 'مسح الكل' : 'Clear all'}
              </button>
            )}
          </div>

          {files.length > 0 && files.length < 2 && (
            <p className="text-[9px] text-gray-500">{ar ? 'أضف ملفًا آخر على الأقل للدمج.' : 'Add at least one more file to merge.'}</p>
          )}

          {result && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-2">
              <p className="text-[11px] font-semibold text-emerald-300">{ar ? 'تم الدمج' : 'Merged'} · {result.pages} {ar ? 'صفحة' : 'pages'}</p>
              <p className="text-[9px] font-mono text-gray-400" dir="ltr">{outName}.pdf · {formatSize(result.blob.size)}</p>
              <button type="button" onClick={() => downloadBlob(result.blob, `${outName}.pdf`)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold">
                <Download size={12} />{ar ? 'تحميل' : 'Download'}
              </button>
            </div>
          )}

          {error && <div role="alert" className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-[10px] text-red-300">{error}</div>}
        </aside>
      </div>
    </div>
  );
}
