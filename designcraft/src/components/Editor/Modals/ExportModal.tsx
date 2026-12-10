import { downloadFile } from '../../../utils/download';
import { deviceRasterBudget, rasterWithinBudget } from '../../../utils/rasterBudget';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  Download,
  Copy,
  Check,
  Sparkles,
  Image as ImageIcon,
  FileCheck,
  Plus,
  Smartphone,
  Tablet,
  Store,
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';
import {
  googlePlayAssetIssueMessage,
  inspectGooglePlayAssets,
  type GooglePlayAssetFrame,
  type GooglePlayRasterFormat,
} from '../../../utils/googlePlayAssets';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (format: 'png' | 'jpeg' | 'webp', quality: number, multiplier: number, guides?:boolean) => string;
  onExportBlob?: (format: 'png' | 'jpeg' | 'webp', quality: number, multiplier: number, guides?: boolean) => Promise<Blob>;
  onExportSvg?: (guides?:boolean) => string;
  onExportPdf?: (title: string,guides?:boolean) => void | Promise<void>;
  isPackaging?:boolean;
  onExportProject?:()=>Promise<string>;
  framesCount?: number;
  activeFrameTitle?: string;
  onExportAllZip?: (format: 'png' | 'jpeg' | 'webp' | 'svg', quality: number, multiplier: number, title: string) => Promise<void>;
  onExportAllPdf?: (title: string) => Promise<void>;
  onExportCompositeBlob?: (format: 'png' | 'jpeg' | 'webp', quality: number, multiplier: number) => Promise<Blob>;
  googlePlayFrames?: GooglePlayAssetFrame[];
  onExportGooglePlayZip?: (format: GooglePlayRasterFormat, title: string, reusePhoneForTablets: boolean) => Promise<void>;
  onAddGooglePlayStarterSet?: () => void;
  selectedCount?: number;
  onExportSelectionZip?: (format: 'png' | 'svg', multiplier: number, title: string) => Promise<void>;
  defaultTitle: string;
  canvasWidth: number;
  canvasHeight: number;
  onShowToast: (title: string, message?: string, type?: 'success' | 'info' | 'error') => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  onExport,
  onExportSvg, onExportBlob,
  onExportPdf,
  isPackaging,onExportProject,
  framesCount = 1,
  activeFrameTitle,
  onExportAllZip,
  onExportAllPdf,
  onExportCompositeBlob,
  googlePlayFrames = [],
  onExportGooglePlayZip,
  onAddGooglePlayStarterSet,
  selectedCount = 0,
  onExportSelectionZip,
  defaultTitle,
  canvasWidth,
  canvasHeight,
  onShowToast
}) => {
  const { t,lang } = useDcLang();
  const isAr = lang === 'ar';
  const hasMultipleFrames = !isPackaging && framesCount > 1;
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement;
    dialogRef.current?.focus();
    return () => { if (previous?.isConnected) previous.focus(); };
  }, [isOpen]);
  const [guides,setGuides]=useState(true);
  const [scope, setScope] = useState<'active' | 'all' | 'selection'>('active');
  const [allMode, setAllMode] = useState<'zip' | 'board'>('zip');
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp' | 'svg' | 'pdf' | 'project'>('png');
  const [quality, setQuality] = useState(0.95);
  const [multiplier, setMultiplier] = useState(1);
  const [fileName, setFileName] = useState(defaultTitle || 'design');
  const [isCopied, setIsCopied] = useState(false);
  const [exporting,setExporting]=useState(false);
  const [googlePlayFormat, setGooglePlayFormat] = useState<GooglePlayRasterFormat>('png');
  const [reusePhoneForTablets, setReusePhoneForTablets] = useState(true);
  const googlePlayInspection = useMemo(
    () => inspectGooglePlayAssets(googlePlayFrames, reusePhoneForTablets),
    [googlePlayFrames, reusePhoneForTablets],
  );

  useEffect(() => {
    if (isOpen) {
      setFileName(defaultTitle || 'design');
      setScope('active');
      setGooglePlayFormat('png');
      setReusePhoneForTablets(true);
    }
  }, [isOpen, defaultTitle, hasMultipleFrames]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) onClose();
      if (e.key === 'Tab') {
        const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"]');
        if (!controls?.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose,exporting]);

  if (!isOpen) return null;

  const raster = ['png', 'jpeg', 'webp'].includes(format);
  const exportingSelection = scope === 'selection';
  const exportingAll = hasMultipleFrames && scope === 'all' && format !== 'project';
  const tooLarge = raster && !exportingAll && !exportingSelection && !rasterWithinBudget(canvasWidth, canvasHeight, multiplier, deviceRasterBudget());
  const finalWidth = canvasWidth * multiplier;
  const finalHeight = canvasHeight * multiplier;

  const handleDownload = async () => {
    if(exporting || tooLarge)return;setExporting(true);
    try {
      const safeName = fileName.trim() || 'design';
      if (exportingSelection) {
        if (!selectedCount) throw Error('SELECT_OBJECTS_FIRST');
        if (!onExportSelectionZip || (format !== 'png' && format !== 'svg')) throw Error('SELECTION_EXPORT_UNAVAILABLE');
        await onExportSelectionZip(format, multiplier, safeName);
      } else if(format==='project'){
        if (!onExportProject) throw Error('PROJECT');
        downloadFile(new Blob([await onExportProject()], { type: 'application/json' }), `${safeName}.unitool.json`);
      } else if (exportingAll) {
        if (format === 'pdf') {
          if (!onExportAllPdf) throw Error('ALL_PDF_UNAVAILABLE');
          await onExportAllPdf(safeName);
        } else if (format !== 'svg' && allMode === 'board') {
          if (!onExportCompositeBlob) throw Error('BOARD_EXPORT_UNAVAILABLE');
          const boardBlob = await onExportCompositeBlob(format as 'png' | 'jpeg' | 'webp', quality, multiplier);
          downloadFile(boardBlob, `${safeName}-board.${format === 'jpeg' ? 'jpg' : format}`);
        } else {
          if (!onExportAllZip) throw Error('ZIP_EXPORT_UNAVAILABLE');
          await onExportAllZip(format as 'png' | 'jpeg' | 'webp' | 'svg', quality, multiplier, safeName);
        }
      } else if (format === 'svg') {
        const svgContent = onExportSvg ? onExportSvg(guides) : '';
        if (!svgContent) {
          onShowToast(t.exSvgError, t.exSvgErrorHint, 'error');
          return;
        }
        downloadFile(new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' }), `${safeName}.svg`);
      } else if (format === 'pdf') {
        if (onExportPdf) {
          await onExportPdf(safeName,guides);
        }
      } else {
        const blob = onExportBlob ? await onExportBlob(format, quality, multiplier, guides) : await (async () => {
          const data = onExport(format, quality, multiplier, guides);
          if (!data) throw Error('RASTER_EXPORT_FAILED');
          return (await fetch(data)).blob();
        })();
        downloadFile(blob, `${safeName}.${format === 'jpeg' ? 'jpg' : format}`);
      }

      // Trigger Confetti!
      try {
        if (deviceRasterBudget() > 12_000_000) confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {}

      const outExt = exportingSelection
        ? 'zip'
        : format === 'project'
          ? 'unitool.json'
          : exportingAll && (format === 'svg' || (format !== 'pdf' && allMode === 'zip'))
            ? 'zip'
            : format === 'jpeg' ? 'jpg' : format;
      const outputName = exportingSelection ? `${safeName}-elements.${outExt}` : `${safeName}.${outExt}`;
      onShowToast(t.exSuccess, `${t.exSuccessFile} ${outputName}`, 'success');
      onClose();
    } catch (err) {
      console.error(err);
      if (exportingSelection) {
        const code = err instanceof Error ? err.message : '';
        const detail = code === 'SELECTION_COUNT_LIMIT'
          ? (isAr ? 'يمكن تصدير 100 عنصر كحد أقصى في المرة الواحدة.' : 'Export up to 100 selected objects at a time.')
          : code === 'SELECTION_RASTER_LIMIT' || code === 'SELECTION_TOTAL_SIZE_LIMIT'
            ? (isAr ? 'حجم PNG كبير جدًا. قلّل الدقة أو صدّر عددًا أقل من العناصر.' : 'PNG output is too large. Lower the resolution or export fewer objects.')
            : code === 'SELECTION_VECTOR_LIMIT'
              ? (isAr ? 'أبعاد SVG لهذا العنصر كبيرة جدًا.' : 'This object is too large for SVG export.')
              : code === 'SELECTION_ENCODING_FAILED'
                ? (isAr ? 'تعذر إنشاء الصورة. تحقق من مصدر الصور أو جرّب SVG.' : 'Image encoding failed. Check image sources or try SVG.')
                : (isAr ? 'تعذر تصدير العناصر. تحقق من أن الصور متاحة ثم حاول مجددًا.' : 'Could not export the selection. Check that images are available and try again.');
        onShowToast(isAr ? 'فشل تصدير العناصر المحددة' : 'Selected export failed', detail, 'error');
      } else {
        onShowToast(t.exError, t.exErrorHint, 'error');
      }
    } finally {setExporting(false);}
  };

  const handleGooglePlayExport = async () => {
    if (exporting || !googlePlayInspection.ready || !onExportGooglePlayZip) return;
    setExporting(true);
    const safeName = fileName.trim() || 'design';
    try {
      await onExportGooglePlayZip(googlePlayFormat, safeName, reusePhoneForTablets);
      onShowToast(
        t.exSuccess,
        `${t.exSuccessFile} ${safeName}-google-play-assets.zip`,
        'success',
      );
      onClose();
    } catch (err) {
      console.error(err);
      const code = err instanceof Error ? err.message : '';
      const detail = code.includes('GOOGLE_PLAY_FILE_TOO_LARGE:app-icon')
        ? (isAr ? 'الأيقونة تتجاوز 1 ميجابايت؛ جرّب JPEG أو خفّف تفاصيل الصورة.' : 'The app icon exceeds 1 MB. Try JPEG or simplify the artwork.')
        : code.includes('GOOGLE_PLAY_FILE_TOO_LARGE:feature-graphic')
          ? (isAr ? 'الصورة الترويجية تتجاوز 15 ميجابايت؛ جرّب JPEG أو خفّف تفاصيلها.' : 'The feature graphic exceeds 15 MB. Try JPEG or simplify the artwork.')
          : code === 'RASTER_SIZE_LIMIT'
            ? (isAr ? 'إحدى اللوحات كبيرة جدًا للتصدير على هذا الجهاز.' : 'A frame is too large to render on this device.')
            : code === 'RASTER_ENCODING_FAILED'
              ? (isAr ? 'تعذر إنشاء الصورة. تحقق من الصور المستخدمة ثم حاول مجددًا.' : 'Image encoding failed. Check the placed images and try again.')
              : (isAr ? 'تعذر إنشاء الحزمة. تحقق من المقاسات والصور ثم حاول مجددًا.' : 'Could not create the package. Check the dimensions and images, then try again.');
      onShowToast(isAr ? 'فشل تصدير أصول Google Play' : 'Google Play export failed', detail, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyToClipboard = async () => {
    try {
      const dataUrl = onExport('png', 1, 1,guides);
      if (!dataUrl) throw Error('RASTER_EXPORT_FAILED');
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': blob
        })
      ]);
      setIsCopied(true);
      onShowToast(t.exCopied, t.exCopiedHint, 'success');
      setTimeout(() => setIsCopied(false), 2500);
    } catch (err) {
      onShowToast(t.exCopyFailed, t.exCopyFailedHint, 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        id="export-modal" ref={dialogRef} tabIndex={-1}
        role="dialog" aria-modal="true" aria-label={t.exTitle}
        className="relative w-full max-w-sm max-h-[90dvh] bg-[#171717] border border-[#383838] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 shrink-0 border-b border-[#2e2e2e] bg-[#202020]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#24795e] flex items-center justify-center text-white shadow-lg shadow-black/20">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">{t.exTitle}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            title={t.close}
            className="p-2 text-slate-400 hover:text-white hover:bg-[#2c2c2c] rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-3 overflow-y-auto min-h-0">
          {/* File Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">{t.exFileName}</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full bg-[#202020] border border-[#383838] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#438c6f]"
            />
          </div>

          {!isPackaging && onExportGooglePlayZip && (
            <section className="rounded-xl border border-[#356b57] bg-[#15251f] p-3 space-y-2.5" data-testid="google-play-export">
              <div className="flex items-start gap-2">
                <div className="w-8 h-8 shrink-0 rounded-lg bg-[#24795e]/30 text-[#9be0bb] flex items-center justify-center">
                  <Store className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs font-bold text-white">{isAr ? 'حزمة أصول Google Play' : 'Google Play asset bundle'}</h3>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-300">
                    {isAr ? 'تحقق من كل اللوحات ثم صدّر الأيقونة والبانر ولقطات الأجهزة في ZIP واحد.' : 'Validate your frames, then export the icon, feature graphic and device screenshots as one ZIP.'}
                  </p>
                </div>
                {googlePlayInspection.ready
                  ? <Check className="w-4 h-4 mt-1 shrink-0 text-emerald-300" aria-label={isAr ? 'جاهز' : 'Ready'} />
                  : <FileCheck className="w-4 h-4 mt-1 shrink-0 text-amber-300" aria-label={isAr ? 'يتطلب مراجعة' : 'Needs review'} />}
              </div>

              <div className="space-y-1.5">
                {googlePlayInspection.groups.map((group) => {
                  const Icon = group.type === 'phone-screenshot'
                    ? Smartphone
                    : group.type === 'tablet-7-screenshot' || group.type === 'tablet-10-screenshot'
                      ? Tablet
                      : ImageIcon;
                  const countLabel = group.screenshot
                    ? `${group.exportFrames.length} / ${group.minCount}–${group.maxCount}`
                    : `${group.validFrameCount} / ${group.minCount}`;
                  const spec = group.width && group.height
                    ? `${group.width} × ${group.height} px · PNG/JPEG · ≤${group.maxBytes === 1_048_576 ? '1 MB' : '15 MB'}`
                    : `${group.minCount}–${group.maxCount} · 9:16 / 16:9 · ≥320 px`;
                  const issueCodes = [...new Set(group.issues.map((issue) => issue.code))];
                  return (
                    <div
                      key={group.type}
                      className={`rounded-lg border px-2 py-1.5 ${group.issues.length ? 'border-amber-500/30 bg-black/10' : 'border-emerald-500/20 bg-black/10'}`}
                      data-testid={`google-play-group-${group.type}`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${group.issues.length ? 'text-amber-300' : 'text-emerald-300'}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[10px] font-semibold text-slate-100">{isAr ? group.titleAr : group.titleEn}</span>
                            <span className={`shrink-0 text-[9px] font-mono ${group.issues.length ? 'text-amber-200' : 'text-emerald-200'}`}>{countLabel}</span>
                          </div>
                          <div className="text-[9px] text-slate-400">{spec}</div>
                          {group.reusedCount > 0 && (
                            <div className="text-[9px] text-sky-200">
                              {isAr ? `يتضمن ${group.reusedCount} من لقطات الهاتف المعاد استخدامها` : `Includes ${group.reusedCount} reused phone screenshot${group.reusedCount === 1 ? '' : 's'}`}
                            </div>
                          )}
                          {issueCodes.map((code) => (
                            <div key={code} className="text-[9px] leading-relaxed text-amber-200">
                              {code === 'too-many'
                                ? (isAr ? `الحد الأقصى ${group.maxCount} صورة.` : `Maximum ${group.maxCount} image${group.maxCount === 1 ? '' : 's'}.`)
                                : googlePlayAssetIssueMessage(code, isAr)}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <label className="flex items-start gap-2 text-[10px] leading-relaxed text-slate-300">
                <input
                  type="checkbox"
                  checked={reusePhoneForTablets}
                  onChange={(event) => setReusePhoneForTablets(event.target.checked)}
                  className="mt-0.5 accent-[#4caf7d]"
                  data-testid="google-play-reuse-phone"
                />
                <span>{isAr ? 'أعد استخدام لقطات الهاتف الصالحة لإكمال مجموعتي التابلت عند نقص الصور المخصصة.' : 'Reuse valid phone screenshots to fill either tablet set when dedicated tablet frames are missing.'}</span>
              </label>

              <p className="text-[9px] leading-relaxed text-slate-400">
                {isAr ? 'تبقى اللوحات قابلة للتحرير. أضف صورة أو اسحبها إلى التصميم، ثم استخدم أدوات القص والخصائص قبل التصدير.' : 'Frames stay editable. Add or drop an image onto a design, then use the crop and properties tools before exporting.'}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                  <span>{isAr ? 'صيغة الصور' : 'Image format'}</span>
                  <select
                    value={googlePlayFormat}
                    onChange={(event) => setGooglePlayFormat(event.target.value as GooglePlayRasterFormat)}
                    className="rounded-md border border-[#3c554a] bg-[#202020] px-2 py-1 text-[10px] text-white focus:outline-none focus:border-[#6aa98a]"
                    data-testid="google-play-format"
                  >
                    <option value="png">PNG</option>
                    <option value="jpeg">JPEG</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={handleGooglePlayExport}
                  disabled={exporting || !googlePlayInspection.ready}
                  className="ms-auto inline-flex items-center gap-1.5 rounded-lg bg-[#24795e] px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-[#1d634b] disabled:cursor-not-allowed disabled:opacity-40"
                  data-testid="google-play-export-zip"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isAr ? 'تصدير ZIP' : 'Export ZIP'}
                </button>
              </div>
              {onAddGooglePlayStarterSet && (
                <button
                  type="button"
                  onClick={() => { onClose(); onAddGooglePlayStarterSet(); }}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#9be0bb] hover:text-white disabled:opacity-40"
                  data-testid="google-play-add-starters"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAr ? 'إضافة مجموعة قوالب قابلة للتحرير' : 'Add editable starter templates'}
                </button>
              )}
            </section>
          )}

          {(hasMultipleFrames || selectedCount > 0) && (
            <div className="space-y-1.5" data-testid="export-frame-scope">
              <label className="text-xs font-semibold text-slate-300">
                {isAr ? 'نطاق التصدير' : 'Export Scope'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="export-scope-active"
                  onClick={() => setScope('active')}
                  className={`p-2 rounded-xl border text-start transition ${
                    scope === 'active'
                      ? 'bg-[#202020] border-[#438c6f] text-white ring-1 ring-[#438c6f]/50'
                      : 'bg-[#202020]/60 border-[#2e2e2e] text-slate-300 hover:border-[#3e3e3e]'
                  }`}
                >
                  <div className="text-xs font-bold">{isAr ? 'التصميم المحدد' : 'Active Frame'}</div>
                  <div className="text-[10px] text-slate-400 truncate">{activeFrameTitle || (isAr ? 'اللوحة النشطة' : 'Current artboard')}</div>
                </button>
                {hasMultipleFrames && <button
                  type="button"
                  data-testid="export-scope-all"
                  onClick={() => setScope('all')}
                  className={`p-2 rounded-xl border text-start transition ${
                    scope === 'all'
                      ? 'bg-[#202020] border-[#438c6f] text-white ring-1 ring-[#438c6f]/50'
                      : 'bg-[#202020]/60 border-[#2e2e2e] text-slate-300 hover:border-[#3e3e3e]'
                  }`}
                >
                  <div className="text-xs font-bold">
                    {isAr ? `كل التصاميم (${framesCount})` : `All Frames (${framesCount})`}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {format === 'pdf'
                      ? (isAr ? 'PDF متعدد الصفحات' : 'Multi-page PDF')
                      : format === 'project'
                        ? (isAr ? 'كامل مساحة العمل' : 'Full workspace')
                        : (isAr ? 'أرشيف ZIP أو لوحة مجمعة' : 'ZIP archive or board')}
                  </div>
                </button>}
                {selectedCount > 0 && <button
                  type="button"
                  data-testid="export-scope-selection"
                  onClick={() => { setScope('selection'); if (format !== 'png' && format !== 'svg') setFormat('png'); }}
                  className={`p-2 rounded-xl border text-start transition ${
                    scope === 'selection'
                      ? 'bg-[#202020] border-[#438c6f] text-white ring-1 ring-[#438c6f]/50'
                      : 'bg-[#202020]/60 border-[#2e2e2e] text-slate-300 hover:border-[#3e3e3e]'
                  }`}
                >
                  <div className="text-xs font-bold">{isAr ? `العناصر المحددة (${selectedCount})` : `Selected objects (${selectedCount})`}</div>
                  <div className="text-[10px] text-slate-400">{isAr ? 'كل عنصر في ملف مستقل داخل ZIP' : 'One file per object in a ZIP'}</div>
                </button>}
              </div>

              {exportingAll && raster && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setAllMode('zip')}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
                      allMode === 'zip'
                        ? 'bg-[#24795e]/25 border-[#438c6f] text-[#85ccac]'
                        : 'bg-[#202020]/60 border-[#2e2e2e] text-slate-400 hover:text-white'
                    }`}
                  >
                    {isAr ? 'ملفات منفصلة (ZIP)' : 'Separate Files (ZIP)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllMode('board')}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
                      allMode === 'board'
                        ? 'bg-[#24795e]/25 border-[#438c6f] text-[#85ccac]'
                        : 'bg-[#202020]/60 border-[#2e2e2e] text-slate-400 hover:text-white'
                    }`}
                  >
                    {isAr ? 'لوحة مجمعة واحدة' : 'Composite Board'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Format Tabs */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">{t.exFormat}</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'png', label: 'PNG Image', desc: t.exFormatPngHint },
                { id: 'jpeg', label: 'JPG Image', desc: t.exFormatJpgHint },
                { id: 'webp', label: 'WebP', desc: t.exFormatWebpHint },
                { id: 'svg', label: 'SVG Vector', desc: t.exFormatSvgHint },
                { id: 'pdf', label: 'PDF Document', desc: t.exFormatPdfHint },
                ...(onExportProject?[{id:'project',label:lang==='ar'?'مشروع قابل للتعديل':'Editable project',desc:'UniTool JSON'}]:[])
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  disabled={exportingSelection && f.id !== 'png' && f.id !== 'svg'}
                  onClick={() => setFormat(f.id as any)}
                  className={`p-2 rounded-xl border text-right transition flex flex-col justify-between gap-1 disabled:cursor-not-allowed disabled:opacity-35 ${
                    format === f.id
                      ? 'bg-[#202020] border-[#438c6f] text-white shadow-md ring-1 ring-[#438c6f]/50'
                      : 'bg-[#202020]/60 border-[#2e2e2e] text-slate-300 hover:border-[#3e3e3e]'
                  }`}
                >
                  <span className="text-xs font-bold font-mono">{f.label}</span>
                  <span className="text-[10px] text-slate-400">{f.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {isPackaging&&format!=='project'&&!exportingSelection&&<label className="flex items-center gap-2 text-xs text-slate-200"><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/>{lang==='ar'?'تضمين خطوط القص والطي':'Include cut and crease lines'}</label>}
          {format==='project'&&<p className="text-xs text-slate-300">{lang==='ar'?'يحفظ العناصر والنصوص والمقاسات لإعادة الاستيراد والتعديل. ليس ملف طباعة.':'Keeps editable objects, text and dimensions for re-import. Not a print file.'}</p>}
          {/* Resolution Multiplier */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-semibold">{t.exResolution}</span>
              <span className="font-mono text-[#85ccac]">{exportingSelection ? (isAr ? `${selectedCount} عناصر · ملفات مستقلة` : `${selectedCount} objects · separate files`) : `${finalWidth} × ${finalHeight} PX`}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { m: .25, label: '0.25×', desc: lang === 'ar' ? 'حجم خفيف' : 'Small file' },
                { m: .5, label: '0.5×', desc: lang === 'ar' ? 'نصف الحجم' : 'Half size' },
                { m: 1, label: t.exRes1x, desc: t.exRes1xHint },
                { m: 2, label: t.exRes2x, desc: t.exRes2xHint },
                { m: 3, label: t.exRes3x, desc: t.exRes3xHint }
              ].map((item) => (
                <button
                  key={item.m}
                  type="button"
                  disabled={exportingSelection && format === 'svg'}
                  onClick={() => setMultiplier(item.m)}
                  className={`p-2 rounded-xl border text-center transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    multiplier === item.m
                      ? 'bg-[#24795e] border-[#438c6f] text-white font-bold shadow-md'
                      : 'bg-[#202020] border-[#2e2e2e] text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-mono">{item.label}</div>
                  <div className="text-[9px] opacity-80 mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {exportingSelection && format === 'svg' && <p className="text-[10px] text-slate-400">{isAr ? 'SVG صيغة متجهية؛ إعداد معامل الدقة غير مطلوب.' : 'SVG is vector-based; the resolution multiplier does not apply.'}</p>}
          {tooLarge && <p role="alert" className="text-xs text-amber-300">{lang === 'ar' ? 'حجم الصورة كبير جدًا. قلّل الدقة أو استخدم SVG/PDF. الحد على الموبايل 12 مليون بكسل، وعلى الكمبيوتر 40 مليونًا.' : 'Image too large. Reduce resolution or use SVG/PDF. Limit: 12 MP on mobile, 40 MP on desktop.'}</p>}
          {/* Quality Slider for JPG/WebP */}
          {(format === 'jpeg' || format === 'webp') && (
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
                <span>{t.exQuality}</span>
                <span className="font-mono text-[#85ccac]">{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.05"
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="w-full accent-[#24795e] cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#2e2e2e] bg-[#202020]">
          <button
            type="button"
            disabled={exportingSelection}
            onClick={handleCopyToClipboard}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#383838] text-slate-300 hover:text-white hover:bg-[#2c2c2c] text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-[#85ccac]" />}
            <span>{isCopied ? t.exCopyDone : t.exCopyBtn}</span>
          </button>

          <button
            type="button"
            disabled={exporting || tooLarge || (exportingSelection && (!selectedCount || (format !== 'png' && format !== 'svg')))}
            onClick={handleDownload}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#24795e] hover:bg-[#1d634b] text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-black/25 transition transform active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>{t.exDownload}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
