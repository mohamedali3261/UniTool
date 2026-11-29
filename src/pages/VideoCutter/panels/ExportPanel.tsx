import {
  Archive,
  CheckCircle2,
  Download,
  FileAudio,
  Film,
  Loader2,
  XCircle,
  Zap,
} from 'lucide-react';
import { formatClock } from '../audioAnalysis';
import type {
  ExportMode,
  ExportQuality,
  ExportResolution,
  ExportSettings,
  PolishSettings,
  TimelineStats,
} from '../types';
import { cn } from '../../../lib/utils';

interface ExportPanelProps {
  lang: 'ar' | 'en';
  exportOpts: ExportSettings;
  polish: PolishSettings;
  stats: TimelineStats;
  hasAudio: boolean;
  isExporting: boolean;
  progress: number;
  stageLabel: string;
  resultUrl: string | null;
  resultName: string | null;
  resultSizeMb: string | null;
  resultIsAudio: boolean;
  onUpdateExport: (patch: Partial<ExportSettings>) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
}

export function ExportPanel({
  lang,
  exportOpts,
  polish,
  stats,
  hasAudio,
  isExporting,
  progress,
  stageLabel,
  resultUrl,
  resultName,
  resultSizeMb,
  resultIsAudio,
  onUpdateExport,
  onStartExport,
  onCancelExport,
}: ExportPanelProps) {
  const modes: Array<{ id: ExportMode; labelAr: string; labelEn: string; icon: typeof Film; disabled?: boolean }> = [
    { id: 'merged', labelAr: 'فيديو مدموج (MP4)', labelEn: 'Merged Video (MP4)', icon: Film },
    { id: 'zip', labelAr: 'مقاطع منفصلة (ZIP)', labelEn: 'Separate Clips (ZIP)', icon: Archive },
    {
      id: 'audio-mp3',
      labelAr: 'صوت فقط (MP3)',
      labelEn: 'Audio Only (MP3)',
      icon: FileAudio,
      disabled: !hasAudio,
    },
    {
      id: 'audio-wav',
      labelAr: 'صوت ستوديو (WAV)',
      labelEn: 'Studio Audio (WAV)',
      icon: FileAudio,
      disabled: !hasAudio,
    },
  ];

  const hasFx =
    polish.punchZoom ||
    polish.aspectRatio !== 'original' ||
    polish.visualFilter !== 'none' ||
    polish.globalSpeed !== 1 ||
    polish.voiceCleanup ||
    polish.voiceClarity ||
    polish.normalizeAudio ||
    exportOpts.resolution !== 'source';

  const activeCount = stats.keptCount + stats.muteCount + stats.speedCount;

  return (
    <div className="space-y-4">
      {/* 1. Export Summary Card */}
      <div className="rounded-xl border border-emerald-500/30 bg-[#14171C] p-3.5 grid grid-cols-3 gap-2 text-center">
        <div>
          <div className="text-[9px] font-mono text-gray-400">
            {lang === 'ar' ? 'المدة الأصلية' : 'Original'}
          </div>
          <div className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">
            {formatClock(stats.originalDuration, true)}
          </div>
        </div>
        <div>
          <div className="text-[9px] font-mono text-gray-400">
            {lang === 'ar' ? 'بعد القص' : 'After Cut'}
          </div>
          <div className="text-sm font-mono font-bold text-emerald-400 tabular-nums mt-0.5">
            {formatClock(stats.outputDuration, true)}
          </div>
        </div>
        <div>
          <div className="text-[9px] font-mono text-gray-400">
            {lang === 'ar' ? 'الوقت المحذوف' : 'Time Saved'}
          </div>
          <div className="text-sm font-mono font-bold text-amber-300 tabular-nums mt-0.5">
            {stats.savedPercent}%
          </div>
        </div>
      </div>

      {/* 2. Export Format Mode */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3.5 space-y-3">
        <div className="text-[11px] font-bold text-white">
          {lang === 'ar' ? 'نوع ملف التصدير' : 'Export Output Mode'}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {modes.map((m) => {
            const Icon = m.icon;
            const active = exportOpts.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                disabled={m.disabled}
                onClick={() => onUpdateExport({ mode: m.id })}
                className={cn(
                  'flex items-center gap-2 px-3 py-2.5 rounded-lg border text-[10px] font-bold transition-all disabled:opacity-40',
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2D3139] bg-[#0F1115] text-gray-300 hover:border-emerald-500/40'
                )}
              >
                <Icon size={13} className="shrink-0" />
                <span className="truncate">{lang === 'ar' ? m.labelAr : m.labelEn}</span>
              </button>
            );
          })}
        </div>

        {(exportOpts.mode === 'merged' || exportOpts.mode === 'zip') && (
          <>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <div className="text-[9px] font-mono text-gray-400 mb-1">
                  {lang === 'ar' ? 'الدقة' : 'Resolution'}
                </div>
                <select
                  value={exportOpts.resolution}
                  onChange={(e) => onUpdateExport({ resolution: e.target.value as ExportResolution })}
                  className="w-full rounded-lg border border-[#2D3139] bg-[#0F1115] px-2.5 py-1.5 text-[10px] text-white outline-none"
                >
                  <option value="source">{lang === 'ar' ? 'نفس جودة الأصل' : 'Original size'}</option>
                  <option value="1080">1080p Full HD</option>
                  <option value="720">720p HD</option>
                  <option value="480">480p Fast</option>
                </select>
              </div>

              <div>
                <div className="text-[9px] font-mono text-gray-400 mb-1">
                  {lang === 'ar' ? 'جودة الضغط' : 'Quality'}
                </div>
                <select
                  value={exportOpts.quality}
                  onChange={(e) => onUpdateExport({ quality: e.target.value as ExportQuality })}
                  className="w-full rounded-lg border border-[#2D3139] bg-[#0F1115] px-2.5 py-1.5 text-[10px] text-white outline-none"
                >
                  <option value="high">{lang === 'ar' ? 'عالية (High)' : 'High Quality'}</option>
                  <option value="balanced">{lang === 'ar' ? 'متوازنة' : 'Balanced'}</option>
                  <option value="fast">{lang === 'ar' ? 'تصدير سريع' : 'Fast / Compact'}</option>
                </select>
              </div>
            </div>

            {exportOpts.mode === 'merged' && (
              <label className="flex items-center justify-between gap-2 rounded-lg border border-[#2D3139] bg-[#0F1115] px-3 py-2 cursor-pointer">
                <div className="flex items-center gap-2 min-w-0">
                  <Zap size={13} className="text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-white">
                      {lang === 'ar'
                        ? 'القص السريع بدون إعادة ترميز (Fast Copy)'
                        : 'Fast Stream Copy (No Re-encode)'}
                    </div>
                    <div className="text-[8px] text-gray-400 truncate">
                      {hasFx
                        ? lang === 'ar'
                          ? 'مُعطّل تلقائياً لوجود فلاتر أو زوم أو تغيير مقاس (يتطلب دقة الإطارات)'
                          : 'Auto-bypassed while zoom/reframe/audio filters are active'
                        : lang === 'ar'
                          ? 'أسرع بـ 10 مرات لكن يقص عند أقرب Keyframe'
                          : '10x faster, cuts on nearest keyframes'}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={exportOpts.fastCopy && !hasFx}
                  disabled={hasFx}
                  onChange={(e) => onUpdateExport({ fastCopy: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
              </label>
            )}
          </>
        )}
      </div>

      {/* 3. Export Trigger & Progress */}
      <div className="space-y-2">
        {!isExporting ? (
          <button
            type="button"
            disabled={activeCount === 0}
            onClick={onStartExport}
            className="w-full py-3 rounded-xl bg-[#24795e] hover:bg-[#1e6750] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            <Download size={16} />
            <span>
              {lang === 'ar'
                ? `تصدير النتيجة (${activeCount} مقطع)`
                : `Export Result (${activeCount} clips)`}
            </span>
          </button>
        ) : (
          <div className="rounded-xl border border-emerald-500/30 bg-[#14171C] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-white">
              <span className="inline-flex items-center gap-2">
                <Loader2 size={14} className="animate-spin text-emerald-400" />
                {stageLabel}
              </span>
              <span className="font-mono text-emerald-400 tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#0F1115] overflow-hidden">
              <div
                className="h-full bg-[#24795e] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onCancelExport}
              className="w-full py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1.5 hover:bg-rose-500/20"
            >
              <XCircle size={13} />
              {lang === 'ar' ? 'إلغاء التصدير' : 'Cancel Export'}
            </button>
          </div>
        )}
      </div>

      {/* 4. Final Output Preview & Download */}
      {resultUrl && resultName && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white truncate">{resultName}</div>
                {resultSizeMb && (
                  <div className="text-[9px] font-mono text-emerald-300">{resultSizeMb} MB</div>
                )}
              </div>
            </div>

            <a
              href={resultUrl}
              download={resultName}
              className="px-3.5 py-2 rounded-lg bg-[#24795e] text-white text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 hover:bg-[#1e6750]"
            >
              <Download size={13} />
              {lang === 'ar' ? 'تنزيل' : 'Download'}
            </a>
          </div>

          {resultIsAudio ? (
            <audio src={resultUrl} controls className="w-full" />
          ) : resultName.endsWith('.mp4') ? (
            <div className="rounded-lg overflow-hidden bg-black" data-theme-art>
              <video src={resultUrl} controls className="w-full max-h-[240px]" />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
