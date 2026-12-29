import { Undo2, RotateCcw, Download, ShieldCheck, Sparkles } from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { ModelChoice } from '../utils/remove';

export type BgChoice = 'transparent' | 'white' | 'black' | 'custom';
export type BrushMode = 'off' | 'erase' | 'restore';
export type Phase = 'idle' | 'decoding' | 'download' | 'compute' | 'ready' | 'error';

interface ControlsProps {
  ar: boolean;
  hasImage: boolean;
  phase: Phase;
  model: ModelChoice;
  onModel: (m: ModelChoice) => void;
  feather: number;
  onFeather: (v: number) => void;
  clean: number;
  onClean: (v: number) => void;
  brush: BrushMode;
  onBrush: (b: BrushMode) => void;
  brushPct: number;
  onBrushPct: (v: number) => void;
  canUndo: boolean;
  onUndo: () => void;
  onReset: () => void;
  bg: BgChoice;
  onBg: (b: BgChoice) => void;
  bgColor: string;
  onBgColor: (c: string) => void;
  compare: number;
  onCompare: (v: number) => void;
  onDownload: (format: 'png' | 'jpg') => void;
  canDownload: boolean;
  canJpg: boolean;
  scaled: boolean;
  originalSize: string | null;
  processedSize: string | null;
}

const label = 'text-[10px] text-gray-300';
const hint = 'text-[9px] text-gray-500';
const sectionTitle = 'text-[9px] font-mono uppercase tracking-wider text-gray-500';

function Segmented<T extends string>({ value, options, onChange, disabled }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          disabled={disabled}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'py-2 px-1 whitespace-nowrap rounded-lg border text-[10px] font-semibold transition-colors disabled:opacity-40',
            value === o.value
              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
              : 'bg-[#0F1115] border-[#2D3139] text-gray-400 hover:text-gray-200 hover:border-gray-500',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Slider({ label: text, value, min, max, step = 1, onChange, unit, disabled }: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void; unit?: string; disabled?: boolean;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between">
        <span className={label}>{text}</span>
        <span className="text-[10px] font-mono text-emerald-300" dir="ltr">{value}{unit}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-emerald-500 disabled:opacity-40"
        dir="ltr"
      />
    </label>
  );
}

export function Controls(props: ControlsProps) {
  const {
    ar, hasImage, phase, model, onModel, feather, onFeather, clean, onClean, brush, onBrush,
    brushPct, onBrushPct, canUndo, onUndo, onReset, bg, onBg, bgColor, onBgColor, compare, onCompare,
    onDownload, canDownload, canJpg, scaled, originalSize, processedSize,
  } = props;
  const busy = phase === 'decoding' || phase === 'download' || phase === 'compute';
  const ready = phase === 'ready';

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h3 className={sectionTitle}>{ar ? 'جودة النموذج' : 'Model'}</h3>
        <Segmented<ModelChoice>
          value={model}
          disabled={busy}
          onChange={onModel}
          options={[
            { value: 'precise', label: ar ? 'دقيق (موصى به)' : 'Precise (recommended)' },
            { value: 'fast', label: ar ? 'سريع' : 'Fast' },
          ]}
        />
        <p className={hint}>
          {ar
            ? 'الدقيق يحافظ على الحواف والشعر والتفاصيل بشكل أفضل، ويحمّل نموذجًا أكبر لمرة واحدة.'
            : 'Precise keeps hair and fine edges better and loads a larger model once.'}
        </p>
      </section>

      <section className="space-y-3">
        <h3 className={sectionTitle}>{ar ? 'تنعيم الحواف' : 'Edge refinement'}</h3>
        <Slider label={ar ? 'نعومة الحافة' : 'Edge softness'} value={feather} min={0} max={6} unit="px"
          onChange={onFeather} disabled={!ready} />
        <Slider label={ar ? 'إزالة الهالة' : 'Halo cleanup'} value={clean} min={0} max={100} unit="%"
          onChange={onClean} disabled={!ready} />
        <p className={hint}>
          {ar ? 'الهالة هي الأثر الباهت حول الشخصية. ارفعها تدريجيًا حتى يختفي دون أن تفقد الشعر.' : 'Halo is the faint fringe around a subject. Raise it slowly until it disappears without losing hair.'}
        </p>
      </section>

      <section className="space-y-2">
        <h3 className={sectionTitle}>{ar ? 'تعديل يدوي' : 'Manual touch-up'}</h3>
        <Segmented<BrushMode>
          value={brush}
          disabled={!ready}
          onChange={onBrush}
          options={[
            { value: 'off', label: ar ? 'إيقاف' : 'Off' },
            { value: 'erase', label: ar ? 'مسح' : 'Erase' },
            { value: 'restore', label: ar ? 'استعادة' : 'Restore' },
          ]}
        />
        <Slider label={ar ? 'حجم الفرشاة' : 'Brush size'} value={brushPct} min={1} max={15} unit="%"
          onChange={onBrushPct} disabled={!ready || brush === 'off'} />
        <div className="flex gap-2">
          <button type="button" onClick={onUndo} disabled={!canUndo || !ready}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#2D3139] text-[10px] text-gray-300 hover:border-emerald-500/50 disabled:opacity-40">
            <Undo2 size={12} />{ar ? 'تراجع' : 'Undo'}
          </button>
          <button type="button" onClick={onReset} disabled={!ready}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#2D3139] text-[10px] text-gray-300 hover:border-red-500/40 hover:text-red-300 disabled:opacity-40">
            <RotateCcw size={12} />{ar ? 'إعادة للأصل' : 'Reset'}
          </button>
        </div>
        <p className={hint}>{ar ? 'Ctrl+Z للتراجع عن آخر ضربة فرشاة.' : 'Ctrl+Z undoes the last stroke.'}</p>
      </section>

      <section className="space-y-2">
        <h3 className={sectionTitle}>{ar ? 'الخلفية الجديدة' : 'New background'}</h3>
        <Segmented<BgChoice>
          value={bg}
          disabled={!ready}
          onChange={onBg}
          options={[
            { value: 'transparent', label: ar ? 'شفافة' : 'Transparent' },
            { value: 'white', label: ar ? 'أبيض' : 'White' },
            { value: 'black', label: ar ? 'أسود' : 'Black' },
            { value: 'custom', label: ar ? 'لون' : 'Color' },
          ]}
        />
        {bg === 'custom' && (
          <label className="flex items-center justify-between text-[10px] text-gray-300">
            {ar ? 'اختر اللون' : 'Pick a colour'}
            <input type="color" value={bgColor} onChange={e => onBgColor(e.target.value)} className="h-7 w-12 rounded bg-transparent" />
          </label>
        )}
      </section>

      <section className="space-y-2">
        <h3 className={sectionTitle}>{ar ? 'مقارنة' : 'Compare'}</h3>
        <Slider label={ar ? 'قبل / بعد' : 'Before / after'} value={compare} min={0} max={100} unit="%"
          onChange={onCompare} disabled={!ready || brush !== 'off'} />
      </section>

      <section className="rounded-xl bg-[#0F1115] border border-[#2D3139] p-3 space-y-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-gray-500">{ar ? 'الأصلي' : 'Original'}</span>
          <span className="font-mono text-gray-300" dir="ltr">{originalSize ?? '—'}</span>
        </div>
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-gray-500">{ar ? 'الناتج' : 'Output'}</span>
          <span className="font-mono text-emerald-300" dir="ltr">{processedSize ?? '—'}</span>
        </div>
        {scaled && (
          <p className="text-[9px] text-amber-300/90">
            {ar ? 'الصورة كبيرة جدًا، لذلك عُولجت بحجم مخفّض حفاظًا على الذاكرة.' : 'The image is very large, so it was processed at a reduced size to protect memory.'}
          </p>
        )}
      </section>

      <div className="space-y-2">
        <button type="button" onClick={() => onDownload('png')} disabled={!canDownload}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-white text-xs font-bold">
          <Download size={14} />{ar ? 'تحميل PNG' : 'Download PNG'}
        </button>
        <button type="button" onClick={() => onDownload('jpg')} disabled={!canDownload || !canJpg}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#2D3139] text-[10px] text-gray-300 hover:border-emerald-500/50 disabled:opacity-40">
          {ar ? 'تحميل JPG (يتطلب خلفية ملوّنة)' : 'Download JPG (needs a solid background)'}
        </button>
      </div>

      <div className="flex items-start gap-2 text-[9px] text-gray-500">
        <ShieldCheck size={12} className="text-emerald-400 shrink-0 mt-0.5" />
        <span>{ar ? 'المعالجة تتم على جهازك. الصورة لا تُرفع لأي خادم.' : 'Processing happens on your device. Your image is never uploaded.'}</span>
      </div>

      {!hasImage && (
        <p className="text-[9px] text-gray-600 flex items-center gap-1.5">
          <Sparkles size={11} />{ar ? 'ابدأ برفع صورة لعرض النتيجة هنا.' : 'Upload an image to see the result here.'}
        </p>
      )}
    </div>
  );
}
