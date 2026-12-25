import { useState, useRef, useCallback, useEffect } from 'react';
import { FileText, ImagePlus, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { FileHandoff } from '../../types/app';
import { ImageCropModal } from '../../components/image-crop/ImageCropModal';
import type { CropResult } from '../../components/image-crop/ImageCropModal';
import type { ImageItem, PdfSettings, SettingsSnapshot } from './types';
import { buildPdf, safeFileName, formatBytes } from './utils/pdf';
import { PDF_PRESETS, type PresetId } from './utils/presets';
import { UploadPanel } from './components/UploadPanel';
import { ImageCard } from './components/ImageCard';
import { SettingsPanel } from './components/SettingsPanel';
import { downloadBlob } from '../../utils/download';

interface Props {
  t: any;
  lang: 'ar' | 'en';
  fileHandoff: FileHandoff | null;
  onFileHandoffConsumed: (id: number) => void;
}

const SETTINGS_KEY = 'unitool-img2pdf-settings';
const MAX_IMAGES = 300;

const DEFAULT_SETTINGS: PdfSettings = {
  pageSize: 'fit',
  orientation: 'auto',
  fitMode: 'contain',
  margin: 20,
  imagesPerPage: 1,
  quality: 0.92,
  imageFormat: 'auto',
  grayscale: false,
  bgColor: '#ffffff',
  showPageNumbers: false,
  fileName: 'images',
  pdfTitle: '',
  pdfAuthor: '',
};

export function ImageToPdf({ lang, fileHandoff, onFileHandoffConsumed }: Props) {
  const ar = lang === 'ar';
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [settings, setSettings] = useState<PdfSettings>(DEFAULT_SETTINGS);
  const [presetId, setPresetId] = useState<PresetId | null>(null);
  const [lastOutputBytes, setLastOutputBytes] = useState<number | null>(null);
  const [mobileTab, setMobileTab] = useState<'upload' | 'images' | 'export'>('upload');
  const [cropTarget, setCropTarget] = useState<ImageItem | null>(null);

  const idRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastHandoffId = useRef<number | null>(null);

  // Manual edits detach the active preset so the highlight stays honest.
  const updateSettings = useCallback((patch: Partial<PdfSettings>) => {
    setSettings(prev => ({ ...prev, ...patch }));
    setPresetId(null);
  }, []);

  const applyPreset = (id: PresetId) => {
    const preset = PDF_PRESETS.find(p => p.id === id);
    if (!preset) return;
    setSettings(prev => ({ ...prev, ...preset.patch }));
    setPresetId(id);
  };

  // Restore saved settings once.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const s: SettingsSnapshot = JSON.parse(raw);
      const patch: Partial<PdfSettings> = {};
      if (s.pageSize) patch.pageSize = s.pageSize;
      if (s.orientation) patch.orientation = s.orientation;
      if (s.fitMode) patch.fitMode = s.fitMode;
      if (typeof s.margin === 'number') patch.margin = s.margin;
      if (s.imagesPerPage) patch.imagesPerPage = s.imagesPerPage;
      if (typeof s.quality === 'number') patch.quality = s.quality;
      if (s.imageFormat) patch.imageFormat = s.imageFormat;
      if (typeof s.grayscale === 'boolean') patch.grayscale = s.grayscale;
      if (s.bgColor) patch.bgColor = s.bgColor;
      if (typeof s.showPageNumbers === 'boolean') patch.showPageNumbers = s.showPageNumbers;
      if (s.fileName) patch.fileName = s.fileName;
      setSettings(prev => ({ ...prev, ...patch }));
    } catch { /* ignore corrupt settings */ }
  }, []);

  useEffect(() => {
    try {
      const snapshot: SettingsSnapshot = {
        pageSize: settings.pageSize,
        orientation: settings.orientation,
        fitMode: settings.fitMode,
        margin: settings.margin,
        imagesPerPage: settings.imagesPerPage,
        quality: settings.quality,
        imageFormat: settings.imageFormat,
        grayscale: settings.grayscale,
        bgColor: settings.bgColor,
        showPageNumbers: settings.showPageNumbers,
        fileName: settings.fileName,
      };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(snapshot));
    } catch { /* ignore */ }
  }, [settings]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(null), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  const loadImage = (file: File): Promise<Omit<ImageItem, 'id'>> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          resolve({
            name: file.name.replace(/\.[^.]+$/, '') || `image_${Date.now()}`,
            dataUrl: reader.result as string,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            rotation: 0,
            sizeBytes: file.size,
          });
        };
        img.onerror = () => reject(new Error('bad image'));
        img.src = reader.result as string;
      };
      reader.onerror = () => reject(new Error('read failed'));
      reader.readAsDataURL(file);
    });
  };

  const importFiles = useCallback(async (files: File[]) => {
    const valid = files.filter(f => f.type.startsWith('image/'));
    const withExt = files.filter(f => !f.type.startsWith('image/') && /\.(png|jpe?g|webp|bmp|gif|avif)$/i.test(f.name));
    const all = [...valid, ...withExt];
    if (all.length === 0) {
      setError(ar ? 'لم يتم العثور على صور صالحة (PNG، JPG، WEBP، BMP، GIF)' : 'No valid images found (PNG, JPG, WEBP, BMP, GIF)');
      return;
    }
    if (images.length + all.length > MAX_IMAGES) {
      setError(ar ? `الحد الأقصى ${MAX_IMAGES} صورة` : `Max ${MAX_IMAGES} images`);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const newImages: ImageItem[] = [];
      for (const f of all.slice(0, MAX_IMAGES - images.length)) {
        try {
          const item = await loadImage(f);
          newImages.push({ ...item, id: idRef.current++ });
        } catch { /* skip corrupt file */ }
      }
      if (newImages.length === 0) {
        setError(ar ? 'تعذّر قراءة الصور' : 'Could not read the images');
      } else {
        setImages(prev => [...prev, ...newImages]);
        setMobileTab('images');
      }
    } finally {
      setLoading(false);
    }
  }, [ar, images.length]);

  const handleFiles = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) void importFiles(Array.from(e.target.files));
    e.target.value = '';
  }, [importFiles]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files: File[] = [];
      e.clipboardData?.items && Array.from(e.clipboardData.items).forEach(it => {
        if (it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) files.push(f);
        }
      });
      if (files.length > 0) void importFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [importFiles]);

  useEffect(() => {
    if (!fileHandoff || lastHandoffId.current === fileHandoff.id) return;
    lastHandoffId.current = fileHandoff.id;
    void importFiles(fileHandoff.files).then(() => onFileHandoffConsumed(fileHandoff.id));
  }, [fileHandoff, importFiles, onFileHandoffConsumed]);

  const removeImage = (id: number) => setImages(prev => prev.filter(img => img.id !== id));

  const duplicateImage = (id: number) => {
    setImages(prev => {
      const idx = prev.findIndex(i => i.id === id);
      if (idx < 0) return prev;
      const copy = { ...prev[idx], id: idRef.current++, name: prev[idx].name + ' (copy)' };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const rotateImage = (id: number) => {
    setImages(prev => prev.map(i => i.id === id ? { ...i, rotation: (i.rotation + 90) % 360 } : i));
  };

  const rotateAll = () => setImages(prev => prev.map(i => ({ ...i, rotation: (i.rotation + 90) % 360 })));

  const renameImage = (id: number, name: string) => {
    setImages(prev => prev.map(i => i.id === id ? { ...i, name } : i));
  };

  const clearAll = () => { setImages([]); setError(null); setLastOutputBytes(null); };
  const reverseOrder = () => setImages(prev => [...prev].reverse());
  const sortByName = () => setImages(prev => [...prev].sort((a, b) => a.name.localeCompare(b.name, ar ? 'ar' : 'en', { numeric: true })));

  const moveImage = (index: number, direction: 'up' | 'down') => {
    setImages(prev => {
      const next = [...prev];
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const onDragStart = (index: number) => setDragIndex(index);
  const onDragOverCard = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    setImages(prev => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(index, 0, moved);
      return next;
    });
    setDragIndex(index);
  };

  const applyCrop = (result: CropResult) => {
    if (!cropTarget) return;
    setImages(prev => prev.map(item => item.id === cropTarget.id ? {
      ...item,
      dataUrl: result.dataUrl,
      width: result.width,
      height: result.height,
      sizeBytes: result.sizeBytes,
      originalDataUrl: item.originalDataUrl ?? item.dataUrl,
      originalWidth: item.originalWidth ?? item.width,
      originalHeight: item.originalHeight ?? item.height,
    } : item));
    setCropTarget(null);
  };

  const resetCrop = () => {
    if (!cropTarget?.originalDataUrl) return;
    setImages(prev => prev.map(item => item.id === cropTarget.id ? {
      ...item,
      dataUrl: cropTarget.originalDataUrl!,
      width: cropTarget.originalWidth ?? item.width,
      height: cropTarget.originalHeight ?? item.height,
      originalDataUrl: undefined,
      originalWidth: undefined,
      originalHeight: undefined,
    } : item));
    setCropTarget(null);
  };

  const generatePdf = async (mode: 'download' | 'preview') => {
    if (images.length === 0 || generating) return;
    setGenerating(true);
    setProgress(5);
    setError(null);
    try {
      const bytes = await buildPdf(images, settings, setProgress);
      setProgress(100);
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      setLastOutputBytes(blob.size);
      if (mode === 'preview') {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        downloadBlob(blob, safeFileName(settings.fileName));
      }
      setSuccess(ar
        ? `تم إنشاء PDF بنجاح (${images.length} صورة، ${formatBytes(blob.size)})`
        : `PDF created (${images.length} images, ${formatBytes(blob.size)})`);
    } catch (err) {
      console.error(err);
      setError(ar
        ? 'فشل إنشاء الملف. جرّب تقليل جودة الصور أو عدد الصور'
        : 'Could not create the PDF. Try lowering the quality or using fewer images');
    } finally {
      setGenerating(false);
      setProgress(0);
    }
  };

  // Ctrl/Cmd + Enter exports the PDF.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void generatePdf('download');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const totalBytes = images.reduce((sum, i) => sum + (i.sizeBytes || 0), 0);
  const pageCount = Math.ceil(images.length / settings.imagesPerPage);

  return (
    <div
      className="relative flex flex-col flex-1 overflow-hidden"
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={e => { if (e.currentTarget === e.target) setDragOver(false); }}
      onDrop={e => { e.preventDefault(); setDragOver(false); const f = Array.from(e.dataTransfer.files || []); if (f.length) void importFiles(f); }}
    >
      <header className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06] bg-[#0F1115]/60 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <FileText size={17} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold text-white sm:text-base">{ar ? 'صور إلى PDF' : 'Images to PDF'}</h1>
          <p className="text-[11px] text-gray-500 truncate">
            {ar ? 'ارفع الصور، رتّبها، اختر قالبًا، ثم صدّر ملف PDF واحدًا' : 'Upload images, arrange them, pick a preset, then export a single PDF'}
          </p>
        </div>
        {images.length > 0 && (
          <span className="hidden sm:inline-flex text-[11px] font-mono text-gray-300 bg-white/5 border border-white/10 rounded-full px-3 py-1">
            {images.length} {ar ? 'صورة' : 'images'} · {pageCount} {ar ? 'صفحة' : 'pages'} · {formatBytes(totalBytes)}
          </span>
        )}
      </header>

      <div className="flex border-b border-[#2D3139] bg-[#14171C] sm:hidden shrink-0">
        {[
          { id: 'upload', label: ar ? '1 · رفع' : '1 · Upload' },
          { id: 'images', label: ar ? `2 · الصور (${images.length})` : `2 · Images (${images.length})` },
          { id: 'export', label: ar ? '3 · الإعدادات' : '3 · Settings' },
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
          <p className="text-emerald-300 font-bold text-base flex items-center gap-2"><ImagePlus size={18} />{ar ? 'أفلت الصور هنا' : 'Drop images here'}</p>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <aside className={cn('w-full sm:w-[340px] bg-[#14171C] border-e border-[#2D3139] flex-col shrink-0 overflow-y-auto',
          mobileTab === 'upload' || mobileTab === 'export' ? 'flex' : 'hidden sm:flex')}>
          <div className={cn(mobileTab === 'upload' ? 'block' : 'hidden sm:block')}>
            <UploadPanel
              lang={lang}
              imageCount={images.length}
              loading={loading}
              error={error}
              success={success}
              dragOver={dragOver}
              onFiles={handleFiles}
              onReverse={reverseOrder}
              onSortByName={sortByName}
              onRotateAll={rotateAll}
              onClearAll={clearAll}
              fileInputRef={fileInputRef}
            />
          </div>
          <div className={cn('flex-1', mobileTab === 'export' ? 'block' : 'hidden sm:block')}>
            <SettingsPanel
              lang={lang}
              settings={settings}
              onChange={updateSettings}
              presetId={presetId}
              onPreset={applyPreset}
              imageCount={images.length}
              totalBytes={totalBytes}
              lastOutputBytes={lastOutputBytes}
              generating={generating}
              progress={progress}
              onDownload={() => generatePdf('download')}
              onPreview={() => generatePdf('preview')}
            />
          </div>
        </aside>

        <section className={cn('flex-1 overflow-y-auto bg-[#0A0C0F]', mobileTab === 'images' ? 'flex flex-col' : 'hidden sm:flex sm:flex-col')}>
          {images.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="w-full max-w-md text-center">
                <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mb-5">
                  <FileText size={28} className="text-emerald-400" />
                </div>
                <h2 className="text-base font-bold text-white mb-1">{ar ? 'لم تُضف أي صور بعد' : 'No images yet'}</h2>
                <p className="text-xs text-gray-500 mb-6">{ar ? 'ابدأ بإحدى الطرق التالية' : 'Start with one of these'}</p>
                <ol className="space-y-2 text-start mb-6">
                  {[
                    { t: ar ? 'اختر الصور أو اسحبها إلى الصفحة' : 'Choose images or drag them onto the page' },
                    { t: ar ? 'رتّبها بالسحب، ودوّرها، أو قصّها' : 'Reorder by dragging, then rotate or crop' },
                    { t: ar ? 'اختر قالبًا ثم اضغط تحميل PDF' : 'Pick a preset and press Download PDF' },
                  ].map((s, i) => (
                    <li key={i} className="flex items-center gap-3 bg-[#0F1115] border border-[#2D3139] rounded-lg px-3 py-2.5">
                      <span className="w-6 h-6 shrink-0 rounded-full bg-emerald-600/20 text-emerald-400 text-xs font-bold flex items-center justify-center">{i + 1}</span>
                      <span className="text-xs text-gray-300">{s.t}</span>
                    </li>
                  ))}
                </ol>
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 h-10 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-500/20">
                  <ImagePlus size={14} />{ar ? 'اختر صور' : 'Choose images'}
                </button>
                <p className="text-[10px] text-gray-600 mt-4">{ar ? 'يمكنك اللصق بـ Ctrl+V أيضًا' : 'You can also paste with Ctrl+V'}</p>
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-4 text-[11px] text-gray-400 flex-wrap">
                <span className="font-semibold text-gray-200">{images.length} {ar ? 'صورة' : 'images'}</span>
                <span className="text-gray-700">·</span>
                <span className="text-emerald-400/80 font-mono">
                  {settings.pageSize === 'fit' && settings.imagesPerPage === 1 ? (ar ? 'تلقائي' : 'Auto') : settings.pageSize.toUpperCase()}
                  {' · '}{settings.imagesPerPage}/{ar ? 'صفحة' : 'page'}
                </span>
                <span className="text-gray-700">·</span>
                <span className="text-gray-500">{ar ? 'اسحب لإعادة الترتيب' : 'Drag to reorder'}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-3">
                {images.map((img, index) => (
                  <ImageCard
                    key={img.id}
                    img={img}
                    index={index}
                    total={images.length}
                    lang={lang}
                    bgColor={settings.bgColor}
                    grayscale={settings.grayscale}
                    isDragging={dragIndex === index}
                    onCrop={() => setCropTarget(img)}
                    onRotate={() => rotateImage(img.id)}
                    onDuplicate={() => duplicateImage(img.id)}
                    onRemove={() => removeImage(img.id)}
                    onRename={name => renameImage(img.id, name)}
                    onMoveUp={() => moveImage(index, 'up')}
                    onMoveDown={() => moveImage(index, 'down')}
                    onDragStart={() => onDragStart(index)}
                    onDragOver={e => onDragOverCard(e, index)}
                    onDragEnd={() => setDragIndex(null)}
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
          accent="red"
          canRestore={!!cropTarget.originalDataUrl}
          onApply={applyCrop}
          onRestore={resetCrop}
          onClose={() => setCropTarget(null)}
        />
      )}
    </div>
  );
}
