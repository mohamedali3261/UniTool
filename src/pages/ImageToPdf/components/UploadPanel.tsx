import { useRef } from 'react';
import { ImagePlus, Loader2, ArrowLeftRight, Trash2, RotateCw, ArrowDownAZ, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../../lib/utils';

interface Props {
  lang: 'ar' | 'en';
  imageCount: number;
  loading: boolean;
  error: string | null;
  success: string | null;
  dragOver: boolean;
  onFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onReverse: () => void;
  onSortByName: () => void;
  onRotateAll: () => void;
  onClearAll: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

const toolBtn = 'flex flex-col items-center justify-center gap-1 py-2 rounded-lg border border-[#2D3139] bg-[#0F1115] text-[11px] font-medium text-gray-300 hover:text-white hover:border-gray-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

export function UploadPanel({
  lang, imageCount, loading, error, success, dragOver,
  onFiles, onReverse, onSortByName, onRotateAll, onClearAll, fileInputRef,
}: Props) {
  const localRef = useRef<HTMLInputElement>(null);
  const inputRef = fileInputRef || localRef;
  const ar = lang === 'ar';

  return (
    <div className="p-4 border-b border-[#2D3139] space-y-3">
      <label
        className={cn(
          'flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed cursor-pointer transition-colors text-center',
          dragOver ? 'border-emerald-400 bg-emerald-500/10' : imageCount > 0 ? 'border-emerald-500/30 bg-[#0F1115] hover:border-emerald-500/60' : 'border-emerald-500/40 bg-[#0F1115] hover:border-emerald-400',
        )}
      >
        <span className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center">
          <ImagePlus size={20} className="text-emerald-400" />
        </span>
        <span className="text-sm font-semibold text-gray-100">
          {imageCount > 0 ? (ar ? 'أضف صورًا أخرى' : 'Add more images') : (ar ? 'اختر الصور أو اسحبها هنا' : 'Choose images or drop them here')}
        </span>
        <span className="text-[11px] text-gray-500">
          {ar ? <>يمكنك أيضًا اللصق بـ <bdi dir="ltr">Ctrl+V</bdi></> : 'You can also paste with Ctrl+V'}
        </span>
        <span className="text-[10px] font-mono text-gray-600">PNG · JPG · WEBP · BMP · GIF · AVIF</span>
        <input ref={inputRef} type="file" accept="image/*,.heic,.heif" multiple className="hidden" onChange={onFiles} />
      </label>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
          <AlertCircle size={14} className="shrink-0 mt-px" />{error}
        </p>
      )}
      {success && (
        <p role="status" className="flex items-start gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2.5">
          <CheckCircle2 size={14} className="shrink-0 mt-px" />{success}
        </p>
      )}
      {loading && (
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Loader2 size={13} className="animate-spin" />
          {ar ? 'جاري تحميل الصور...' : 'Loading images...'}
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        <button type="button" onClick={onReverse} disabled={imageCount < 2} className={toolBtn} title={ar ? 'عكس الترتيب' : 'Reverse order'}>
          <ArrowLeftRight size={14} />{ar ? 'عكس' : 'Reverse'}
        </button>
        <button type="button" onClick={onSortByName} disabled={imageCount < 2} className={toolBtn} title={ar ? 'ترتيب أبجدي' : 'Sort by name'}>
          <ArrowDownAZ size={14} />{ar ? 'أبجدي' : 'Sort'}
        </button>
        <button type="button" onClick={onRotateAll} disabled={imageCount === 0} className={toolBtn} title={ar ? 'تدوير الكل 90°' : 'Rotate all 90°'}>
          <RotateCw size={14} />{ar ? 'تدوير الكل' : 'Rotate all'}
        </button>
        <button type="button" onClick={onClearAll} disabled={imageCount === 0} className={cn(toolBtn, 'text-red-300 hover:text-red-200 border-red-900/40 hover:border-red-500/50 bg-red-950/20')} title={ar ? 'مسح الكل' : 'Clear all'}>
          <Trash2 size={14} />{ar ? 'مسح' : 'Clear'}
        </button>
      </div>
    </div>
  );
}
