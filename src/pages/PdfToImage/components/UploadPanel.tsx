import { ImagePlus, Loader2, Trash2, AlertCircle } from 'lucide-react';
import { cn } from '../../../lib/utils';

interface Props {
  lang: 'ar' | 'en';
  hasPages: boolean;
  loading: boolean;
  error: string | null;
  dragOver: boolean;
  onFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearAll: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const ACCEPTED_TYPES = '.pdf,image/*';

export function UploadPanel({ lang, hasPages, loading, error, dragOver, onFiles, onClearAll, fileInputRef }: Props) {
  const ar = lang === 'ar';
  return (
    <div className="p-4 border-b border-[#2D3139] space-y-3">
      <label className={cn(
        'flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed cursor-pointer transition-colors text-center bg-[#0F1115]',
        dragOver ? 'border-emerald-400 bg-emerald-500/10' : hasPages ? 'border-emerald-500/30 hover:border-emerald-500/60' : 'border-emerald-500/40 hover:border-emerald-400',
      )}>
        <span className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center">
          <ImagePlus size={20} className="text-emerald-400" />
        </span>
        <span className="text-sm font-semibold text-gray-100">
          {hasPages ? (ar ? 'أضف ملفات أخرى' : 'Add more files') : (ar ? 'اختر ملف PDF أو صورًا' : 'Choose a PDF or images')}
        </span>
        <span className="text-[11px] text-gray-500">{ar ? 'أو اسحبها هنا' : 'or drop them here'}</span>
        <span className="text-[10px] font-mono text-gray-600">PDF · PNG · JPG · WEBP · GIF · BMP</span>
        <input ref={fileInputRef} type="file" accept={ACCEPTED_TYPES} multiple className="hidden" onChange={onFiles} />
      </label>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
          <AlertCircle size={14} className="shrink-0 mt-px" />{error}
        </p>
      )}
      {loading && (
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Loader2 size={13} className="animate-spin" />
          {ar ? 'جاري قراءة الملف...' : 'Reading file...'}
        </div>
      )}
      {hasPages && (
        <button type="button" onClick={onClearAll}
          className="w-full h-9 flex items-center justify-center gap-1.5 text-[11px] text-red-300 hover:text-red-200 border border-red-900/40 hover:border-red-500/50 rounded-lg bg-red-950/20 transition-colors">
          <Trash2 size={12} />{ar ? 'مسح الكل' : 'Clear all'}
        </button>
      )}
    </div>
  );
}
