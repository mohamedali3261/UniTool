import { Download, Loader2, Layers, Settings2, Scissors, Percent, FileText, CheckSquare, Square } from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { FileHandoffTarget } from '../../../types/app';
import type { Dpi, ExportOptions, ImageFormat } from '../types';
import { EXPORT_PRESETS, type PresetId } from '../presets';
import type { LucideIcon } from 'lucide-react';

interface Props {
  lang: 'ar' | 'en';
  options: ExportOptions;
  onChange: (patch: Partial<ExportOptions>) => void;
  presetId: PresetId | null;
  onPreset: (id: PresetId) => void;
  rangeInput: string;
  onRangeInputChange: (v: string) => void;
  onApplyRange: () => void;
  rangeError: string | null;
  totalCount: number;
  selectedCount: number;
  allSelected: boolean;
  onToggleAll: () => void;
  sampleSize: { width: number; height: number } | null;
  converting: boolean;
  progress: { done: number; total: number } | null;
  sendingToTool: boolean;
  onExport: () => void;
  onSendToTool: (target: FileHandoffTarget) => void;
}

const inputCls = 'w-full bg-[#14171C] border border-[#2D3139] rounded-lg px-3 py-2 text-xs text-white placeholder:text-gray-600 focus:border-emerald-500/60 outline-none transition-colors';

function Section({ step, title, icon: Icon, children }: { step: number; title: string; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="bg-[#0F1115] border border-[#2D3139] rounded-xl p-4 space-y-3">
      <h3 className="text-xs font-semibold text-gray-100 flex items-center gap-2">
        <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-400 text-[10px] font-mono flex items-center justify-center">{step}</span>
        <Icon size={13} className="text-emerald-500" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-medium text-gray-400 mb-1.5">{children}</p>;
}

function Segmented<T extends string | number>({
  options, value, onChange, columns,
}: {
  options: { value: T; label: string; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}>
      {options.map(o => (
        <button
          key={String(o.value)}
          type="button"
          title={o.title}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 rounded-lg border text-[11px] font-semibold transition-all',
            value === o.value
              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
              : 'bg-[#14171C] border-[#2D3139] text-gray-400 hover:text-gray-200 hover:border-gray-500',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPanel({
  lang, options, onChange, presetId, onPreset, rangeInput, onRangeInputChange, onApplyRange, rangeError,
  totalCount, selectedCount, allSelected, onToggleAll, sampleSize, converting, progress, sendingToTool,
  onExport, onSendToTool,
}: Props) {
  const ar = lang === 'ar';
  const hasSelection = selectedCount > 0;
  const busy = converting || sendingToTool;
  const showQuality = options.format !== 'png';

  return (
    <div className="p-4 space-y-3">
      <section className="space-y-2">
        <h3 className="text-xs font-semibold text-gray-100">{ar ? 'ابدأ بإعداد جاهز' : 'Start from a preset'}</h3>
        <div className="grid grid-cols-3 gap-2">
          {EXPORT_PRESETS.map(p => {
            const Icon = p.icon;
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onPreset(p.id)}
                aria-pressed={active}
                className={cn(
                  'text-start p-2.5 rounded-lg border transition-all',
                  active ? 'bg-emerald-600/15 border-emerald-500/50' : 'bg-[#0F1115] border-[#2D3139] hover:border-gray-500',
                )}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-100">
                  <Icon size={12} className={active ? 'text-emerald-400' : 'text-gray-500'} />
                  {ar ? p.labelAr : p.labelEn}
                </span>
                <span className="block text-[10px] text-gray-500 mt-0.5 leading-snug">{ar ? p.descAr : p.descEn}</span>
              </button>
            );
          })}
        </div>
      </section>

      <Section step={1} title={ar ? 'الصيغة والدقة' : 'Format & resolution'} icon={Settings2}>
        <div>
          <Label>{ar ? 'صيغة الصورة' : 'Image format'}</Label>
          <Segmented<ImageFormat>
            value={options.format}
            onChange={v => onChange({ format: v })}
            options={[
              { value: 'png', label: 'PNG', title: ar ? 'بدون فقدان جودة، حجم أكبر' : 'Lossless, larger files' },
              { value: 'jpeg', label: 'JPG', title: ar ? 'أصغر حجمًا للصور الفوتوغرافية' : 'Smaller, best for photos' },
              { value: 'webp', label: 'WebP', title: ar ? 'حجم صغير مع جودة جيدة' : 'Small files with good quality' },
            ]}
          />
        </div>
        <div>
          <Label>{ar ? 'الدقة (DPI)' : 'Resolution (DPI)'}</Label>
          <Segmented<Dpi>
            value={options.dpi}
            onChange={v => onChange({ dpi: v })}
            options={[
              { value: 72, label: '72', title: ar ? 'للشاشات' : 'For screens' },
              { value: 150, label: '150', title: ar ? 'جودة جيدة للمشاركة' : 'Good for sharing' },
              { value: 300, label: '300', title: ar ? 'جودة الطباعة' : 'Print quality' },
            ]}
          />
          {sampleSize && (
            <p className="text-[10px] font-mono text-gray-500 mt-1.5">
              {ar ? 'حجم الناتج التقريبي' : 'Output size'}: <span dir="ltr">{sampleSize.width}×{sampleSize.height}px</span>
            </p>
          )}
        </div>
        {showQuality && (
          <div>
            <div className="flex justify-between mb-1.5">
              <span className="text-[11px] font-medium text-gray-400">{ar ? 'الجودة' : 'Quality'}</span>
              <span className="text-[11px] font-mono text-gray-300">{Math.round(options.quality * 100)}%</span>
            </div>
            <input type="range" min={0.3} max={1} step={0.02} value={options.quality} aria-label={ar ? 'الجودة' : 'Quality'}
              onChange={e => onChange({ quality: +e.target.value })} className="w-full accent-emerald-500" />
          </div>
        )}
      </Section>

      <Section step={2} title={ar ? 'اختيار الصفحات' : 'Choose pages'} icon={Layers}>
        <div>
          <Label>{ar ? 'نطاق الصفحات، مثل: 1-3, 5' : 'Page range, e.g. 1-3, 5'}</Label>
          <div className="flex gap-2">
            <input
              value={rangeInput}
              onChange={e => onRangeInputChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onApplyRange(); } }}
              placeholder={totalCount > 0 ? `1-${totalCount}` : '1-5, 8'}
              aria-label={ar ? 'نطاق الصفحات' : 'Page range'}
              dir="ltr"
              className={inputCls}
            />
            <button type="button" onClick={onApplyRange} disabled={totalCount === 0}
              className="px-3 rounded-lg border border-[#2D3139] bg-[#14171C] text-xs text-gray-200 hover:border-emerald-500/50 disabled:opacity-40 shrink-0">
              {ar ? 'تحديد' : 'Select'}
            </button>
          </div>
          {rangeError && <p role="alert" className="text-[10px] text-red-300 mt-1.5">{rangeError}</p>}
        </div>
        <div className="flex items-center justify-between text-[11px] text-gray-400">
          <span>{ar ? 'المحدد' : 'Selected'}: <span className="font-mono text-gray-200">{selectedCount}/{totalCount}</span></span>
          <button type="button" onClick={onToggleAll} disabled={totalCount === 0}
            className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 disabled:opacity-40">
            {allSelected ? <Square size={12} /> : <CheckSquare size={12} />}
            {allSelected ? (ar ? 'إلغاء الكل' : 'Clear selection') : (ar ? 'تحديد الكل' : 'Select all')}
          </button>
        </div>
      </Section>

      {progress && (
        <div className="bg-[#0F1115] border border-emerald-500/30 rounded-xl p-4" role="status">
          <div className="flex justify-between text-[11px] text-emerald-300 mb-2">
            <span>{ar ? 'جاري التصدير...' : 'Exporting...'}</span>
            <span className="font-mono">{progress.done}/{progress.total}</span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-600 to-amber-500 transition-all"
              style={{ width: `${progress.total ? Math.round((progress.done / progress.total) * 100) : 0}%` }} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onSendToTool('imageCropper')} disabled={!hasSelection || busy}
          className="h-9 flex items-center justify-center gap-1.5 text-[11px] rounded-lg border border-blue-500/30 text-blue-300 hover:bg-blue-500/10 disabled:opacity-40">
          <Scissors size={12} />{ar ? 'قص المحدد' : 'Crop selected'}
        </button>
        <button type="button" onClick={() => onSendToTool('imageCompressor')} disabled={!hasSelection || busy}
          className="h-9 flex items-center justify-center gap-1.5 text-[11px] rounded-lg border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40">
          {sendingToTool ? <Loader2 size={12} className="animate-spin" /> : <Percent size={12} />}
          {ar ? 'ضغط المحدد' : 'Compress selected'}
        </button>
        <button type="button" onClick={() => onSendToTool('imageToPdf')} disabled={!hasSelection || busy}
          className="col-span-2 h-9 flex items-center justify-center gap-1.5 text-[11px] rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 disabled:opacity-40">
          <FileText size={12} />{ar ? 'إنشاء PDF من المحدد' : 'Create PDF from selected'}
        </button>
      </div>

      <div className="sticky bottom-0 -mx-4 px-4 py-3 bg-[#14171C]/95 backdrop-blur border-t border-[#2D3139]">
        <button
          type="button"
          onClick={onExport}
          disabled={!hasSelection || busy}
          title={ar ? 'اختصار: Ctrl+Enter' : 'Shortcut: Ctrl+Enter'}
          className={cn(
            'w-full h-11 flex items-center justify-center gap-2 text-xs font-bold rounded-lg transition-all',
            hasSelection && !busy
              ? 'bg-gradient-to-r from-emerald-600 to-amber-600 text-white hover:from-emerald-500 hover:to-amber-500 shadow-lg shadow-emerald-500/20'
              : 'bg-[#2D3139] text-gray-500 cursor-not-allowed',
          )}
        >
          {converting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          {converting
            ? (ar ? 'جاري التصدير...' : 'Exporting...')
            : selectedCount > 1
              ? (ar ? `تحميل ${selectedCount} صور (ZIP)` : `Download ${selectedCount} images (ZIP)`)
              : (ar ? 'تحميل الصورة' : 'Download image')}
        </button>
      </div>
    </div>
  );
}
