import type {
  ClipSegment,
  SegmentStatus,
  SilenceActionMode,
  SilenceSettings,
  TimelineStats,
  WaveformAnalysis,
} from './types';

let segUid = 1;
export function nextSegmentId(): string {
  return `vc_seg_${segUid++}`;
}

export function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatClock(seconds: number, withTenths = false): string {
  if (!Number.isFinite(seconds) || seconds < 0) return withTenths ? '00:00.0' : '00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  const base = h > 0 ? `${String(h).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;
  return withTenths ? `${base}.${tenths}` : base;
}

export function formatTimecodeSrt(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const ms = Math.floor((safe % 1) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function downsamplePeaks(rms: number[], targetBars = 320): number[] {
  if (rms.length === 0) return [];
  const count = Math.min(targetBars, Math.max(24, rms.length));
  const out = new Array<number>(count);
  let maxPeak = 0;
  for (let i = 0; i < count; i++) {
    const start = Math.floor((i * rms.length) / count);
    const end = Math.max(start + 1, Math.floor(((i + 1) * rms.length) / count));
    let peak = 0;
    for (let j = start; j < end && j < rms.length; j++) {
      if (rms[j] > peak) peak = rms[j];
    }
    out[i] = peak;
    if (peak > maxPeak) maxPeak = peak;
  }
  if (maxPeak > 0) {
    for (let i = 0; i < count; i++) out[i] = out[i] / maxPeak;
  }
  return out;
}

export function computeRmsAnalysis(
  samples: Float32Array,
  sampleRate: number,
  durationOverride?: number,
  frameSec = 0.02
): WaveformAnalysis {
  const safeRate = Math.max(1000, sampleRate || 44100);
  const duration = round3(
    durationOverride && durationOverride > 0 ? durationOverride : samples.length / safeRate
  );
  if (samples.length === 0 || duration <= 0) {
    return {
      duration: Math.max(0, duration),
      sampleRate: safeRate,
      frameSec,
      rms: [],
      rmsDb: [],
      peaks: [],
      noiseFloorDb: -60,
      hasAudio: false,
    };
  }

  const frameSize = Math.max(1, Math.floor(safeRate * frameSec));
  const frameCount = Math.ceil(samples.length / frameSize);
  const rms = new Array<number>(frameCount);
  let maxRms = 0;

  for (let i = 0; i < frameCount; i++) {
    const start = i * frameSize;
    const end = Math.min(start + frameSize, samples.length);
    let sum = 0;
    for (let j = start; j < end; j++) {
      const v = samples[j];
      sum += v * v;
    }
    const val = Math.sqrt(sum / Math.max(1, end - start));
    rms[i] = val;
    if (val > maxRms) maxRms = val;
  }

  const hasSignal = maxRms >= 1e-5;
  const normBase = Math.max(0.015, maxRms);
  const rmsDb = rms.map((val) => {
    if (!hasSignal) return -80;
    const db = 20 * Math.log10(Math.max(1e-5, val / normBase));
    return clamp(Math.round(db * 10) / 10, -80, 0);
  });

  const sorted = [...rmsDb].sort((a, b) => a - b);
  const noiseFloorDb = sorted.length
    ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.15))]
    : -60;

  return {
    duration,
    sampleRate: safeRate,
    frameSec,
    rms,
    rmsDb,
    peaks: downsamplePeaks(rms, 320),
    noiseFloorDb,
    hasAudio: hasSignal,
  };
}

export function estimateOptimalThresholdDb(rmsDb: number[], noiseFloorDb: number): number {
  if (rmsDb.length === 0) return -35;
  const sorted = [...rmsDb].sort((a, b) => a - b);
  const floor = Number.isFinite(noiseFloorDb)
    ? noiseFloorDb
    : sorted[Math.floor(sorted.length * 0.15)];
  const speechHigh = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.85))];
  const span = Math.max(8, speechHigh - floor);
  return Math.round(clamp(floor + Math.max(5, span * 0.34), -55, -18));
}

function segmentAverageDb(analysis: WaveformAnalysis, start: number, end: number): number {
  if (!analysis.rmsDb.length || analysis.frameSec <= 0) return -40;
  const sIdx = clamp(Math.floor(start / analysis.frameSec), 0, analysis.rmsDb.length - 1);
  const eIdx = clamp(Math.ceil(end / analysis.frameSec), sIdx + 1, analysis.rmsDb.length);
  let sum = 0;
  for (let i = sIdx; i < eIdx; i++) sum += analysis.rmsDb[i];
  return Math.round(sum / Math.max(1, eIdx - sIdx));
}

function defaultSilenceAction(mode: SilenceActionMode): { action: SegmentStatus; speed: number } {
  if (mode === 'mute') return { action: 'mute', speed: 1 };
  if (mode === 'speedup') return { action: 'speed', speed: 3 };
  return { action: 'cut', speed: 1 };
}

export function buildSegmentsFromSilence(
  analysis: WaveformAnalysis,
  settings: SilenceSettings,
  lang: 'ar' | 'en'
): ClipSegment[] {
  const duration = round3(analysis.duration);
  if (duration <= 0) return [];

  if (!analysis.hasAudio || analysis.rmsDb.length === 0) {
    return [
      {
        id: nextSegmentId(),
        index: 1,
        label: lang === 'ar' ? 'المقطع الكامل' : 'Full clip',
        startTime: 0,
        endTime: duration,
        kind: 'manual',
        action: 'keep',
        speed: 1,
        zoomBoost: false,
      },
    ];
  }

  const { frameSec, rmsDb } = analysis;
  const frameCount = rmsDb.length;
  const minSilentFrames = Math.max(1, Math.round(settings.minSilenceSec / frameSec));

  // Step 1: detect sustained silent runs
  const silentIntervals: Array<[number, number]> = [];
  let runStart = -1;
  for (let i = 0; i <= frameCount; i++) {
    const isSilent = i < frameCount && rmsDb[i] <= settings.thresholdDb;
    if (isSilent && runStart === -1) {
      runStart = i;
    } else if (!isSilent && runStart !== -1) {
      const runLen = i - runStart;
      if (runLen >= minSilentFrames) {
        const s = round3(runStart * frameSec);
        const e = round3(Math.min(duration, i * frameSec));
        if (e > s) silentIntervals.push([s, e]);
      }
      runStart = -1;
    }
  }

  // Step 2: invert silent intervals into raw speech intervals
  const rawSpeech: Array<[number, number]> = [];
  let cursor = 0;
  for (const [sStart, sEnd] of silentIntervals) {
    if (sStart > cursor) rawSpeech.push([cursor, sStart]);
    cursor = Math.max(cursor, sEnd);
  }
  if (cursor < duration) rawSpeech.push([cursor, duration]);

  // Step 3: drop transient micro-clicks shorter than minSpeechSec and apply padding
  const filteredSpeech = rawSpeech
    .filter(([s, e]) => e - s >= Math.max(0.05, settings.minSpeechSec))
    .map<[number, number]>(([s, e]) => [
      round3(Math.max(0, s - settings.paddingBeforeSec)),
      round3(Math.min(duration, e + settings.paddingAfterSec)),
    ]);

  // Edge case: everything classified as silence -> still preserve contiguous segment list marked cut/keep
  if (filteredSpeech.length === 0) {
    const fallback = defaultSilenceAction(settings.silenceMode);
    return [
      {
        id: nextSegmentId(),
        index: 1,
        label: lang === 'ar' ? 'سكتة كاملة' : 'Silent track',
        startTime: 0,
        endTime: duration,
        kind: 'silence',
        action: fallback.action,
        speed: settings.silenceMode === 'speedup' ? settings.silenceSpeed : fallback.speed,
        zoomBoost: false,
        avgDb: segmentAverageDb(analysis, 0, duration),
      },
    ];
  }

  // Step 4: merge overlapping or tiny-gap speech regions (< 80ms gap)
  const mergedSpeech: Array<[number, number]> = [];
  for (const [s, e] of filteredSpeech) {
    if (mergedSpeech.length === 0) {
      mergedSpeech.push([s, e]);
      continue;
    }
    const prev = mergedSpeech[mergedSpeech.length - 1];
    if (s - prev[1] < 0.08) {
      prev[1] = Math.max(prev[1], e);
    } else {
      mergedSpeech.push([s, e]);
    }
  }

  // Step 5: weave contiguous speech + silence segments across [0, duration]
  const segments: ClipSegment[] = [];
  let pos = 0;
  let speechCounter = 0;
  let silenceCounter = 0;

  const pushSilenceGap = (gapStart: number, gapEnd: number) => {
    const start = round3(gapStart);
    const end = round3(gapEnd);
    const len = round3(end - start);
    if (len < 0.04) return;

    if (settings.silenceMode === 'shorten') {
      const keepLen = Math.min(len, Math.max(0.08, settings.shortenToSec));
      if (len - keepLen >= 0.06) {
        const splitPoint = round3(start + keepLen);
        silenceCounter++;
        segments.push({
          id: nextSegmentId(),
          index: segments.length + 1,
          label: lang === 'ar' ? `وقفة طبيعية ${silenceCounter}` : `Natural pause ${silenceCounter}`,
          startTime: start,
          endTime: splitPoint,
          kind: 'silence',
          action: 'keep',
          speed: 1,
          zoomBoost: false,
          avgDb: segmentAverageDb(analysis, start, splitPoint),
        });
        segments.push({
          id: nextSegmentId(),
          index: segments.length + 1,
          label: lang === 'ar' ? `سكتة مقصوصة ${silenceCounter}` : `Trimmed silence ${silenceCounter}`,
          startTime: splitPoint,
          endTime: end,
          kind: 'silence',
          action: 'cut',
          speed: 1,
          zoomBoost: false,
          avgDb: segmentAverageDb(analysis, splitPoint, end),
        });
      } else {
        silenceCounter++;
        segments.push({
          id: nextSegmentId(),
          index: segments.length + 1,
          label: lang === 'ar' ? `وقفة طبيعية ${silenceCounter}` : `Natural pause ${silenceCounter}`,
          startTime: start,
          endTime: end,
          kind: 'silence',
          action: 'keep',
          speed: 1,
          zoomBoost: false,
          avgDb: segmentAverageDb(analysis, start, end),
        });
      }
      return;
    }

    silenceCounter++;
    const action: SegmentStatus =
      settings.silenceMode === 'speedup'
        ? 'speed'
        : settings.silenceMode === 'mute'
          ? 'mute'
          : 'cut';

    segments.push({
      id: nextSegmentId(),
      index: segments.length + 1,
      label: lang === 'ar' ? `سكتة ${silenceCounter}` : `Silence ${silenceCounter}`,
      startTime: start,
      endTime: end,
      kind: 'silence',
      action,
      speed: action === 'speed' ? settings.silenceSpeed : 1,
      zoomBoost: false,
      avgDb: segmentAverageDb(analysis, start, end),
    });
  };

  for (const [sStart, sEnd] of mergedSpeech) {
    if (sStart - pos >= 0.04) {
      pushSilenceGap(pos, sStart);
    }
    const clampedStart = round3(segments.length > 0 ? segments[segments.length - 1].endTime : 0);
    const clampedEnd = round3(Math.max(clampedStart + 0.04, Math.min(duration, sEnd)));
    if (clampedEnd > clampedStart && clampedStart < duration) {
      speechCounter++;
      segments.push({
        id: nextSegmentId(),
        index: segments.length + 1,
        label: lang === 'ar' ? `كلام ${speechCounter}` : `Speech ${speechCounter}`,
        startTime: clampedStart,
        endTime: Math.min(duration, clampedEnd),
        kind: 'speech',
        action: 'keep',
        speed: 1,
        zoomBoost: speechCounter % 2 === 0,
        avgDb: segmentAverageDb(analysis, clampedStart, Math.min(duration, clampedEnd)),
      });
      pos = Math.min(duration, clampedEnd);
    }
  }

  if (duration - pos >= 0.04) {
    pushSilenceGap(pos, duration);
  } else if (segments.length > 0) {
    segments[segments.length - 1].endTime = duration;
  }

  return reindexSegments(segments);
}

export function reindexSegments(segments: ClipSegment[]): ClipSegment[] {
  let speechIdx = 0;
  return segments.map((seg, i) => {
    if (seg.kind === 'speech' && seg.action === 'keep') speechIdx++;
    return {
      ...seg,
      index: i + 1,
      zoomBoost: seg.kind === 'speech' ? speechIdx % 2 === 0 : false,
    };
  });
}

export function splitSegmentAtTime(
  segments: ClipSegment[],
  time: number,
  lang: 'ar' | 'en'
): ClipSegment[] {
  const splitAt = round3(time);
  const idx = segments.findIndex((s) => splitAt > s.startTime + 0.08 && splitAt < s.endTime - 0.08);
  if (idx === -1) return segments;

  const target = segments[idx];
  const first: ClipSegment = {
    ...target,
    endTime: splitAt,
  };
  const second: ClipSegment = {
    ...target,
    id: nextSegmentId(),
    startTime: splitAt,
    label: `${target.label} (${lang === 'ar' ? 'ب' : 'B'})`,
    chapterTitle: undefined,
  };

  const next = [...segments];
  next.splice(idx, 1, first, second);
  return reindexSegments(next);
}

export function applyTrimBounds(
  segments: ClipSegment[],
  duration: number,
  inTime: number,
  outTime: number,
  lang: 'ar' | 'en'
): ClipSegment[] {
  const start = round3(clamp(inTime, 0, duration));
  const end = round3(clamp(outTime, start + 0.2, duration));
  let working = splitSegmentAtTime(segments, start, lang);
  working = splitSegmentAtTime(working, end, lang);

  return reindexSegments(
    working.map((seg) => {
      if (seg.endTime <= start + 0.02 || seg.startTime >= end - 0.02) {
        return { ...seg, action: 'cut' as SegmentStatus };
      }
      return seg;
    })
  );
}

export function splitEqualSegments(
  duration: number,
  count: number,
  lang: 'ar' | 'en'
): ClipSegment[] {
  if (duration <= 0 || count < 1) return [];
  const safeCount = Math.min(60, Math.max(1, Math.round(count)));
  const step = duration / safeCount;
  const list: ClipSegment[] = [];
  for (let i = 0; i < safeCount; i++) {
    const startTime = round3(i * step);
    const endTime = i === safeCount - 1 ? round3(duration) : round3((i + 1) * step);
    list.push({
      id: nextSegmentId(),
      index: i + 1,
      label: lang === 'ar' ? `جزء ${i + 1}` : `Part ${i + 1}`,
      startTime,
      endTime,
      kind: 'manual',
      action: 'keep',
      speed: 1,
      zoomBoost: i % 2 === 1,
    });
  }
  return list;
}

export function splitByInterval(
  duration: number,
  intervalSec: number,
  lang: 'ar' | 'en'
): ClipSegment[] {
  if (duration <= 0 || intervalSec <= 0.2) return [];
  const count = Math.ceil(duration / intervalSec);
  const safeCount = Math.min(80, Math.max(1, count));
  const list: ClipSegment[] = [];
  for (let i = 0; i < safeCount; i++) {
    const startTime = round3(i * intervalSec);
    const endTime = i === safeCount - 1 ? round3(duration) : round3(Math.min(duration, (i + 1) * intervalSec));
    if (endTime <= startTime + 0.04) break;
    list.push({
      id: nextSegmentId(),
      index: i + 1,
      label: lang === 'ar' ? `مقطع ${i + 1}` : `Clip ${i + 1}`,
      startTime,
      endTime,
      kind: 'manual',
      action: 'keep',
      speed: 1,
      zoomBoost: i % 2 === 1,
    });
  }
  return list;
}

export function mergeWithNextSegment(segments: ClipSegment[], id: string): ClipSegment[] {
  const idx = segments.findIndex((s) => s.id === id);
  if (idx < 0 || idx >= segments.length - 1) return segments;
  const curr = segments[idx];
  const nextSeg = segments[idx + 1];
  const merged: ClipSegment = {
    ...curr,
    endTime: nextSeg.endTime,
    kind: curr.kind === nextSeg.kind ? curr.kind : 'manual',
    action: curr.action === 'cut' && nextSeg.action === 'cut' ? 'cut' : 'keep',
    isHighlight: curr.isHighlight || nextSeg.isHighlight,
    chapterTitle: curr.chapterTitle || nextSeg.chapterTitle,
  };
  const copy = [...segments];
  copy.splice(idx, 2, merged);
  return reindexSegments(copy);
}

export function applyBulkSilenceAction(
  segments: ClipSegment[],
  action: SegmentStatus,
  speed = 1
): ClipSegment[] {
  return reindexSegments(
    segments.map((seg) =>
      seg.kind === 'silence'
        ? { ...seg, action, speed: action === 'speed' ? speed : 1 }
        : seg
    )
  );
}

export function computeTimelineStats(
  segments: ClipSegment[],
  globalSpeed = 1
): TimelineStats {
  const safeSpeed = Math.max(0.25, globalSpeed || 1);
  let originalDuration = 0;
  let outputDuration = 0;
  let keptCount = 0;
  let cutCount = 0;
  let muteCount = 0;
  let speedCount = 0;
  let silenceCount = 0;

  for (const seg of segments) {
    const dur = Math.max(0, seg.endTime - seg.startTime);
    originalDuration += dur;
    if (seg.kind === 'silence') silenceCount++;
    if (seg.action === 'cut') {
      cutCount++;
    } else if (seg.action === 'mute') {
      muteCount++;
      outputDuration += dur / (Math.max(0.25, seg.speed) * safeSpeed);
    } else if (seg.action === 'speed') {
      speedCount++;
      outputDuration += dur / (Math.max(0.25, seg.speed) * safeSpeed);
    } else {
      keptCount++;
      outputDuration += dur / (Math.max(0.25, seg.speed) * safeSpeed);
    }
  }

  const removedDuration = Math.max(0, originalDuration - outputDuration);
  const savedPercent =
    originalDuration > 0 ? Math.round((removedDuration / originalDuration) * 1000) / 10 : 0;

  return {
    originalDuration: round3(originalDuration),
    outputDuration: round3(outputDuration),
    removedDuration: round3(removedDuration),
    savedPercent,
    keptCount,
    cutCount,
    muteCount,
    speedCount,
    silenceCount,
  };
}

export function buildChaptersExport(
  segments: ClipSegment[],
  format: 'youtube' | 'srt' | 'json',
  globalSpeed = 1
): string {
  const safeSpeed = Math.max(0.25, globalSpeed || 1);
  let outClock = 0;

  const activeEntries = segments.flatMap((seg) => {
    const rawDur = Math.max(0, seg.endTime - seg.startTime);
    if (seg.action === 'cut') return [];
    const outDur = rawDur / (Math.max(0.25, seg.speed) * safeSpeed);
    const entry = {
      seg,
      outStart: round3(outClock),
      outEnd: round3(outClock + outDur),
    };
    outClock += outDur;
    return [entry];
  });

  if (format === 'json') {
    return JSON.stringify(
      {
        stats: computeTimelineStats(segments, globalSpeed),
        segments: segments.map((s) => ({
          index: s.index,
          label: s.label,
          chapterTitle: s.chapterTitle || null,
          kind: s.kind,
          action: s.action,
          speed: s.speed,
          highlight: !!s.isHighlight,
          startTime: s.startTime,
          endTime: s.endTime,
        })),
      },
      null,
      2
    );
  }

  if (format === 'srt') {
    const labeled = activeEntries.filter((e) => e.seg.chapterTitle || e.seg.isHighlight);
    const rows = labeled.length ? labeled : activeEntries;
    return rows
      .map(
        (entry, i) =>
          `${i + 1}\n${formatTimecodeSrt(entry.outStart)} --> ${formatTimecodeSrt(entry.outEnd)}\n${entry.seg.chapterTitle || entry.seg.label}\n`
      )
      .join('\n');
  }

  // YouTube chapters format: `00:00 Title`
  const chapterRows = activeEntries.filter((e) => e.seg.chapterTitle || e.seg.isHighlight);
  const rows = chapterRows.length ? chapterRows : activeEntries.filter((_, i) => i === 0 || activeEntries.length <= 12);
  return rows
    .map((entry) => `${formatClock(entry.outStart)} ${entry.seg.chapterTitle || entry.seg.label}`)
    .join('\n');
}
