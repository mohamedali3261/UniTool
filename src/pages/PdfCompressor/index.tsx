import { useState, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';
import { FileDown, Files } from 'lucide-react';
import { cn } from '../../lib/utils';
import { downloadBlob } from '../../utils/download';
import { uniqueName } from '../../utils/pageRange';
import type { PdfFile, PresetId } from './types';
import { PRESETS } from './types';
import { compressPdfFile, formatBytes } from './utils';
import { UploadPanel } from './components/UploadPanel';
import { ExportPanel } from './components/ExportPanel';
import { FileCard } from './components/FileCard';
import { HowItWorks } from './components/HowItWorks';

interface Props {
  t: any;
  lang: 'ar' | 'en';
}

type Tab = 'files' | 'settings';

export function PdfCompressor({ lang }: Props) {
  const ar = lang === 'ar';
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [preset, setPreset] = useState<PresetId>('balanced');
  const [customQuality, setCustomQuality] = useState(70);
  const [customDpi, setCustomDpi] = useState(110);
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [current, setCurrent] = useState<{ id: number; progress: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<Tab>('files');
  const [nextId, setNextId] = useState(1);
  const [dragging, setDragging] = useState(false);
  const fileMap = useRef(new Map<number, File>());
  const abortRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const quality = preset === 'custom' ? customQuality : PRESETS[preset].quality;
  const dpi = preset === 'custom' ? customDpi : PRESETS[preset].dpi;

  const addFiles = useCallback(async (list: FileList | File[]) => {
    const picked = Array.from(list).filter(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (picked.length === 0) {
      setError(ar ? 'اختر ملفات PDF فقط' : 'Please choose PDF files only');
      return;
    }
    setError(null);
    setLoading(true);
    let id = nextId;
    const added: PdfFile[] = [];
    try {
      for (const f of picked) {
        const thisId = id++;
        fileMap.current.set(thisId, f);
        const pdf = await pdfjsLib.getDocument({ data: (await f.arrayBuffer()).slice(0) }).promise;
        added.push({
          id: thisId,
          name: f.name.replace(/\.pdf$/i, ''),
          originalSize: f.size,
          compressedSize: 0,
          compressedBlob: null,
          keptOriginal: false,
          pages: pdf.numPages,
        });
        pdf.destroy();
      }
      setFiles(prev => [...prev, ...added]);
      setNextId(id);
      setMobileTab('files');
    } catch {
      setError(ar ? 'تعذّر فتح بعض الملفات. قد تكون تالفة أو محمية.' : 'Some files could not be opened. They may be corrupted or protected.');
    } finally {
      setLoading(false);
    }
  }, [nextId, ar]);

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) void addFiles(e.target.files);
    e.target.value = '';
  };

  const removeFile = (id: number) => {
    fileMap.current.delete(id);
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  /** Changing the level makes earlier results stale, so they are cleared. */
  const changePreset = (id: PresetId) => {
    setPreset(id);
    setFiles(prev => prev.map(f => ({ ...f, compressedBlob: null, compressedSize: 0, keptOriginal: false })));
  };

  const setCustom = (kind: 'q' | 'dpi') => (v: number) => {
    if (kind === 'q') setCustomQuality(v); else setCustomDpi(v);
    setFiles(prev => prev.map(f => ({ ...f, compressedBlob: null, compressedSize: 0, keptOriginal: false })));
  };

  const compressAll = async () => {
    if (files.length === 0) return;
    setCompressing(true);
    setError(null);
    abortRef.current = false;
    try {
      for (const f of files) {
        if (abortRef.current) break;
        if (f.compressedBlob || f.keptOriginal) continue;
        const original = fileMap.current.get(f.id);
        if (!original) continue;
        setCurrent({ id: f.id, progress: '' });
        const updated = await compressPdfFile(
          original, f, quality, dpi,
          () => abortRef.current,
          label => setCurrent({ id: f.id, progress: label }),
          (page, total) => `${ar ? 'صفحة' : 'Page'} ${page}/${total}`,
        );
        setFiles(prev => prev.map(p => (p.id === f.id ? updated : p)));
      }
    } catch {
      setError(ar ? 'فشل الضغط. حاول مرة أخرى.' : 'Compression failed. Please try again.');
    } finally {
      setCompressing(false);
      setCurrent(null);
    }
  };

  const downloadOne = (f: PdfFile) => {
    if (f.compressedBlob) downloadBlob(f.compressedBlob, `${f.name}-compressed.pdf`);
  };

  const downloadOriginal = (f: PdfFile) => {
    const original = fileMap.current.get(f.id);
    if (original) downloadBlob(original, `${f.name}.pdf`);
  };

  const downloadAll = async () => {
    const done = files.filter(f => f.compressedBlob);
    if (done.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      const used = new Set<string>();
      for (const f of done) zip.file(uniqueName(`${f.name}-compressed.pdf`, used), f.compressedBlob as Blob);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      downloadBlob(blob, 'compressed-pdfs.zip');
    } catch {
      setError(ar ? 'تعذّر إنشاء ملف ZIP' : 'Could not create the ZIP file');
    } finally {
      setZipping(false);
    }
  };

  const doneFiles = files.filter(f => f.compressedSize > 0 || f.keptOriginal);
  const originalTotal = files.reduce((s, f) => s + f.originalSize, 0);
  const resultTotal = doneFiles.reduce((s, f) => s + (f.keptOriginal ? f.originalSize : f.compressedSize), 0);
  const stateOf = (f: PdfFile): 'queued' | 'working' | 'done' =>
    current?.id === f.id ? 'working' : (f.compressedSize > 0 || f.keptOriginal) ? 'done' : 'queued';

  const onDropFiles = (list: FileList) => { void addFiles(list); };

  const exportPanel = (
    <ExportPanel
      lang={lang}
      preset={preset}
      quality={customQuality}
      dpi={customDpi}
      onPreset={changePreset}
      onQuality={setCustom('q')}
      onDpi={setCustom('dpi')}
      fileCount={files.length}
      doneCount={doneFiles.length}
      originalTotal={originalTotal}
      resultTotal={resultTotal}
      compressing={compressing}
      canCompress={files.length > 0 && !compressing}
      onCompress={compressAll}
      onStop={() => { abortRef.current = true; }}
      onDownloadAll={downloadAll}
      zipping={zipping}
      zipCount={files.filter(f => f.compressedBlob).length}
      error={error}
    />
  );

  return (
    <div
      className="flex flex-col flex-1 overflow-hidden"
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={e => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={e => { if (e.dataTransfer.files.length) { e.preventDefault(); setDragging(false); onDropFiles(e.dataTransfer.files); } }}
    >
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <FileDown size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'ضغط PDF' : 'PDF Compressor'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'قلّل حجم عدة ملفات دفعة واحدة مع معاينة للتوفير' : 'Shrink several files at once and see the savings'}
          </p>
        </div>
        {files.length > 0 && (
          <span className="ms-auto text-[9px] font-mono text-gray-500 hidden sm:inline">
            {files.length} {ar ? 'ملف' : 'files'} · {formatBytes(originalTotal)}
          </span>
        )}
      </div>

      <div className="flex sm:hidden border-b border-[#2D3139] bg-[#14171C] shrink-0">
        {(['files', 'settings'] as Tab[]).map(tab => (
          <button key={tab} type="button" onClick={() => setMobileTab(tab)}
            className={cn('flex-1 py-2.5 text-[9px] font-mono uppercase tracking-widest', mobileTab === tab ? 'text-emerald-300 bg-[#1A1D23]' : 'text-gray-500')}>
            {tab === 'files' ? (ar ? 'الملفات' : 'Files') : (ar ? 'الإعدادات' : 'Settings')}
          </button>
        ))}
      </div>

      <div className="flex flex-1 overflow-hidden">
        <main className={cn('flex-1 min-w-0 overflow-y-auto settings-scroll p-3 sm:p-5 space-y-3', mobileTab === 'files' ? 'block' : 'hidden sm:block')}>
          <UploadPanel lang={lang} loading={loading} fileInputRef={fileInputRef} onFiles={onPick} onDropFiles={onDropFiles} compact={files.length > 0} />

          {dragging && <div className="fixed inset-0 z-50 pointer-events-none border-4 border-dashed border-emerald-400/70 bg-emerald-500/5" />}

          {files.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <HowItWorks lang={lang} />
              <Files size={24} className="mx-auto text-gray-700" />
              <p className="text-sm text-gray-300 font-semibold">{ar ? 'لا توجد ملفات بعد' : 'No files yet'}</p>
              <p className="text-xs text-gray-500">{ar ? 'أضف ملف PDF أو أكثر لتبدأ الضغط.' : 'Add one or more PDFs to start compressing.'}</p>
            </div>
          ) : (
            <div className="grid gap-3 xl:grid-cols-2">
              {files.map(f => (
                <FileCard
                  key={f.id}
                  lang={lang}
                  file={f}
                  state={stateOf(f)}
                  progress={current?.id === f.id ? current.progress : ''}
                  onRemove={() => removeFile(f.id)}
                  onDownload={() => downloadOne(f)}
                  onDownloadOriginal={() => downloadOriginal(f)}
                />
              ))}
            </div>
          )}
        </main>

        <aside className={cn(
          'w-full sm:w-80 shrink-0 bg-[#14171C] border-s border-[#2D3139] overflow-y-auto settings-scroll p-4',
          mobileTab === 'settings' ? 'block' : 'hidden sm:block',
        )}>
          {exportPanel}
        </aside>
      </div>
    </div>
  );
}
