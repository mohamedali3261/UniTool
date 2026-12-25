import { Scissors, RotateCw, Copy, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { formatBytes } from '../utils/pdf';
import type { ImageItem } from '../types';

interface Props {
  img: ImageItem;
  index: number;
  total: number;
  lang: 'ar' | 'en';
  bgColor: string;
  grayscale: boolean;
  isDragging: boolean;
  onCrop: () => void;
  onRotate: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onRename: (name: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}

const actionBtn = 'w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/70 hover:bg-emerald-600 focus-visible:bg-emerald-600 focus-visible:outline-none flex items-center justify-center transition-colors';

export function ImageCard({
  img, index, total, lang, bgColor, grayscale, isDragging,
  onCrop, onRotate, onDuplicate, onRemove, onRename, onMoveUp, onMoveDown,
  onDragStart, onDragOver, onDragEnd,
}: Props) {
  const ar = lang === 'ar';
  const quarterTurn = img.rotation % 180 !== 0;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      className={cn(
        'relative rounded-xl overflow-hidden border bg-[#1A1D23] cursor-grab active:cursor-grabbing transition-all group focus-within:border-emerald-500/60',
        isDragging ? 'border-emerald-500 opacity-50 scale-95' : 'border-[#2D3139] hover:border-emerald-500/40',
      )}
    >
      <div className="relative aspect-[4/3] flex items-center justify-center overflow-hidden" style={{ background: bgColor }}>
        <img
          src={img.dataUrl}
          alt={img.name}
          draggable={false}
          className="max-w-full max-h-full object-contain pointer-events-none transition-transform duration-300"
          style={{
            transform: `rotate(${img.rotation}deg)`,
            filter: grayscale ? 'grayscale(1)' : undefined,
            maxWidth: quarterTurn ? '70%' : '100%',
            maxHeight: quarterTurn ? '70%' : '100%',
          }}
        />
        <span className="absolute top-1.5 start-1.5 min-w-6 h-6 px-1.5 rounded-md bg-black/75 text-[11px] font-mono font-bold text-white flex items-center justify-center">
          {index + 1}
        </span>
        {img.rotation !== 0 && (
          <span className="absolute top-1.5 end-1.5 px-1.5 py-0.5 rounded-md bg-emerald-600/90 text-[10px] font-mono text-white">
            {img.rotation}°
          </span>
        )}

        <div className="absolute bottom-2 inset-x-1 sm:inset-x-2 flex justify-center gap-1 sm:gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <button type="button" onClick={onCrop} title={ar ? 'قص' : 'Crop'} aria-label={ar ? 'قص' : 'Crop'} className={actionBtn}>
            <Scissors size={13} className="text-white" />
          </button>
          <button type="button" onClick={onRotate} title={ar ? 'تدوير' : 'Rotate'} aria-label={ar ? 'تدوير' : 'Rotate'} className={actionBtn}>
            <RotateCw size={13} className="text-white" />
          </button>
          <button type="button" onClick={onDuplicate} title={ar ? 'نسخ' : 'Duplicate'} aria-label={ar ? 'نسخ' : 'Duplicate'} className={cn(actionBtn, 'hidden sm:flex')}>
            <Copy size={13} className="text-white" />
          </button>
          <button type="button" onClick={onMoveUp} disabled={index === 0} title={ar ? 'تحريك لأعلى/لليسار' : 'Move earlier'} aria-label={ar ? 'تحريك للأمام' : 'Move earlier'} className={cn(actionBtn, 'disabled:opacity-30 disabled:hover:bg-black/70')}>
            <ArrowUp size={13} className="text-white" />
          </button>
          <button type="button" onClick={onMoveDown} disabled={index >= total - 1} title={ar ? 'تحريك لأسفل/لليمين' : 'Move later'} aria-label={ar ? 'تحريك للخلف' : 'Move later'} className={cn(actionBtn, 'disabled:opacity-30 disabled:hover:bg-black/70')}>
            <ArrowDown size={13} className="text-white" />
          </button>
          <button type="button" onClick={onRemove} title={ar ? 'حذف' : 'Delete'} aria-label={ar ? 'حذف' : 'Delete'} className={cn(actionBtn, 'hover:bg-red-600 focus-visible:bg-red-600')}>
            <Trash2 size={13} className="text-white" />
          </button>
        </div>
      </div>

      <div className="px-2.5 py-2">
        <input
          value={img.name}
          onChange={e => onRename(e.target.value)}
          aria-label={ar ? 'اسم الصورة' : 'Image name'}
          className="w-full bg-transparent text-[11px] text-white truncate leading-tight outline-none focus:bg-black/40 rounded px-1 -mx-1 border border-transparent focus:border-emerald-500/40"
        />
        <div className="flex items-center gap-1.5 mt-1 min-w-0">
          <p className="text-[10px] font-mono text-gray-500 truncate"><span dir="ltr">{img.width}×{img.height}</span> · {formatBytes(img.sizeBytes)}</p>
          {img.originalDataUrl && (
            <span className="px-1.5 py-px rounded bg-emerald-600/80 text-[9px] font-medium text-white shrink-0">
              {ar ? 'مقصوصة' : 'Cropped'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
