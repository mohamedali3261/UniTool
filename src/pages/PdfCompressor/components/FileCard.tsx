import { Trash2, Download, CheckCircle2, ShieldCheck, Clock, Loader2 } from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { PdfFile } from '../types';
import { formatBytes } from '../utils';

interface Props {
  lang: 'ar' | 'en';
  file: PdfFile;
  state: 'queued' | 'working' | 'done';
  progress: string;
  onRemove: () => void;
  onDownload: () => void;
  onDownloadOriginal: () => void;
}

export function FileCard({ lang, file, state, progress, onRemove, onDownload, onDownloadOriginal }: Props) {
  const ar = lang === 'ar';
  const done = state === 'done';
  const saved = done && !file.keptOriginal ? Math.max(0, 1 - file.compressedSize / file.originalSize) : 0;
  const newRatio = done && !file.keptOriginal ? Math.min(1, file.compressedSize / file.originalSize) : 1;

  return (
    <div className="rounded-xl bg-[#14171C] border border-[#2D3139] p-3 sm:p-4 space-y-3">
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-300 text-[9px] font-bold font-mono flex items-center justify-center shrink-0">PDF</span>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] text-white font-medium truncate" dir="ltr">{file.name}.pdf</p>
          <p className="text-[9px] font-mono text-gray-500">{file.pages} {ar ? 'صفحة' : 'pages'} · {formatBytes(file.originalSize)}</p>
        </div>
        {state === 'queued' && <span className="flex items-center gap-1 text-[9px] text-gray-500"><Clock size={11} />{ar ? 'في الانتظار' : 'Queued'}</span>}
        {state === 'working' && <span className="flex items-center gap-1 text-[9px] text-emerald-300"><Loader2 size={11} className="animate-spin" />{progress || (ar ? 'جاري الضغط' : 'Compressing')}</span>}
        {done && file.keptOriginal && <span className="flex items-center gap-1 text-[9px] text-amber-300"><ShieldCheck size={11} />{ar ? 'الأصلي أصغر' : 'Original is smaller'}</span>}
        {done && !file.keptOriginal && <span className="flex items-center gap-1 text-[9px] text-emerald-300"><CheckCircle2 size={11} />-{Math.round(saved * 100)}%</span>}
        <button type="button" onClick={onRemove} aria-label={ar ? 'إزالة' : 'Remove'} className="p-1.5 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10">
          <Trash2 size={13} />
        </button>
      </div>

      {/* Size bars: original (grey) vs result (green). Result bar is full when the original is kept. */}
      <div className="space-y-1.5">
        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <div className="h-full w-full bg-gray-600/70" />
        </div>
        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className={cn('h-full transition-all duration-500', done ? (file.keptOriginal ? 'bg-amber-500/70' : 'bg-emerald-500') : 'bg-transparent')}
            style={{ width: done ? `${newRatio * 100}%` : '0%' }}
          />
        </div>
        <div className="flex justify-between text-[8px] font-mono text-gray-500">
          <span>{ar ? 'الأصلي' : 'Original'} {formatBytes(file.originalSize)}</span>
          <span>{done ? `${ar ? 'الناتج' : 'Result'} ${formatBytes(file.keptOriginal ? file.originalSize : file.compressedSize)}` : ''}</span>
        </div>
      </div>

      {done && file.keptOriginal && (
        <button type="button" onClick={onDownloadOriginal} className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-gray-200 text-[10px] font-semibold">
          <Download size={12} />{ar ? 'تحميل الملف الأصلي' : 'Download original'}
        </button>
      )}

      {done && !file.keptOriginal && file.compressedBlob && (
        <button type="button" onClick={onDownload} className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-200 text-[10px] font-semibold">
          <Download size={12} />{ar ? 'تحميل النسخة المضغوطة' : 'Download compressed'}
        </button>
      )}
    </div>
  );
}
