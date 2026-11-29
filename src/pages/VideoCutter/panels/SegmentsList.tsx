import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FastForward,
  GitMerge,
  ListVideo,
  Play,
  Star,
  Trash2,
  VolumeX,
} from 'lucide-react';
import { buildChaptersExport, formatClock } from '../audioAnalysis';
import type { ClipSegment, SegmentStatus } from '../types';
import { cn } from '../../../lib/utils';

interface SegmentsListProps {
  lang: 'ar' | 'en';
  segments: ClipSegment[];
  selectedSegmentId: string | null;
  globalSpeed: number;
  exportingClipId: string | null;
  onSelectAndPlay: (seg: ClipSegment) => void;
  onUpdateSegment: (id: string, patch: Partial<ClipSegment>) => void;
  onMergeNext: (id: string) => void;
  onBulkSilenceAction: (action: SegmentStatus) => void;
  onExportSingleClip: (seg: ClipSegment) => void;
}

type SegmentFilter = 'all' | 'speech' | 'silence' | 'highlights';

export function SegmentsList({
  lang,
  segments,
  selectedSegmentId,
  globalSpeed,
  exportingClipId,
  onSelectAndPlay,
  onUpdateSegment,
  onMergeNext,
  onBulkSilenceAction,
  onExportSingleClip,
}: SegmentsListProps) {
  const [filter, setFilter] = useState<SegmentFilter>('all');
  const [copiedFmt, setCopiedFmt] = useState<'youtube' | 'srt' | 'json' | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'speech') return segments.filter((s) => s.kind !== 'silence');
    if (filter === 'silence') return segments.filter((s) => s.kind === 'silence');
    if (filter === 'highlights') return segments.filter((s) => s.isHighlight);
    return segments;
  }, [segments, filter]);

  const handleCopyMarkers = async (fmt: 'youtube' | 'srt' | 'json') => {
    const content = buildChaptersExport(segments, fmt, globalSpeed);
    try {
      await navigator.clipboard.writeText(content);
      setCopiedFmt(fmt);
      setTimeout(() => setCopiedFmt(null), 1600);
    } catch {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fmt === 'json' ? 'timeline_edl.json' : fmt === 'srt' ? 'chapters.srt' : 'youtube_chapters.txt';
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="space-y-3">
      {/* Filter & Bulk Silence Actions */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
            <ListVideo size={13} className="text-emerald-400" />
            <span>
              {lang === 'ar'
                ? `المقاطع المكتشفة (${segments.length})`
                : `Detected Segments (${segments.length})`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['all', lang === 'ar' ? 'الكل' : 'All'],
                ['speech', lang === 'ar' ? 'الكلام' : 'Speech'],
                ['silence', lang === 'ar' ? 'السكتات' : 'Silence'],
                ['highlights', lang === 'ar' ? 'المميز' : 'Starred'],
              ] as Array<[SegmentFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  'px-2 py-1 rounded text-[9px] font-bold border transition-all',
                  filter === key
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2D3139] bg-[#0F1115] text-gray-400 hover:text-white'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Bulk Silence Action Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2D3139]/60">
          <span className="text-[9px] font-mono text-gray-400">
            {lang === 'ar' ? 'تحكم سريع بالسكتات:' : 'Silence quick actions:'}
          </span>
          <button
            type="button"
            onClick={() => onBulkSilenceAction('cut')}
            className="px-2 py-0.5 rounded border border-rose-500/30 bg-rose-500/10 text-[9px] text-rose-300 hover:bg-rose-500/20"
          >
            {lang === 'ar' ? 'حذف كل السكتات' : 'Cut all silences'}
          </button>
          <button
            type="button"
            onClick={() => onBulkSilenceAction('keep')}
            className="px-2 py-0.5 rounded border border-emerald-500/30 bg-emerald-500/10 text-[9px] text-emerald-300 hover:bg-emerald-500/20"
          >
            {lang === 'ar' ? 'إبقاء كل السكتات' : 'Keep all silences'}
          </button>
          <button
            type="button"
            onClick={() => onBulkSilenceAction('mute')}
            className="px-2 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-[9px] text-amber-300 hover:bg-amber-500/20"
          >
            {lang === 'ar' ? 'كتم السكتات فقط' : 'Mute all silences'}
          </button>
        </div>
      </div>

      {/* Segment List */}
      <div className="space-y-2 max-h-[410px] overflow-y-auto pr-0.5">
        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#2D3139] bg-[#14171C] p-6 text-center text-[11px] text-gray-400">
            {lang === 'ar' ? 'لا توجد مقاطع مطابقة لهذا التصفية.' : 'No segments match this filter.'}
          </div>
        )}

        {filtered.map((seg) => {
          const isSelected = seg.id === selectedSegmentId;
          const dur = Math.max(0, seg.endTime - seg.startTime);
          const originalIdx = segments.findIndex((s) => s.id === seg.id);
          const canMerge = originalIdx >= 0 && originalIdx < segments.length - 1;

          return (
            <div
              key={seg.id}
              className={cn(
                'rounded-xl border p-2.5 transition-all space-y-2',
                isSelected
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-[#2D3139] bg-[#14171C] hover:border-[#3d4450]'
              )}
            >
              {/* Top line: Label + Time + Highlight */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectAndPlay(seg)}
                  className="flex items-center gap-2 text-start min-w-0 flex-1"
                >
                  <span
                    className={cn(
                      'w-5 h-5 rounded-md flex items-center justify-center shrink-0 text-[9px] font-mono font-bold',
                      seg.action === 'cut'
                        ? 'bg-rose-500/20 text-rose-300'
                        : seg.action === 'mute'
                          ? 'bg-amber-500/20 text-amber-300'
                          : seg.action === 'speed'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                    )}
                  >
                    <Play size={9} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white truncate flex items-center gap-1.5">
                      <span>#{seg.index}</span>
                      <span className="truncate">{seg.chapterTitle || seg.label}</span>
                      {seg.kind === 'silence' && (
                        <span className="px-1.5 py-0.2 rounded bg-[#22262E] text-[8px] font-mono text-gray-300">
                          {lang === 'ar' ? 'سكتة' : 'Silence'}
                        </span>
                      )}
                    </div>
                    <div className="text-[9px] font-mono text-gray-400 tabular-nums">
                      {formatClock(seg.startTime, true)} → {formatClock(seg.endTime, true)} ({dur.toFixed(1)}s)
                      {typeof seg.avgDb === 'number' && ` · ${seg.avgDb}dB`}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSegment(seg.id, { isHighlight: !seg.isHighlight })}
                  className={cn(
                    'p-1.5 rounded-lg border transition-colors',
                    seg.isHighlight
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                      : 'border-[#2D3139] bg-[#0F1115] text-gray-500 hover:text-amber-300'
                  )}
                  title={lang === 'ar' ? 'تمييز كلحظة مهمة / فصل' : 'Star as highlight / chapter'}
                >
                  <Star size={11} className={seg.isHighlight ? 'fill-amber-300' : ''} />
                </button>
              </div>

              {/* Action buttons + Chapter input + Single Clip Export */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  {(
                    [
                      ['keep', Check, lang === 'ar' ? 'إبقاء' : 'Keep'],
                      ['cut', Trash2, lang === 'ar' ? 'حذف' : 'Cut'],
                      ['mute', VolumeX, lang === 'ar' ? 'كتم' : 'Mute'],
                      ['speed', FastForward, '3x'],
                    ] as Array<[SegmentStatus, typeof Check, string]>
                  ).map(([act, Icon, lbl]) => {
                    const active = seg.action === act;
                    return (
                      <button
                        key={act}
                        type="button"
                        onClick={() =>
                          onUpdateSegment(seg.id, {
                            action: act,
                            speed: act === 'speed' ? (seg.speed > 1 ? seg.speed : 3) : 1,
                          })
                        }
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-1 rounded text-[9px] font-bold border transition-all',
                          active
                            ? act === 'cut'
                              ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                              : act === 'mute'
                                ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                                : act === 'speed'
                                  ? 'border-sky-500 bg-sky-500/20 text-sky-200'
                                  : 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                            : 'border-[#2D3139] bg-[#0F1115] text-gray-400 hover:text-white'
                        )}
                      >
                        <Icon size={10} />
                        {lbl}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1">
                  {canMerge && (
                    <button
                      type="button"
                      onClick={() => onMergeNext(seg.id)}
                      className="p-1.5 rounded border border-[#2D3139] bg-[#0F1115] text-gray-400 hover:text-white"
                      title={lang === 'ar' ? 'دمج مع المقطع التالي' : 'Merge with next segment'}
                    >
                      <GitMerge size={11} />
                    </button>
                  )}

                  {seg.action !== 'cut' && (
                    <button
                      type="button"
                      disabled={!!exportingClipId}
                      onClick={() => onExportSingleClip(seg)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#2D3139] bg-[#0F1115] text-[9px] text-gray-300 hover:border-emerald-500/50 disabled:opacity-40"
                      title={lang === 'ar' ? 'تنزيل هذا المقطع فقط' : 'Download only this clip'}
                    >
                      <Download size={10} />
                      <span>{exportingClipId === seg.id ? '...' : lang === 'ar' ? 'مقطع' : 'Clip'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Optional Chapter Title */}
              <input
                type="text"
                value={seg.chapterTitle || ''}
                onChange={(e) => onUpdateSegment(seg.id, { chapterTitle: e.target.value })}
                placeholder={
                  lang === 'ar'
                    ? 'عنوان فصل اختياري (لفصول يوتيوب)...'
                    : 'Optional chapter marker title...'
                }
                className="w-full rounded-lg border border-[#2D3139] bg-[#0F1115] px-2.5 py-1 text-[10px] text-gray-200 placeholder-gray-500 focus:border-emerald-500/50 outline-none"
              />
            </div>
          );
        })}
      </div>

      {/* Chapters & EDL Copy Footer */}
      {segments.length > 0 && (
        <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-gray-300">
            {lang === 'ar' ? 'نسخ الفصول وقائمة القص:' : 'Copy Chapters / Cut List:'}
          </span>
          <div className="flex items-center gap-1.5">
            {(
              [
                ['youtube', lang === 'ar' ? 'فصول يوتيوب' : 'YouTube'],
                ['srt', 'SRT'],
                ['json', 'JSON'],
              ] as Array<['youtube' | 'srt' | 'json', string]>
            ).map(([fmt, label]) => (
              <button
                key={fmt}
                type="button"
                onClick={() => handleCopyMarkers(fmt)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#2D3139] bg-[#0F1115] text-[9px] font-mono text-gray-300 hover:border-emerald-500/40"
              >
                {copiedFmt === fmt ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                <span>{copiedFmt === fmt ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
