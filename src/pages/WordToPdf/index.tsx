import { useState, useRef, useMemo } from 'react';
import { FileText, Upload, Trash2, Download, Loader2, AlertTriangle, FileDown, Info } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  DEFAULT_WORD_OPTIONS, type MobileTab, type WordPdfOptions,
} from './types';
import { convertWordToHtml, generatePdfBlob, downloadBlob } from './utils/pdf';
import { MobileTabs } from './components/MobileTabs';
import { SettingsPanel } from './components/SettingsPanel';
import { Paper } from './components/Paper';

interface Props {
  t: any;
  lang: 'ar' | 'en';
}

interface Result { blob: Blob; pages: number; name: string; bytes: number }

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export function WordToPdf({ lang }: Props) {
  const ar = lang === 'ar';
  const [file, setFile] = useState<File | null>(null);
  const [html, setHtml] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [arabicShare, setArabicShare] = useState(0);
  const [options, setOptions] = useState<WordPdfOptions>(DEFAULT_WORD_OPTIONS);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('upload');
  const [dragOver, setDragOver] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const direction: 'rtl' | 'ltr' = options.direction === 'auto'
    ? (arabicShare > 0.3 ? 'rtl' : 'ltr')
    : options.direction;

  const loadFile = async (f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (ext !== 'docx') {
      setError(ar ? 'الملفات المدعومة: .docx فقط. ملفات .doc القديمة غير مدعومة.' : 'Only .docx is supported. Old .doc files are not supported.');
      return;
    }
    setFile(f);
    setLoading(true);
    setError(null);
    setHtml('');
    setResult(null);
    setWarnings([]);
    try {
      const converted = await convertWordToHtml(f);
      setHtml(converted.html);
      setWarnings(converted.warnings);
      setArabicShare(converted.arabicShare);
      if (!converted.html.trim()) setError(ar ? 'لم نجد محتوى في هذا الملف.' : 'No content found in this file.');
      else setMobileTab('preview');
    } catch (err) {
      console.error(err);
      setError(ar ? 'تعذّر قراءة ملف Word. تأكد أنه غير تالف.' : 'Could not read this Word file. Make sure it is not corrupted.');
    } finally {
      setLoading(false);
    }
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) void loadFile(f);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void loadFile(f);
  };

  const update = (next: Partial<WordPdfOptions>) => {
    setOptions(prev => ({ ...prev, ...next }));
    setResult(null);
  };

  const convert = async () => {
    if (!sheetRef.current) return;
    setGenerating(true);
    setError(null);
    try {
      const { blob, pages } = await generatePdfBlob(sheetRef.current, options);
      const base = (file?.name ?? 'document').replace(/\.docx$/i, '');
      setResult({ blob, pages, name: `${base}.pdf`, bytes: blob.size });
      setMobileTab('export');
    } catch (err) {
      console.error(err);
      setError(ar ? 'فشل إنشاء ملف PDF. جرّب جودة أقل.' : 'Could not create the PDF. Try a lower quality.');
    } finally {
      setGenerating(false);
    }
  };

  const reset = () => {
    setFile(null);
    setHtml('');
    setWarnings([]);
    setResult(null);
    setError(null);
    setMobileTab('upload');
  };

  const sheetKey = useMemo(() => JSON.stringify([options, direction]), [options, direction]);

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <FileText size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'Word إلى PDF' : 'Word to PDF'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'حوّل مستند .docx إلى PDF بحجم وهوامش تختارها' : 'Turn a .docx into a PDF with the size and margins you choose'}
          </p>
        </div>
        {result && (
          <span className="ms-auto hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[9px] font-mono text-emerald-300">
            {result.pages} {ar ? 'صفحة' : result.pages === 1 ? 'page' : 'pages'} · {formatSize(result.bytes)}
          </span>
        )}
      </div>

      {file && <MobileTabs lang={lang} mobileTab={mobileTab} onChange={setMobileTab} />}

      <div className="flex flex-1 overflow-hidden">
        <aside className={cn(
          'w-full sm:w-80 max-h-[60vh] sm:max-h-none bg-[#14171C] border-e border-[#2D3139] flex flex-col shrink-0 overflow-y-auto settings-scroll',
          mobileTab === 'upload' ? 'flex' : 'hidden sm:flex',
        )}>
          <div className="p-4 space-y-5">
            {!file ? (
              <label
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={cn(
                  'flex flex-col items-center justify-center gap-3 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-colors',
                  dragOver ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#2D3139] bg-[#0F1115] hover:border-emerald-500/50',
                )}
              >
                <span className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                  <Upload size={20} className="text-emerald-400" />
                </span>
                <span className="text-xs text-gray-200 font-medium text-center">
                  {ar ? 'اسحب ملف Word هنا أو اضغط للاختيار' : 'Drop a Word file here or click to choose'}
                </span>
                <span className="text-[9px] font-mono text-gray-500">.DOCX</span>
                <input ref={fileInputRef} type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={onPick} className="hidden" />
              </label>
            ) : (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0F1115] border border-[#2D3139]">
                <span className="w-10 h-10 rounded-lg bg-blue-500/15 text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">W</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-white font-medium truncate" dir="ltr">{file.name}</p>
                  <p className="text-[9px] text-gray-500 font-mono">{formatSize(file.size)}{loading ? ' · ' + (ar ? 'جاري القراءة' : 'reading') : ''}</p>
                </div>
                <button type="button" onClick={reset} aria-label={ar ? 'إزالة الملف' : 'Remove file'} className="p-1.5 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10">
                  <Trash2 size={14} />
                </button>
              </div>
            )}

            <SettingsPanel lang={lang} options={options} disabled={!file || generating} onChange={update} />

            {warnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-1.5">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-300">
                  <AlertTriangle size={12} />
                  {ar ? `${warnings.length} تنبيه أثناء القراءة` : `${warnings.length} notice${warnings.length > 1 ? 's' : ''} while reading`}
                </p>
                <ul className="text-[9px] text-amber-100/70 leading-relaxed list-disc ps-4 space-y-0.5">
                  {warnings.slice(0, 3).map((w, i) => <li key={i}>{w}</li>)}
                </ul>
                <p className="text-[9px] text-gray-500">
                  {ar ? 'بعض العناصر المعقدة (مثل الأشكال المتقدمة) قد لا تظهر كما في Word.' : 'Some advanced elements (such as complex shapes) may not look exactly as in Word.'}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={convert}
              disabled={!file || !html || generating || loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-white text-xs font-bold uppercase tracking-wider transition-all disabled:cursor-not-allowed"
            >
              {generating ? <><Loader2 size={14} className="animate-spin" />{ar ? 'جاري التحويل...' : 'Converting...'}</> : <><FileDown size={14} />{ar ? 'تحويل إلى PDF' : 'Convert to PDF'}</>}
            </button>

            {error && (
              <div role="alert" className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-[10px] text-red-300">{error}</div>
            )}
          </div>
        </aside>

        <main
          style={{ background: 'var(--tools-page, #0B0D10)' }}
          className={cn(
            'flex-1 flex flex-col min-h-0 overflow-hidden',
            mobileTab === 'preview' || mobileTab === 'export' ? 'flex' : 'hidden sm:flex',
          )}
        >
          {!file ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <div
                className="w-20 h-24 rounded-md border flex flex-col gap-2 p-3"
                style={{ background: 'var(--tools-surface, #171A20)', borderColor: 'var(--tools-line, rgba(255,255,255,0.1))' }}
              >
                <span className="h-1.5 w-2/3 rounded" style={{ background: 'var(--tools-line, rgba(255,255,255,0.15))' }} />
                <span className="h-1 w-full rounded" style={{ background: 'var(--tools-line, rgba(255,255,255,0.1))' }} />
                <span className="h-1 w-full rounded" style={{ background: 'var(--tools-line, rgba(255,255,255,0.1))' }} />
                <span className="h-1 w-5/6 rounded" style={{ background: 'var(--tools-line, rgba(255,255,255,0.1))' }} />
              </div>
              <p className="text-sm font-semibold" style={{ color: 'var(--tools-ink, #e5e7eb)' }}>{ar ? 'لا يوجد مستند بعد' : 'No document yet'}</p>
              <p className="text-xs max-w-xs" style={{ color: 'var(--tools-muted, #9ca3af)' }}>{ar ? 'ارفع ملف .docx لترى معاينة الصفحة هنا قبل التحويل.' : 'Upload a .docx to see a page preview here before converting.'}</p>
              <p className="flex items-center gap-1.5 text-[10px] text-gray-600"><Info size={11} />{ar ? 'تتم القراءة داخل متصفحك، ولا يُرفع الملف.' : 'Reading happens in your browser. Nothing is uploaded.'}</p>
            </div>
          ) : loading ? (
            <div className="flex-1 flex items-center justify-center text-xs text-gray-500 font-mono">{ar ? 'جاري تجهيز المعاينة...' : 'Preparing preview...'}</div>
          ) : (
            <div className="flex-1 overflow-auto settings-scroll">
              <div key={sheetKey}>
                <Paper html={html} options={options} direction={direction} sheetRef={sheetRef} />
              </div>
            </div>
          )}

          {result && (
            <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-t border-emerald-500/30 bg-emerald-500/10">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-emerald-300">{ar ? 'الملف جاهز' : 'Your PDF is ready'}</p>
                <p className="text-[9px] font-mono text-gray-400 truncate" dir="ltr">{result.name} · {result.pages} {ar ? 'صفحة' : result.pages === 1 ? 'page' : 'pages'} · {formatSize(result.bytes)}</p>
              </div>
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, result.name)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[10px] font-bold uppercase"
              >
                <Download size={12} />{ar ? 'تحميل' : 'Download'}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
