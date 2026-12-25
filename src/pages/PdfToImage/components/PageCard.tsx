import { Download, Trash2, Scissors, Check } from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { PageImage } from '../types';

interface Props {
  page: PageImage;
  position: number;
  selected: boolean;
  lang: 'ar' | 'en';
  onToggle: () => void;
  onRemove: () => void;
  onDownload: () => void;
  onCrop: () => void;
}

const actionBtn = 'w-7 h-7 rounded-full bg-black/70 hover:bg-emerald-600 focus-visible:bg-emerald-600 focus-visible:outline-none flex items-center justify-center transition-colors';

export function PageCard({ page, position, selected, lang, onToggle, onRemove, onDownload, onCrop }: Props) {
  const ar = lang === 'ar';
  return (
    <div
      role="checkbox"
      aria-checked={selected}
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle(); } }}
      className={cn(
        'relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all group bg-[#1A1D23] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
        selected ? 'border-emerald-500 shadow-lg shadow-emerald-500/20' : 'border-[#2D3139] hover:border-gray-500',
      )}
    >
      <div className="bg-white flex items-center justify-center" style={{ minHeight: 120 }}>
        <img src={page.dataUrl} alt={page.name} draggable={false} className="w-full h-auto block" />
      </div>

      <span className="absolute top-1.5 start-1.5 min-w-6 h-6 px-1.5 rounded-md bg-black/75 text-[11px] font-mono font-bold text-white flex items-center justify-center">
        {position}
      </span>
      <span className={cn(
        'absolute top-1.5 end-1.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors',
        selected ? 'bg-emerald-500' : 'bg-black/50 group-hover:bg-black/70',
      )}>
        {selected ? <Check size={13} className="text-white" /> : <span className="w-2.5 h-2.5 rounded-sm border border-white/70" />}
      </span>

      <div className="absolute bottom-[38px] inset-x-1.5 flex justify-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
        <button type="button" onClick={e => { e.stopPropagation(); onCrop(); }} title={ar ? 'قص الصورة' : 'Crop image'} aria-label={ar ? 'قص الصورة' : 'Crop image'} className={actionBtn}>
          <Scissors size={12} className="text-white" />
        </button>
        <button type="button" onClick={e => { e.stopPropagation(); onDownload(); }} title={ar ? 'تحميل' : 'Download'} aria-label={ar ? 'تحميل' : 'Download'} className={actionBtn}>
          <Download size={12} className="text-white" />
        </button>
        <button type="button" onClick={e => { e.stopPropagation(); onRemove(); }} title={ar ? 'حذف' : 'Remove'} aria-label={ar ? 'حذف' : 'Remove'} className={cn(actionBtn, 'hover:bg-red-600 focus-visible:bg-red-600')}>
          <Trash2 size={12} className="text-white" />
        </button>
      </div>

      <div className="px-2.5 py-2 min-w-0">
        <p className="text-[11px] text-white truncate">{page.name}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <p className="text-[10px] font-mono text-gray-500 truncate">{ar ? 'معاينة' : 'Preview'} <span dir="ltr">{page.width}×{page.height}</span></p>
          {page.originalDataUrl && (
            <span className="px-1.5 py-px rounded bg-emerald-600/80 text-[9px] font-medium text-white shrink-0">{ar ? 'مقصوصة' : 'Cropped'}</span>
          )}
        </div>
      </div>
    </div>
  );
}
