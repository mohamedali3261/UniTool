import { Download, Eraser, Layers, Paintbrush, Redo2, RotateCcw, Undo2 } from 'lucide-react';
import { cn } from '../../../lib/utils';

export type BgChoice = 'transparent' | 'white' | 'black';
export type BrushTool = 'off' | 'erase' | 'restore';

interface ToolbarProps {
  ar: boolean;
  enabled: boolean;
  brush: BrushTool;
  onBrush: (b: BrushTool) => void;
  canUndo: boolean;
  onUndo: () => void;
  canRedo: boolean;
  onRedo: () => void;
  showMask: boolean;
  onToggleMask: () => void;
  onReset: () => void;
  bg: BgChoice;
  onBg: (b: BgChoice) => void;
  onDownload: () => void;
}

const btn = 'h-9 min-w-9 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40';
const off = 'border-[#2D3139] text-gray-300 hover:border-emerald-500/50';
const on = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300';

export function Toolbar({ ar, enabled, brush, onBrush, canUndo, onUndo, canRedo, onRedo, showMask, onToggleMask, onReset, bg, onBg, onDownload }: ToolbarProps) {
  const swatches: { id: BgChoice; label: string; style: React.CSSProperties }[] = [
    { id: 'transparent', label: ar ? 'شفافة' : 'Transparent', style: { backgroundImage: 'linear-gradient(45deg,#3a3f48 25%,transparent 25%),linear-gradient(-45deg,#3a3f48 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#3a3f48 75%),linear-gradient(-45deg,transparent 75%,#3a3f48 75%)', backgroundSize: '8px 8px', backgroundPosition: '0 0,0 4px,4px -4px,-4px 0', backgroundColor: '#23272e' } },
    { id: 'white', label: ar ? 'أبيض' : 'White', style: { background: '#ffffff' } },
    { id: 'black', label: ar ? 'أسود' : 'Black', style: { background: '#000000' } },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-2" role="toolbar" aria-label={ar ? 'أدوات الصورة' : 'Image tools'}>
      <button type="button" disabled={!enabled} aria-pressed={brush === 'erase'} title={ar ? 'مسح' : 'Erase'}
        onClick={() => onBrush(brush === 'erase' ? 'off' : 'erase')}
        className={cn(btn, brush === 'erase' ? on : off)}>
        <Eraser size={14} />{ar ? 'مسح' : 'Erase'}
      </button>
      <button type="button" disabled={!enabled} aria-pressed={brush === 'restore'} title={ar ? 'استعادة' : 'Restore'}
        onClick={() => onBrush(brush === 'restore' ? 'off' : 'restore')}
        className={cn(btn, brush === 'restore' ? on : off)}>
        <Paintbrush size={14} />{ar ? 'استعادة' : 'Restore'}
      </button>
      <button type="button" disabled={!enabled || !canUndo} onClick={onUndo} title={ar ? 'تراجع (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
        aria-label={ar ? 'تراجع' : 'Undo'} className={cn(btn, off)}>
        <Undo2 size={14} />
      </button>
      <button type="button" disabled={!enabled || !canRedo} onClick={onRedo} title={ar ? 'إعادة (Ctrl+Shift+Z)' : 'Redo (Ctrl+Shift+Z)'}
        aria-label={ar ? 'إعادة' : 'Redo'} className={cn(btn, off)}>
        <Redo2 size={14} />
      </button>
      <button type="button" disabled={!enabled} onClick={onReset} title={ar ? 'إعادة للأصل' : 'Reset'}
        aria-label={ar ? 'إعادة للأصل' : 'Reset'} className={cn(btn, off)}>
        <RotateCcw size={14} />
      </button>

      <button type="button" disabled={!enabled} aria-pressed={showMask} onClick={onToggleMask}
        title={ar ? 'عرض القناع للتحقق من الحواف' : 'Show mask to check edges'}
        className={cn(btn, showMask ? on : off)}>
        <Layers size={14} />{ar ? 'القناع' : 'Mask'}
      </button>

      <span className="mx-1 h-6 w-px bg-[#2D3139]" aria-hidden="true" />

      <div className="flex items-center gap-1.5" role="radiogroup" aria-label={ar ? 'الخلفية' : 'Background'}>
        {swatches.map(s => (
          <button key={s.id} type="button" role="radio" aria-checked={bg === s.id} disabled={!enabled}
            title={s.label} aria-label={s.label} onClick={() => onBg(s.id)}
            className={cn('w-7 h-7 rounded-full border-2 transition-transform disabled:opacity-40',
              bg === s.id ? 'border-emerald-400 scale-110' : 'border-[#2D3139]')}
            style={s.style} />
        ))}
      </div>

      <span className="mx-1 h-6 w-px bg-[#2D3139]" aria-hidden="true" />

      <button type="button" disabled={!enabled} onClick={onDownload} title={ar ? 'تحميل PNG' : 'Download PNG'}
        aria-label={ar ? 'تحميل PNG' : 'Download PNG'}
        className={cn(btn, 'border-transparent bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:brightness-110 px-3')}>
        <Download size={15} />
      </button>
    </div>
  );
}
