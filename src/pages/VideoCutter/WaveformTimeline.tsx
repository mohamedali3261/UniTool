import { useEffect, useRef, useState } from 'react';
import { Scissors, ZoomIn, ZoomOut } from 'lucide-react';
import { clamp, formatClock } from './audioAnalysis';
import type { ClipSegment, WaveformAnalysis } from './types';
import { cn } from '../../lib/utils';

interface WaveformTimelineProps {
  analysis: WaveformAnalysis | null;
  segments: ClipSegment[];
  currentTime: number;
  selectedSegmentId: string | null;
  thresholdDb: number;
  trimIn: number;
  trimOut: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSeek: (time: number) => void;
  onSelectSegment: (id: string) => void;
  onAdjustBoundary: (leftSegId: string, rightSegId: string, newTime: number) => void;
  onSplitAt: (time: number) => void;
  lang: 'ar' | 'en';
}

export function WaveformTimeline({
  analysis,
  segments,
  currentTime,
  selectedSegmentId,
  thresholdDb,
  trimIn,
  trimOut,
  zoom,
  onZoomChange,
  onSeek,
  onSelectSegment,
  onAdjustBoundary,
  onSplitAt,
  lang,
}: WaveformTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [containerWidth, setContainerWidth] = useState(640);
  const [dragMode, setDragMode] = useState<
    | { type: 'scrub' }
    | { type: 'boundary'; leftId: string; rightId: string; minTime: number; maxTime: number }
    | null
  >(null);

  const duration = analysis?.duration || 0;
  const totalCanvasWidth = Math.max(containerWidth, Math.round(containerWidth * zoom));

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width || el.clientWidth;
      if (w > 40) setContainerWidth(Math.floor(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep playhead visible when zoomed in during playback
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || zoom <= 1 || duration <= 0 || dragMode) return;
    const playX = (currentTime / duration) * totalCanvasWidth;
    const viewLeft = scroller.scrollLeft;
    const viewRight = viewLeft + scroller.clientWidth;
    if (playX < viewLeft + 30 || playX > viewRight - 40) {
      scroller.scrollLeft = Math.max(0, playX - scroller.clientWidth * 0.35);
    }
  }, [currentTime, duration, totalCanvasWidth, zoom, dragMode]);

  // Draw crisp Retina DPR waveform + segments + threshold line + playhead
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const height = 132;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(totalCanvasWidth * dpr));
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${totalCanvasWidth}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark =
      document.documentElement.getAttribute('data-tools-theme') !== 'light' &&
      document.documentElement.getAttribute('data-site-theme') !== 'light';

    const bg = isDark ? '#141414' : '#f7f9f6';
    const rulerText = isDark ? '#8b949e' : '#586f60';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(36,61,49,0.08)';
    const waveIdle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(36,61,49,0.22)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, totalCanvasWidth, height);

    if (duration <= 0) return;

    const rulerH = 22;
    const waveTop = rulerH + 4;
    const waveH = height - waveTop - 10;
    const midY = waveTop + waveH / 2;

    // 1) Segment background bands
    for (const seg of segments) {
      const x1 = (seg.startTime / duration) * totalCanvasWidth;
      const x2 = (seg.endTime / duration) * totalCanvasWidth;
      const w = Math.max(1, x2 - x1);

      if (seg.action === 'cut') {
        ctx.fillStyle = isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(225, 29, 72, 0.12)';
      } else if (seg.action === 'mute') {
        ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(217, 119, 6, 0.14)';
      } else if (seg.action === 'speed') {
        ctx.fillStyle = isDark ? 'rgba(14, 165, 233, 0.16)' : 'rgba(2, 132, 199, 0.13)';
      } else {
        ctx.fillStyle = isDark ? 'rgba(36, 121, 94, 0.18)' : 'rgba(36, 121, 94, 0.12)';
      }
      ctx.fillRect(x1, waveTop, w, waveH);

      if (seg.id === selectedSegmentId) {
        ctx.strokeStyle = '#24795e';
        ctx.lineWidth = 2;
        ctx.strokeRect(x1 + 1, waveTop + 1, Math.max(1, w - 2), waveH - 2);
      }

      // Segment boundary divider + drag handle pill
      if (x1 > 2) {
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(36,61,49,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, waveTop);
        ctx.lineTo(x1, waveTop + waveH);
        ctx.stroke();

        ctx.fillStyle = isDark ? '#e5e7eb' : '#243d31';
        ctx.fillRect(x1 - 2, midY - 10, 4, 20);
      }
    }

    // 2) Time ruler ticks
    ctx.fillStyle = isDark ? '#1a1a1a' : '#eef2ec';
    ctx.fillRect(0, 0, totalCanvasWidth, rulerH);
    ctx.strokeStyle = gridColor;
    ctx.beginPath();
    ctx.moveTo(0, rulerH);
    ctx.lineTo(totalCanvasWidth, rulerH);
    ctx.stroke();

    const stepSec =
      duration / zoom <= 12
        ? 1
        : duration / zoom <= 35
          ? 2
          : duration / zoom <= 90
            ? 5
            : duration / zoom <= 240
              ? 15
              : 30;
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = rulerText;
    for (let t = 0; t <= duration; t += stepSec) {
      const x = (t / duration) * totalCanvasWidth;
      ctx.strokeStyle = gridColor;
      ctx.beginPath();
      ctx.moveTo(x, rulerH - 6);
      ctx.lineTo(x, height);
      ctx.stroke();
      if (x < totalCanvasWidth - 28) {
        ctx.fillText(formatClock(t), x + 3, 14);
      }
    }

    // 3) Audio waveform bars
    const rmsDb = analysis?.rmsDb || [];
    const barCount = Math.max(40, Math.floor(totalCanvasWidth / 3));
    if (rmsDb.length > 0) {
      const barW = Math.max(1.5, totalCanvasWidth / barCount - 0.8);
      for (let i = 0; i < barCount; i++) {
        const ratio = i / barCount;
        const timeAtBar = ratio * duration;
        const frameIdx = clamp(
          Math.floor(timeAtBar / (analysis?.frameSec || 0.02)),
          0,
          rmsDb.length - 1
        );
        const db = rmsDb[frameIdx];
        const amp = clamp((db + 65) / 65, 0.04, 1);
        const barH = Math.max(3, amp * (waveH - 10));
        const x = ratio * totalCanvasWidth;

        const seg = segments.find((s) => timeAtBar >= s.startTime && timeAtBar <= s.endTime);
        if (seg?.action === 'cut') {
          ctx.fillStyle = isDark ? 'rgba(248, 113, 113, 0.45)' : 'rgba(225, 29, 72, 0.42)';
        } else if (seg?.action === 'mute') {
          ctx.fillStyle = isDark ? 'rgba(251, 191, 36, 0.65)' : 'rgba(217, 119, 6, 0.65)';
        } else if (seg?.action === 'speed') {
          ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.78)' : 'rgba(2, 132, 199, 0.72)';
        } else if (seg?.action === 'keep') {
          ctx.fillStyle = isDark ? '#34d399' : '#24795e';
        } else {
          ctx.fillStyle = waveIdle;
        }

        ctx.fillRect(x, midY - barH / 2, barW, barH);
      }

      // 4) Visual dB Threshold level lines (mirrored above/below center)
      const thAmp = clamp((thresholdDb + 65) / 65, 0.04, 1);
      const thOffset = (thAmp * (waveH - 10)) / 2;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isDark ? 'rgba(250, 204, 21, 0.55)' : 'rgba(217, 119, 6, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY - thOffset);
      ctx.lineTo(totalCanvasWidth, midY - thOffset);
      ctx.moveTo(0, midY + thOffset);
      ctx.lineTo(totalCanvasWidth, midY + thOffset);
      ctx.stroke();
      ctx.restore();
    } else {
      // Video has no audio track: draw calm timeline baseline
      ctx.strokeStyle = '#24795e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(totalCanvasWidth, midY);
      ctx.stroke();
    }

    // 5) Trim In / Out brackets when trimmed inward
    if (trimIn > 0.05) {
      const ix = (trimIn / duration) * totalCanvasWidth;
      ctx.fillStyle = '#10b981';
      ctx.fillRect(ix - 1.5, rulerH, 3, height - rulerH);
    }
    if (trimOut > 0 && trimOut < duration - 0.05) {
      const ox = (trimOut / duration) * totalCanvasWidth;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox - 1.5, rulerH, 3, height - rulerH);
    }

    // 6) Playhead line + cap
    const playX = clamp((currentTime / duration) * totalCanvasWidth, 0, totalCanvasWidth);
    ctx.strokeStyle = isDark ? '#ffffff' : '#111827';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, height);
    ctx.stroke();

    ctx.fillStyle = '#24795e';
    ctx.beginPath();
    ctx.moveTo(playX - 6, 0);
    ctx.lineTo(playX + 6, 0);
    ctx.lineTo(playX, 9);
    ctx.closePath();
    ctx.fill();
  }, [analysis, segments, currentTime, selectedSegmentId, thresholdDb, trimIn, trimOut, totalCanvasWidth, duration, zoom]);

  const timeFromClientX = (clientX: number): number => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0) return 0;
    const rect = canvas.getBoundingClientRect();
    const x = clamp(clientX - rect.left, 0, rect.width);
    return (x / Math.max(1, rect.width)) * duration;
  };

  const findBoundaryAtX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0 || segments.length < 2) return null;
    const rect = canvas.getBoundingClientRect();
    const clickX = clientX - rect.left;

    for (let i = 0; i < segments.length - 1; i++) {
      const boundaryTime = segments[i].endTime;
      const bx = (boundaryTime / duration) * rect.width;
      if (Math.abs(clickX - bx) <= 8) {
        return {
          leftId: segments[i].id,
          rightId: segments[i + 1].id,
          minTime: segments[i].startTime + 0.1,
          maxTime: segments[i + 1].endTime - 0.1,
        };
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const boundary = findBoundaryAtX(e.clientX);
    if (boundary && boundary.maxTime > boundary.minTime) {
      setDragMode({ type: 'boundary', ...boundary });
      return;
    }

    setDragMode({ type: 'scrub' });
    const t = timeFromClientX(e.clientX);
    onSeek(t);
    const hit = segments.find((s) => t >= s.startTime && t <= s.endTime);
    if (hit) onSelectSegment(hit.id);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragMode || duration <= 0) return;
    const t = timeFromClientX(e.clientX);
    if (dragMode.type === 'boundary') {
      const clamped = clamp(t, dragMode.minTime, dragMode.maxTime);
      onAdjustBoundary(dragMode.leftId, dragMode.rightId, clamped);
    } else {
      onSeek(t);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragMode) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      setDragMode(null);
    }
  };

  return (
    <div className="rounded-xl border border-[#2D3139] bg-[#14171C] overflow-hidden">
      {/* Compact Waveform Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-[#2D3139] bg-[#0F1115]">
        <div className="flex items-center gap-3 text-[9px] font-mono text-gray-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            {lang === 'ar' ? 'مُبقى' : 'Keep'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            {lang === 'ar' ? 'محذوف' : 'Cut'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            {lang === 'ar' ? 'مكتوم' : 'Mute'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            {lang === 'ar' ? 'مسرّع' : 'Speed'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSplitAt(currentTime)}
            disabled={duration <= 0}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#2D3139] bg-[#1A1D23] text-[9px] font-mono text-gray-300 hover:border-emerald-500/40 disabled:opacity-40"
            title={lang === 'ar' ? 'قص عند المؤشر (S)' : 'Split at playhead (S)'}
          >
            <Scissors size={11} />
            {lang === 'ar' ? 'قص هنا' : 'Split'}
          </button>

          <div className="flex items-center gap-1 rounded border border-[#2D3139] bg-[#1A1D23] px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(1, zoom / 2))}
              disabled={zoom <= 1}
              className="p-0.5 text-gray-400 hover:text-white disabled:opacity-30"
              aria-label={lang === 'ar' ? 'تصغير الموجة' : 'Zoom out timeline'}
            >
              <ZoomOut size={11} />
            </button>
            <span className="text-[9px] font-mono text-gray-300 min-w-[24px] text-center">
              {zoom}x
            </span>
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(8, zoom * 2))}
              disabled={zoom >= 8}
              className="p-0.5 text-gray-400 hover:text-white disabled:opacity-30"
              aria-label={lang === 'ar' ? 'تكبير الموجة' : 'Zoom in timeline'}
            >
              <ZoomIn size={11} />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Interactive Canvas */}
      <div
        ref={scrollRef}
        className="w-full overflow-x-auto overflow-y-hidden select-none touch-pan-x"
        data-theme-art
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={(e) => onSplitAt(timeFromClientX(e.clientX))}
          className={cn('block', duration > 0 ? 'cursor-crosshair' : 'cursor-default')}
        />
      </div>

      <div className="flex items-center justify-between px-3 py-1 border-t border-[#2D3139] text-[8px] font-mono text-gray-500">
        <span>
          {lang === 'ar'
            ? 'انقر للتنقل · انقر مرتين للقص · اسحب الفواصل لتعديل حدود المقاطع'
            : 'Click to scrub · Double-click to split · Drag dividers to adjust cut bounds'}
        </span>
        <span className="tabular-nums">
          {formatClock(currentTime, true)} / {formatClock(duration, true)}
        </span>
      </div>
    </div>
  );
}
