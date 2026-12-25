import { Download, Archive, Square, Loader2, Gauge } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { formatBytes } from '../utils';
import { PRESETS, type PresetId } from '../types';

interface Props {
  lang: 'ar' | 'en';
  preset: PresetId;
  quality: number;
  dpi: number;
  onPreset: (id: PresetId) => void;
  onQuality: (q: number) => void;
  onDpi: (d: number) => void;
  fileCount: number;
  doneCount: number;
  originalTotal: number;
  resultTotal: number;
  compressing: boolean;
  canCompress: boolean;
  onCompress: () => void;
  onStop: () => void;
  onDownloadAll: () => void;
  zipping: boolean;
  zipCount: number;
  error: string | null;
}

const PRESET_LABELS: { id: PresetId; en: string; ar: string; hint: { en: string; ar: string } }[] = [
  { id: 'light', en: 'Light', ar: 'خفيف', hint: { en: 'Best quality', ar: 'أفضل جودة' } },
  { id: 'balanced', en: 'Balanced', ar: 'متوازن', hint: { en: 'Good for sharing', ar: 'مناسب للمشاركة' } },
  { id: 'strong', en: 'Strong', ar: 'قوي', hint: { en: 'Smallest file', ar: 'أصغر ملف' } },
  { id: 'custom', en: 'Custom', ar: 'مخصص', hint: { en: 'Your numbers', ar: 'أرقامك' } },
];

export function ExportPanel(props: Props) {
  const { lang, preset, quality, dpi, onPreset, onQuality, onDpi, fileCount, doneCount, originalTotal, resultTotal, compressing, canCompress, onCompress, onStop, onDownloadAll, zipping, zipCount, error } = props;
  const ar = lang === 'ar';
  const saved = originalTotal > 0 && doneCount > 0 ? Math.max(0, 1 - resultTotal / originalTotal) : 0;
  const allDone = fileCount > 0 && doneCount === fileCount;

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h3 className="text-[9px] font-mono uppercase tracking-wider text-gray-500">{ar ? 'مستوى الضغط' : 'Compression level'}</h3>
        <div className="grid grid-cols-2 gap-2">
          {PRESET_LABELS.map(p => (
            <button
              key={p.id}
              type="button"
              disabled={compressing}
              onClick={() => onPreset(p.id)}
              aria-pressed={preset === p.id}
              className={cn(
                'text-start p-2.5 rounded-lg border transition-colors disabled:opacity-50',
                preset === p.id ? 'bg-emerald-600/20 border-emerald-500/60' : 'bg-[#0F1115] border-[#2D3139] hover:border-gray-600',
              )}
            >
              <span className="block text-[11px] font-semibold text-white">{ar ? p.ar : p.en}</span>
              <span className="block text-[8px] text-gray-500">{ar ? p.hint.ar : p.hint.en}</span>
            </button>
          ))}
        </div>
        {preset !== 'custom' && (
          <p className="text-[9px] font-mono text-gray-500">
            {ar ? 'الجودة' : 'Quality'} {PRESETS[preset].quality} · {PRESETS[preset].dpi} DPI
          </p>
        )}
      </section>

      {preset === 'custom' && (
        <section className="space-y-3">
          <label className="block space-y-1">
            <span className="flex justify-between text-[10px] text-gray-300"><span>{ar ? 'جودة الصورة' : 'Image quality'}</span><span className="font-mono text-emerald-300">{quality}</span></span>
            <input type="range" min={20} max={95} value={quality} disabled={compressing} onChange={e => onQuality(+e.target.value)} className="w-full accent-emerald-500" />
          </label>
          <label className="block space-y-1">
            <span className="flex justify-between text-[10px] text-gray-300"><span>{ar ? 'دقة الصفحة' : 'Page resolution'}</span><span className="font-mono text-emerald-300">{dpi} DPI</span></span>
            <input type="range" min={60} max={200} step={6} value={dpi} disabled={compressing} onChange={e => onDpi(+e.target.value)} className="w-full accent-emerald-500" />
          </label>
        </section>
      )}

      <section className="rounded-xl bg-[#0F1115] border border-[#2D3139] p-4 space-y-3">
        <p className="flex items-center gap-1.5 text-[9px] font-mono uppercase text-gray-500"><Gauge size={11} />{ar ? 'الإجمالي' : 'Total'}</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[9px] text-gray-500">{ar ? 'قبل' : 'Before'}</p>
            <p className="text-sm font-semibold text-gray-200 font-mono">{formatBytes(originalTotal)}</p>
          </div>
          <div>
            <p className="text-[9px] text-gray-500">{ar ? 'بعد' : 'After'}</p>
            <p className="text-sm font-semibold text-emerald-300 font-mono">{doneCount > 0 ? formatBytes(resultTotal) : '—'}</p>
          </div>
        </div>
        {doneCount > 0 && (
          <p className="text-[10px] text-emerald-300">
            {ar ? `وفّرت ${Math.round(saved * 100)}% من الحجم` : `You saved ${Math.round(saved * 100)}% of the size`}
          </p>
        )}
        <p className="text-[9px] text-gray-500">{doneCount}/{fileCount} {ar ? 'ملفات مكتملة' : 'files done'}</p>
      </section>

      <div className="space-y-2">
        {compressing ? (
          <button type="button" onClick={onStop} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-200 text-xs font-bold">
            <Square size={12} />{ar ? 'إيقاف' : 'Stop'}
          </button>
        ) : (
          <button type="button" onClick={onCompress} disabled={!canCompress}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-white text-xs font-bold uppercase tracking-wider disabled:cursor-not-allowed">
            {allDone ? (ar ? 'أعد الضغط' : 'Compress again') : (ar ? 'ابدأ الضغط' : 'Start compressing')}
          </button>
        )}
        <button type="button" onClick={onDownloadAll} disabled={zipCount === 0 || zipping || compressing}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10 disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-bold">
          {zipping ? <Loader2 size={12} className="animate-spin" /> : <Archive size={12} />}
          {ar ? 'تحميل الكل (ZIP)' : 'Download all (ZIP)'}
        </button>
        {zipCount === 0 && <p className="text-[9px] text-gray-600 text-center"><Download size={9} className="inline me-1" />{ar ? 'يظهر ZIP عند وجود ملفات مضغوطة' : 'ZIP appears when at least one file is compressed'}</p>}
      </div>

      {error && <div role="alert" className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-[10px] text-red-300">{error}</div>}
    </div>
  );
}
