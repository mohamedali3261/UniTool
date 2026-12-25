import { useState, useEffect, useRef, useMemo } from 'react';
import { FileType2, ImagePlus, Layers } from 'lucide-react';
import JSZip from 'jszip';
import { cn } from '../../lib/utils';
import type { FileHandoffTarget } from '../../types/app';
import { ImageCropModal } from '../../components/image-crop/ImageCropModal';
import type { CropResult } from '../../components/image-crop/ImageCropModal';
import type { ExportOptions, PageImage } from './types';
import {
  downloadUrl, exportPage, loadImageAsDataUrl, loadImageToCanvas, loadPdfPages,
  outputSize, parsePageRange, uniqueName,
} from './utils';
import { EXPORT_PRESETS, type PresetId } from './presets';
import { PageCard } from './components/PageCard';
import { UploadPanel } from './components/UploadPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { HowItWorks } from './components/HowItWorks';

interface Props {
  t: any;
  lang: 'ar' | 'en';
  onSendFilesToTool: (target: FileHandoffTarget, files: File[]) => void;
}

const DEFAULT_OPTIONS: ExportOptions = { format: 'png', quality: 0.92, dpi: 150 };

export function PdfToImage({ lang, onSendFilesToTool }: Props) {
  const ar = lang === 'ar';
  const [pages, setPages] = useState<PageImage[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [options, setOptions] = useState<ExportOptions>(DEFAULT_OPTIONS);
  const [presetId, setPresetId] = useState<PresetId | null>(null);
  const [rangeInput, setRangeInput] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [sendingToTool, setSendingToTool] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [sampleSize, setSampleSize] = useState<{ width: number; height: number } | null>(null);
  const [mobileTab, setMobileTab] = useState<'upload' | 'pages' | 'export'>('upload');
  const [cropTarget, setCropTarget] = useState<PageImage | null>(null);

  const idRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedPages = useMemo(() => pages.filter(p => selectedIds.has(p.id)), [pages, selectedIds]);
  const allSelected = pages.length > 0 && selectedIds.size === pages.length;

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(null), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  // Show the output pixel size of the first selected page for the chosen DPI.
  useEffect(() => {
    let cancelled = false;
    const first = selectedPages[0];
    if (!first) { setSampleSize(null); return; }
    outputSize(first, options.dpi).then(size => { if (!cancelled) setSampleSize(size); }).catch(() => setSampleSize(null));
    return () => { cancelled = true; };
  }, [selectedPages, options.dpi]);

  const changeOptions = (patch: Partial<ExportOptions>) => {
    setOptions(prev => ({ ...prev, ...patch }));
    setPresetId(null);
  };

  const applyPreset = (id: PresetId) => {
    const preset = EXPORT_PRESETS.find(p => p.id === id);
    if (!preset) return;
    setOptions(preset.options);
    setPresetId(id);
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length > 0) void importFiles(files);
  };

  const importFiles = async (files: File[]) => {
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const added: PageImage[] = [];
      for (const f of files) {
        if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
          const pdfPages = await loadPdfPages(f, idRef.current);
          idRef.current += pdfPages.length;
          added.push(...pdfPages);
        } else if (f.type.startsWith('image/')) {
          const raw = await loadImageAsDataUrl(f);
          const { dataUrl, width, height } = await loadImageToCanvas(raw);
          added.push({ id: idRef.current++, dataUrl, width, height, name: f.name.replace(/\.[^.]+$/, '') });
        }
      }
      if (added.length === 0) {
        setError(ar ? 'اختر ملف PDF أو صورًا' : 'Please choose a PDF or image files');
        return;
      }
      setPages(prev => [...prev, ...added]);
      setSelectedIds(prev => new Set([...prev, ...added.map(p => p.id)]));
      setMobileTab('pages');
      setSuccess(ar ? `تمت إضافة ${added.length} صفحة` : `Added ${added.length} page${added.length > 1 ? 's' : ''}`);
    } catch {
      setError(ar ? 'تعذّر قراءة الملف. تأكد أنه غير تالف أو محمي' : 'Could not read the file. Check that it is not damaged or protected');
    } finally {
      setLoading(false);
    }
  };

  // Drag and paste import
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files: File[] = [];
      Array.from(e.clipboardData?.items || []).forEach(it => {
        if (it.type.startsWith('image/')) { const f = it.getAsFile(); if (f) files.push(f); }
      });
      if (files.length) void importFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const clearAll = () => {
    setPages([]);
    setSelectedIds(new Set());
    setError(null);
    setRangeInput('');
    setRangeError(null);
  };

  const removePage = (id: number) => {
    setPages(prev => prev.filter(p => p.id !== id));
    setSelectedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
  };

  const togglePage = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(pages.map(p => p.id)));
  };

  const applyRange = () => {
    const result = parsePageRange(rangeInput, pages.length);
    if ('error' in result) {
      setRangeError(result.error === 'empty'
        ? (ar ? 'اكتب نطاقًا أولًا' : 'Type a range first')
        : (ar ? `أدخل أرقامًا بين 1 و ${pages.length}` : `Enter numbers between 1 and ${pages.length}`));
      return;
    }
    setRangeError(null);
    const ids = result.pages.map(n => pages[n - 1]?.id).filter((id): id is number => id !== undefined);
    setSelectedIds(new Set(ids));
  };

  const applyCrop = (result: CropResult) => {
    if (!cropTarget) return;
    setPages(prev => prev.map(p => p.id === cropTarget.id ? {
      ...p,
      dataUrl: result.dataUrl,
      width: result.width,
      height: result.height,
      originalDataUrl: p.originalDataUrl ?? p.dataUrl,
      originalWidth: p.originalWidth ?? p.width,
      originalHeight: p.originalHeight ?? p.height,
    } : p));
    setCropTarget(null);
  };

  const resetCrop = () => {
    if (!cropTarget?.originalDataUrl) return;
    setPages(prev => prev.map(p => p.id === cropTarget.id ? {
      ...p,
      dataUrl: cropTarget.originalDataUrl!,
      width: cropTarget.originalWidth ?? p.width,
      height: cropTarget.originalHeight ?? p.height,
      originalDataUrl: undefined,
      originalWidth: undefined,
      originalHeight: undefined,
    } : p));
    setCropTarget(null);
  };

  const downloadOne = async (page: PageImage) => {
    try {
      const { blob, ext } = await exportPage(page, options);
      const url = URL.createObjectURL(blob);
      downloadUrl(url, `${page.name}.${ext}`);
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      setError(ar ? 'فشل تصدير الصورة' : 'Failed to export the image');
    }
  };

  const exportSelected = async () => {
    if (selectedPages.length === 0 || converting) return;
    if (selectedPages.length === 1) {
      setConverting(true);
      await downloadOne(selectedPages[0]);
      setConverting(false);
      return;
    }
    setConverting(true);
    setError(null);
    setProgress({ done: 0, total: selectedPages.length });
    try {
      const zip = new JSZip();
      const used = new Set<string>();
      for (let i = 0; i < selectedPages.length; i++) {
        const page = selectedPages[i];
        const { blob, ext } = await exportPage(page, options);
        zip.file(uniqueName(`${page.name}.${ext}`, used), blob);
        setProgress({ done: i + 1, total: selectedPages.length });
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      downloadUrl(url, 'pdf-images.zip');
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setSuccess(ar ? `تم تصدير ${selectedPages.length} صورة` : `Exported ${selectedPages.length} images`);
    } catch {
      setError(ar ? 'فشل التصدير. جرّب دقة أقل أو عددًا أقل من الصفحات' : 'Export failed. Try a lower DPI or fewer pages');
    } finally {
      setConverting(false);
      setProgress(null);
    }
  };

  const sendSelectedToTool = async (target: FileHandoffTarget) => {
    if (selectedPages.length === 0) return;
    setSendingToTool(true);
    setError(null);
    try {
      const files: File[] = [];
      const used = new Set<string>();
      for (const page of selectedPages) {
        const { blob, ext } = await exportPage(page, options);
        const name = uniqueName(`${page.name}.${ext}`, used);
        files.push(new File([blob], name, { type: blob.type || `image/${ext}` }));
      }
      onSendFilesToTool(target, files);
    } catch {
      setError(ar ? 'فشل تجهيز الصور للأداة التالية' : 'Failed to prepare images for the next tool');
    } finally {
      setSendingToTool(false);
    }
  };

  // Ctrl/Cmd + Enter exports the selection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void exportSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className="relative flex flex-col flex-1 overflow-hidden"
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={e => { if (e.currentTarget === e.target) setDragOver(false); }}
      onDrop={e => {
        e.preventDefault();
        setDragOver(false);
        const files = Array.from(e.dataTransfer.files || []);
        if (files.length) void importFiles(files);
      }}
    >
      <header className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] bg-[#0F1115]/60 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-amber-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <FileType2 size={17} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold text-white sm:text-base">{ar ? 'PDF إلى صور' : 'PDF to Images'}</h1>
          <p className="text-[11px] text-gray-500 truncate">
            {ar ? 'حوّل كل صفحة إلى PNG أو JPG أو WebP بالدقة التي تحتاجها' : 'Turn every page into PNG, JPG or WebP at the resolution you need'}
          </p>
        </div>
        {pages.length > 0 && (
          <span className="hidden sm:inline-flex text-[11px] font-mono text-gray-300 bg-white/5 border border-white/10 rounded-full px-3 py-1">
            {pages.length} {ar ? 'صفحة' : 'pages'} · {selectedPages.length} {ar ? 'محددة' : 'selected'}
          </span>
        )}
      </header>

      <div className="flex border-b border-[#2D3139] bg-[#14171C] sm:hidden shrink-0">
        {[
          { id: 'upload', label: ar ? '1 · رفع' : '1 · Upload' },
          { id: 'pages', label: ar ? `2 · الصفحات (${pages.length})` : `2 · Pages (${pages.length})` },
          { id: 'export', label: ar ? '3 · التصدير' : '3 · Export' },
        ].map(tab => (
          <button key={tab.id} type="button" onClick={() => setMobileTab(tab.id as typeof mobileTab)}
            className={cn('flex-1 py-3 text-xs font-semibold transition-colors',
              mobileTab === tab.id ? 'text-emerald-400 bg-[#1A1D23] border-b-2 border-emerald-500' : 'text-gray-500')}>
            {tab.label}
          </button>
        ))}
      </div>

      {dragOver && (
        <div className="absolute inset-0 z-50 bg-emerald-600/10 backdrop-blur-sm border-2 border-dashed border-emerald-500 m-3 rounded-2xl flex items-center justify-center pointer-events-none">
          <p className="text-emerald-300 font-bold text-base flex items-center gap-2"><ImagePlus size={18} />{ar ? 'أفلت الملفات هنا' : 'Drop files here'}</p>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <aside className={cn(
          'w-full sm:w-[340px] bg-[#14171C] border-e border-[#2D3139] flex-col shrink-0 overflow-y-auto',
          mobileTab === 'upload' || mobileTab === 'export' ? 'flex' : 'hidden sm:flex',
        )}>
          <div className={cn(mobileTab === 'upload' ? 'block' : 'hidden sm:block')}>
            <UploadPanel
              lang={lang}
              hasPages={pages.length > 0}
              loading={loading}
              error={error}
              dragOver={dragOver}
              onFiles={handleFiles}
              onClearAll={clearAll}
              fileInputRef={fileInputRef}
            />
            {success && (
              <p role="status" className="mx-4 mb-4 text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2.5">{success}</p>
            )}
          </div>
          <div className={cn('flex-1', mobileTab === 'export' ? 'block' : 'hidden sm:block')}>
            <SettingsPanel
              lang={lang}
              options={options}
              onChange={changeOptions}
              presetId={presetId}
              onPreset={applyPreset}
              rangeInput={rangeInput}
              onRangeInputChange={v => { setRangeInput(v); setRangeError(null); }}
              onApplyRange={applyRange}
              rangeError={rangeError}
              totalCount={pages.length}
              selectedCount={selectedPages.length}
              allSelected={allSelected}
              onToggleAll={toggleAll}
              sampleSize={sampleSize}
              converting={converting}
              progress={progress}
              sendingToTool={sendingToTool}
              onExport={exportSelected}
              onSendToTool={sendSelectedToTool}
            />
          </div>
        </aside>

        <section className={cn('flex-1 overflow-y-auto bg-[#0A0C0F]', mobileTab === 'pages' ? 'flex flex-col' : 'hidden sm:flex sm:flex-col')}>
          {pages.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="w-full max-w-md text-center">
                <HowItWorks lang={lang} />
                <h2 className="text-base font-bold text-white mb-1">{ar ? 'لم تُضف ملفًا بعد' : 'No file yet'}</h2>
                <p className="text-xs text-gray-500 mb-6">{ar ? 'اختر ملف PDF أو صورًا للبدء' : 'Choose a PDF or images to start'}</p>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 h-10 rounded-lg bg-gradient-to-r from-emerald-600 to-amber-600 text-white text-xs font-bold hover:from-emerald-500 hover:to-amber-500 shadow-lg shadow-emerald-500/20">
                  <Layers size={14} />{ar ? 'اختر الملفات' : 'Choose files'}
                </button>
                <p className="text-[10px] text-gray-600 mt-4">{ar ? 'يمكنك أيضًا السحب أو اللصق' : 'You can also drag or paste files'}</p>
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-4 text-[11px] text-gray-400 flex-wrap">
                <span className="font-semibold text-gray-200">{pages.length} {ar ? 'صفحة' : 'pages'}</span>
                <span className="text-gray-700">·</span>
                <span className="text-emerald-400/80 font-mono">{options.format.toUpperCase()} · {options.dpi} DPI</span>
                <span className="text-gray-700">·</span>
                <span className="text-gray-500">{ar ? 'انقر لتحديد الصفحات' : 'Click pages to select'}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-3">
                {pages.map((page, index) => (
                  <PageCard
                    key={page.id}
                    page={page}
                    position={index + 1}
                    selected={selectedIds.has(page.id)}
                    lang={lang}
                    onToggle={() => togglePage(page.id)}
                    onRemove={() => removePage(page.id)}
                    onDownload={() => void downloadOne(page)}
                    onCrop={() => setCropTarget(page)}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {cropTarget && (
        <ImageCropModal
          src={cropTarget.dataUrl}
          name={cropTarget.name}
          lang={lang}
          accent="orange"
          canRestore={!!cropTarget.originalDataUrl}
          onApply={applyCrop}
          onRestore={resetCrop}
          onClose={() => setCropTarget(null)}
        />
      )}
    </div>
  );
}
