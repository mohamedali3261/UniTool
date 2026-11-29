import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  Redo2,
  RefreshCw,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  applyBulkSilenceAction,
  applyTrimBounds,
  buildSegmentsFromSilence,
  clamp,
  computeTimelineStats,
  estimateOptimalThresholdDb,
  formatClock,
  mergeWithNextSegment,
  reindexSegments,
  round3,
  splitByInterval,
  splitEqualSegments,
  splitSegmentAtTime,
} from './audioAnalysis';
import {
  DEFAULT_EXPORT_SETTINGS,
  DEFAULT_POLISH_SETTINGS,
  DEFAULT_SILENCE_SETTINGS,
  SPEAKER_PRESETS,
  VISUAL_FILTERS,
} from './presets';
import {
  decodeVideoAudio,
  exportEditedVideo,
  exportSingleClip,
  generateSampleSpeakerClip,
  readVideoMetadata,
} from './videoEngine';
import { WaveformTimeline } from './WaveformTimeline';
import { SilencePanel } from './panels/SilencePanel';
import { SegmentsList } from './panels/SegmentsList';
import { PolishPanel } from './panels/PolishPanel';
import { ExportPanel } from './panels/ExportPanel';
import type {
  ClipSegment,
  ExportSettings,
  PolishSettings,
  SegmentStatus,
  SilenceSettings,
  WaveformAnalysis,
} from './types';
import { VIDEO_ACCEPT } from '../../utils/video-formats';
import { cn } from '../../lib/utils';

interface VideoCutterProps {
  lang: 'ar' | 'en';
  initialFile?: File | null;
  onInitialFileConsumed?: () => void;
}

type CutterTab = 'silence' | 'segments' | 'polish' | 'export';

export function VideoCutter({
  lang,
  initialFile,
  onInitialFileConsumed,
}: VideoCutterProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastInitialFileRef = useRef<File | null>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoMeta, setVideoMeta] = useState<{ duration: number; width: number; height: number }>({
    duration: 0,
    width: 1280,
    height: 720,
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGeneratingDemo, setIsGeneratingDemo] = useState(false);
  const [analysisStage, setAnalysisStage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<WaveformAnalysis | null>(null);
  const [silenceSettings, setSilenceSettings] = useState<SilenceSettings>(DEFAULT_SILENCE_SETTINGS);
  const [polish, setPolish] = useState<PolishSettings>(DEFAULT_POLISH_SETTINGS);
  const [exportOpts, setExportOpts] = useState<ExportSettings>(DEFAULT_EXPORT_SETTINGS);

  const [segments, setSegments] = useState<ClipSegment[]>([]);
  const [undoStack, setUndoStack] = useState<ClipSegment[][]>([]);
  const [redoStack, setRedoStack] = useState<ClipSegment[][]>([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<CutterTab>('silence');
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [trimIn, setTrimIn] = useState(0);
  const [trimOut, setTrimOut] = useState(0);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [smartPreview, setSmartPreview] = useState(true);

  const [isExporting, setIsExporting] = useState(false);
  const [exportingClipId, setExportingClipId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState('');

  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultName, setResultName] = useState<string | null>(null);
  const [resultSizeMb, setResultSizeMb] = useState<string | null>(null);
  const [resultIsAudio, setResultIsAudio] = useState(false);

  const stats = useMemo(
    () => computeTimelineStats(segments, polish.globalSpeed),
    [segments, polish.globalSpeed]
  );

  const activeSegmentAtCursor = useMemo(
    () => segments.find((s) => currentTime >= s.startTime && currentTime < s.endTime) || segments[segments.length - 1] || null,
    [segments, currentTime]
  );

  // Revoke object URLs safely
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const commitSegments = useCallback(
    (next: ClipSegment[]) => {
      setSegments((prev) => {
        if (prev.length > 0) {
          setUndoStack((u) => [...u.slice(-24), prev]);
          setRedoStack([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const previous = prevUndo[prevUndo.length - 1];
      setSegments((cur) => {
        setRedoStack((r) => [...r.slice(-24), cur]);
        return previous;
      });
      return prevUndo.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];
      setSegments((cur) => {
        setUndoStack((u) => [...u.slice(-24), cur]);
        return next;
      });
      return prevRedo.slice(0, -1);
    });
  }, []);

  const loadVideoFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsAnalyzing(true);
      setAnalysisStage(lang === 'ar' ? 'جاري قراءة بيانات الفيديو...' : 'Reading video metadata...');
      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setResultName(null);
      setResultSizeMb(null);
      setUndoStack([]);
      setRedoStack([]);
      setTimelineZoom(1);
      setCurrentTime(0);
      setIsPlaying(false);

      const url = URL.createObjectURL(file);
      setVideoFile(file);
      setVideoUrl(url);

      try {
        const meta = await readVideoMetadata(url);
        setVideoMeta(meta);
        setTrimIn(0);
        setTrimOut(meta.duration);

        setAnalysisStage(lang === 'ar' ? 'جاري تحليل الصوت وكشف السكتات...' : 'Analyzing speech & silences...');
        const waveform = await decodeVideoAudio(file, meta.duration, (stage) => {
          if (stage === 'ffmpeg') {
            setAnalysisStage(
              lang === 'ar'
                ? 'استخراج المسار الصوتي بدقة عبر FFmpeg...'
                : 'Extracting audio track via FFmpeg...'
            );
          }
        });

        setAnalysis(waveform);
        const initialSegments = buildSegmentsFromSilence(waveform, silenceSettings, lang);
        setSegments(initialSegments);
        setSelectedSegmentId(initialSegments[0]?.id || null);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذر قراءة هذا الفيديو.'
              : 'Could not load video.'
        );
      } finally {
        setIsAnalyzing(false);
        setAnalysisStage('');
      }
    },
    [lang, silenceSettings]
  );

  // Consume handed-off file from another UniTool page
  useEffect(() => {
    if (initialFile && initialFile !== lastInitialFileRef.current) {
      lastInitialFileRef.current = initialFile;
      void loadVideoFile(initialFile);
      onInitialFileConsumed?.();
    }
  }, [initialFile, loadVideoFile, onInitialFileConsumed]);

  const handleLoadDemoClip = async () => {
    if (isGeneratingDemo || isAnalyzing) return;
    setErrorMsg(null);
    setIsGeneratingDemo(true);
    try {
      const demoFile = await generateSampleSpeakerClip(lang);
      await loadVideoFile(demoFile);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذر إنشاء الفيديو التجريبي'
            : 'Could not create demo clip'
      );
    } finally {
      setIsGeneratingDemo(false);
    }
  };

  // Re-detect segments cleanly when silence detection settings change
  const updateSilenceSettings = useCallback(
    (patch: Partial<SilenceSettings>) => {
      setSilenceSettings((prev) => {
        const next: SilenceSettings = { ...prev, presetId: 'custom', ...patch };
        if (analysis) {
          const rebuilt = buildSegmentsFromSilence(analysis, next, lang);
          setSegments(rebuilt);
          if (rebuilt.length > 0) setSelectedSegmentId(rebuilt[0].id);
        }
        return next;
      });
    },
    [analysis, lang]
  );

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const found = SPEAKER_PRESETS.find((p) => p.id === presetId);
      if (!found) return;
      const nextSilence: SilenceSettings = { presetId: found.id, ...found.silence };
      setSilenceSettings(nextSilence);
      if (typeof found.recommendedPunchZoom === 'boolean') {
        setPolish((prev) => ({ ...prev, punchZoom: found.recommendedPunchZoom! }));
      }
      if (analysis) {
        commitSegments(buildSegmentsFromSilence(analysis, nextSilence, lang));
      }
    },
    [analysis, commitSegments, lang]
  );

  const handleAutoCalibrate = useCallback(() => {
    if (!analysis || !analysis.hasAudio) return;
    const bestDb = estimateOptimalThresholdDb(analysis.rmsDb, analysis.noiseFloorDb);
    updateSilenceSettings({ thresholdDb: bestDb });
  }, [analysis, updateSilenceSettings]);

  const seekTo = useCallback((t: number) => {
    const v = videoRef.current;
    const safe = clamp(round3(t), 0, analysis?.duration || videoMeta.duration || 0);
    setCurrentTime(safe);
    if (v) v.currentTime = safe;
  }, [analysis?.duration, videoMeta.duration]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if (smartPreview) {
        const curSeg = segments.find((s) => v.currentTime >= s.startTime && v.currentTime < s.endTime);
        if (curSeg?.action === 'cut') {
          const nextActive =
            segments.find((s) => s.startTime >= curSeg.endTime && s.action !== 'cut') ||
            segments.find((s) => s.action !== 'cut');
          if (nextActive) v.currentTime = nextActive.startTime;
        }
      }
      void v.play();
    } else {
      v.pause();
    }
  }, [segments, smartPreview]);

  // Smart Preview Real-Time Silence Skipper / Speeder / Muter
  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    const t = v.currentTime;
    setCurrentTime(t);

    if (!smartPreview || segments.length === 0) {
      if (v.playbackRate !== polish.globalSpeed) v.playbackRate = polish.globalSpeed;
      if (v.muted) v.muted = false;
      return;
    }

    const seg = segments.find((s) => t >= s.startTime && t < s.endTime);
    if (!seg) return;

    if (seg.action === 'cut' && !v.paused) {
      const nextKeep = segments.find((s) => s.startTime >= seg.endTime - 0.02 && s.action !== 'cut');
      if (nextKeep) {
        v.currentTime = nextKeep.startTime;
      } else {
        v.pause();
        const firstActive = segments.find((s) => s.action !== 'cut');
        if (firstActive) v.currentTime = firstActive.startTime;
      }
      return;
    }

    v.muted = seg.action === 'mute';
    const targetRate = clamp(seg.speed * polish.globalSpeed, 0.25, 4);
    if (Math.abs(v.playbackRate - targetRate) > 0.05) {
      v.playbackRate = targetRate;
    }
  };

  // Segment mutations
  const handleSplitAt = useCallback(
    (time: number) => {
      if (segments.length === 0) return;
      const next = splitSegmentAtTime(segments, time, lang);
      if (next !== segments) commitSegments(next);
    },
    [segments, lang, commitSegments]
  );

  const handleAdjustBoundary = useCallback((leftId: string, rightId: string, newTime: number) => {
    const snapped = round3(newTime);
    setSegments((prev) =>
      prev.map((seg) => {
        if (seg.id === leftId) return { ...seg, endTime: snapped };
        if (seg.id === rightId) return { ...seg, startTime: snapped };
        return seg;
      })
    );
  }, []);

  const handleUpdateSegment = useCallback(
    (id: string, patch: Partial<ClipSegment>) => {
      commitSegments(
        reindexSegments(segments.map((s) => (s.id === id ? { ...s, ...patch } : s)))
      );
    },
    [segments, commitSegments]
  );

  const handleMergeNext = useCallback(
    (id: string) => {
      commitSegments(mergeWithNextSegment(segments, id));
    },
    [segments, commitSegments]
  );

  const handleBulkSilence = useCallback(
    (action: SegmentStatus) => {
      commitSegments(applyBulkSilenceAction(segments, action, silenceSettings.silenceSpeed));
    },
    [segments, silenceSettings.silenceSpeed, commitSegments]
  );

  const handleSetTrimIn = useCallback(
    (t: number) => {
      const dur = analysis?.duration || videoMeta.duration;
      const safeIn = clamp(round3(t), 0, Math.max(0, trimOut - 0.2));
      setTrimIn(safeIn);
      commitSegments(applyTrimBounds(segments, dur, safeIn, trimOut || dur, lang));
    },
    [analysis?.duration, videoMeta.duration, trimOut, segments, lang, commitSegments]
  );

  const handleSetTrimOut = useCallback(
    (t: number) => {
      const dur = analysis?.duration || videoMeta.duration;
      const safeOut = clamp(round3(t), Math.min(dur, trimIn + 0.2), dur);
      setTrimOut(safeOut);
      commitSegments(applyTrimBounds(segments, dur, trimIn, safeOut, lang));
    },
    [analysis?.duration, videoMeta.duration, trimIn, segments, lang, commitSegments]
  );

  const handleResetTrim = useCallback(() => {
    const dur = analysis?.duration || videoMeta.duration;
    setTrimIn(0);
    setTrimOut(dur);
    if (analysis) {
      commitSegments(buildSegmentsFromSilence(analysis, silenceSettings, lang));
    }
  }, [analysis, videoMeta.duration, silenceSettings, lang, commitSegments]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!videoFile) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSplitAt(currentTime);
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        handleSetTrimIn(currentTime);
      } else if (e.key.toLowerCase() === 'o') {
        e.preventDefault();
        handleSetTrimOut(currentTime);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTime - 0.5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTime + 0.5);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedSegmentId) {
        e.preventDefault();
        const seg = segments.find((s) => s.id === selectedSegmentId);
        if (seg) {
          handleUpdateSegment(seg.id, { action: seg.action === 'cut' ? 'keep' : 'cut' });
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    videoFile,
    togglePlay,
    handleUndo,
    handleRedo,
    handleSplitAt,
    handleSetTrimIn,
    handleSetTrimOut,
    seekTo,
    currentTime,
    selectedSegmentId,
    segments,
    handleUpdateSegment,
  ]);

  const formatStageMessage = (stage: string) => {
    if (stage === 'load') return lang === 'ar' ? 'جاري تشغيل محرك المعالجة...' : 'Loading FFmpeg core...';
    if (stage === 'prepare') return lang === 'ar' ? 'جاري تجهيز ملف الفيديو...' : 'Preparing source video...';
    if (stage === 'zip') return lang === 'ar' ? 'جاري ضغط المقاطع في ملف ZIP...' : 'Packaging clips ZIP...';
    if (stage === 'finalize') return lang === 'ar' ? 'جاري الدمج النهائي...' : 'Merging final output...';
    if (stage.startsWith('segment:')) {
      const part = stage.replace('segment:', '');
      return lang === 'ar' ? `جاري معالجة المقطع ${part}...` : `Processing clip ${part}...`;
    }
    return stage;
  };

  const handleStartExport = async () => {
    if (!videoFile || isExporting) return;
    setErrorMsg(null);
    setIsExporting(true);
    setExportProgress(1);
    setExportStage(formatStageMessage('load'));
    setResultUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await exportEditedVideo(
        videoFile,
        segments,
        { width: videoMeta.width, height: videoMeta.height },
        polish,
        exportOpts,
        analysis?.hasAudio ?? true,
        (pct) => setExportProgress(pct),
        (stg) => setExportStage(formatStageMessage(stg)),
        controller.signal
      );
      const url = URL.createObjectURL(res.blob);
      setResultUrl(url);
      setResultName(res.filename);
      setResultSizeMb((res.blob.size / (1024 * 1024)).toFixed(2));
      setResultIsAudio(res.mimeType.startsWith('audio/'));
    } catch (err) {
      if (!controller.signal.aborted) {
        const msg = err instanceof Error ? err.message : 'Export failed';
        setErrorMsg(
          msg === 'NO_ACTIVE_SEGMENTS'
            ? lang === 'ar'
              ? 'جميع المقاطع محددة للحذف! أبقِ على مقطع واحد على الأقل للتصدير.'
              : 'All segments are marked Cut. Keep at least one segment.'
            : msg
        );
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  const handleExportSingleClip = async (seg: ClipSegment) => {
    if (!videoFile || exportingClipId || isExporting) return;
    setErrorMsg(null);
    setExportingClipId(seg.id);
    try {
      const res = await exportSingleClip(
        videoFile,
        seg,
        { width: videoMeta.width, height: videoMeta.height },
        polish,
        exportOpts.quality,
        exportOpts.resolution,
        analysis?.hasAudio ?? true,
        () => {}
      );
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Clip export failed');
    } finally {
      setExportingClipId(null);
    }
  };

  const handleCancelExport = () => {
    abortRef.current?.abort();
    setIsExporting(false);
    setExportProgress(0);
    setExportStage('');
  };

  // Visual preview filter + zoom transform on the live preview video
  const previewFilterCss = useMemo(() => {
    const found = VISUAL_FILTERS.find((f) => f.id === polish.visualFilter);
    return found?.cssFilter || 'none';
  }, [polish.visualFilter]);

  const previewZoomScale = useMemo(() => {
    if (
      polish.punchZoom &&
      activeSegmentAtCursor?.zoomBoost &&
      activeSegmentAtCursor?.action === 'keep'
    ) {
      return polish.punchZoomAmount;
    }
    return 1;
  }, [polish.punchZoom, polish.punchZoomAmount, activeSegmentAtCursor]);

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-5 lg:p-6 space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept={VIDEO_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void loadVideoFile(f);
          e.target.value = '';
        }}
      />

      {/* Top Header */}
      <div className="rounded-2xl border border-[#2D3139] bg-[#14171C] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#24795e]/15 border border-[#24795e]/40 flex items-center justify-center shrink-0">
            <Scissors size={20} className="text-emerald-400" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#24795e]/15 border border-[#24795e]/30 text-[9px] font-mono text-emerald-300 uppercase mb-1">
              <Sparkles size={10} />
              {lang === 'ar' ? 'استوديو قص السكتات الذكي' : 'SMART SILENCE & VIDEO CUTTER'}
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-white">
              {lang === 'ar'
                ? 'قص الفيديو وحذف السكتات تلقائياً'
                : 'Smart Video & Silence Cutter'}
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {lang === 'ar'
                ? 'اكشف وقص سكتات المتحدثين تلقائياً، أضف زوم قفزي، حسّن الصوت، وأعد التصدير باليوتيوب أو الريلز محلياً 100%'
                : 'Auto-cut speaker silences, shorten pauses, apply jump-cut zoom, clean voice audio, and export locally 100% private'}
            </p>
          </div>
        </div>

        {videoFile && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-2 rounded-lg border border-[#2D3139] bg-[#0F1115] text-gray-300 hover:border-emerald-500/40 disabled:opacity-35"
              title={lang === 'ar' ? 'تراجع (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-2 rounded-lg border border-[#2D3139] bg-[#0F1115] text-gray-300 hover:border-emerald-500/40 disabled:opacity-35"
              title={lang === 'ar' ? 'إعادة (Ctrl+Shift+Z)' : 'Redo'}
            >
              <Redo2 size={14} />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#2D3139] bg-[#0F1115] text-xs font-bold text-gray-200 hover:border-emerald-500/40"
            >
              <RefreshCw size={13} />
              <span>{lang === 'ar' ? 'تغيير الفيديو' : 'Change Video'}</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-[10px] underline">
            {lang === 'ar' ? 'إخفاء' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Initial Empty Upload State */}
      {!videoFile && (
        <div className="space-y-5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) void loadVideoFile(dropped);
            }}
            className="rounded-2xl border-2 border-dashed border-[#2D3139] bg-[#14171C] hover:border-emerald-500/50 transition-colors p-8 sm:p-12 text-center space-y-4"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#24795e]/15 border border-[#24795e]/40 flex items-center justify-center">
              <Upload size={28} className="text-emerald-400" />
            </div>
            <div className="space-y-1.5 max-w-xl mx-auto">
              <h2 className="text-base sm:text-lg font-bold text-white">
                {lang === 'ar'
                  ? 'اسحب فيديو الشرح أو البودكاست هنا أو اختره من جهازك'
                  : 'Drop your talking-head, podcast, or tutorial video here'}
              </h2>
              <p className="text-xs text-gray-400">
                {lang === 'ar'
                  ? 'يدعم MP4, MOV, WebM, MKV, AVI — تحليل فوري للموجات الصوتية واكتشاف السكتات داخل متصفحك بدون رفع.'
                  : 'Supports MP4, MOV, WebM, MKV, AVI — instant waveform analysis & silence removal 100% inside your browser.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2.5 rounded-xl bg-[#24795e] hover:bg-[#1e6750] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Upload size={16} />
                {lang === 'ar' ? 'اختيار ملف فيديو' : 'Choose Video File'}
              </button>

              <button
                type="button"
                disabled={isGeneratingDemo}
                onClick={handleLoadDemoClip}
                className="px-4 py-2.5 rounded-xl border border-[#2D3139] bg-[#0F1115] hover:border-emerald-500/50 text-xs font-bold text-gray-200 inline-flex items-center gap-2 disabled:opacity-50"
              >
                {isGeneratingDemo ? (
                  <Loader2 size={15} className="animate-spin text-emerald-400" />
                ) : (
                  <Wand2 size={15} className="text-emerald-400" />
                )}
                <span>
                  {isGeneratingDemo
                    ? lang === 'ar'
                      ? 'جاري توليد المقطع التجريبي...'
                      : 'Generating demo clip...'
                    : lang === 'ar'
                      ? 'تجربة بمقطع متحدث تجريبي (به سكتات)'
                      : 'Try Instant Demo Speaker Clip'}
                </span>
              </button>
            </div>
          </div>

          {/* Rich Feature Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                titleAr: 'حذف السكتات والتأتأة تلقائياً',
                titleEn: 'Auto Silence & Pause Removal',
                descAr: 'كشف ذكي لمستوى الصوت dB مع معايرة تلقائية لضجيج الغرفة وقوالب يوتيوب وبودكاست.',
                descEn: 'Smart dB RMS detection with automatic room-noise calibration & speaker presets.',
              },
              {
                titleAr: '4 أوضاع لمعالجة السكتة',
                titleEn: '4 Pause Handling Modes',
                descAr: 'احذف السكتة تماماً، قصّرها لوقفة طبيعية (0.2s)، سرّعها 3x، أو اكتم صوتها فقط.',
                descEn: 'Delete pauses, shorten to natural breath, speed up 3x, or mute room noise only.',
              },
              {
                titleAr: 'موجة صوتية تفاعلية دقيقة',
                titleEn: 'Interactive Waveform Timeline',
                descAr: 'تكبير حتى 8x، سحب فواصل المقاطع بالماوس، والقص عند المؤشر بضغطة زر.',
                descEn: 'Up to 8x zoom, drag cut boundaries directly, split at playhead, and trim In/Out.',
              },
              {
                titleAr: 'زوم قفزي أوتوماتيكي (Jump-Cut)',
                titleEn: 'Auto Jump-Cut Punch Zoom',
                descAr: 'تقريب سينمائي خفيف بين كل جملة وأخرى لإخفاء أثر القص وزيادة التفاعل.',
                descEn: 'Subtle alternating punch-zoom between spoken clips to keep viewers engaged.',
              },
              {
                titleAr: 'تنقية صوت المتحدث + فلاتر',
                titleEn: 'Voice Studio & Color Looks',
                descAr: 'إزالة الهمهمة، موازنة مستوى الصوت، وتنعيم حواف القص لمنع أي طقطقة صوتية.',
                descEn: 'De-rumble filter, voice presence boost, loudness normalization & micro-fades.',
              },
              {
                titleAr: 'تغيير المقاس + تصدير متعدد',
                titleEn: '9:16 Reframe & Multi Export',
                descAr: 'حوّل لـ Reels 9:16 بخلفية ضبابية وصدّر فيديو مدموج أو ZIP مقاطع أو صوت MP3/WAV.',
                descEn: 'Reframe to 9:16/1:1/4:5 with blurred background, export MP4, ZIP clips, or MP3/WAV.',
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#2D3139] bg-[#14171C] p-4 space-y-1"
              >
                <div className="text-xs font-bold text-white">
                  {lang === 'ar' ? item.titleAr : item.titleEn}
                </div>
                <div className="text-[11px] text-gray-400 leading-relaxed">
                  {lang === 'ar' ? item.descAr : item.descEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Studio Workspace */}
      {videoFile && videoUrl && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Stage: Video Player + Transport + Waveform Timeline */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            {/* Video Preview Box */}
            <div
              className="relative rounded-2xl border border-[#2D3139] bg-black overflow-hidden aspect-video flex items-center justify-center"
              data-theme-art
            >
              <video
                ref={videoRef}
                src={videoUrl}
                onTimeUpdate={handleTimeUpdate}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onClick={togglePlay}
                playsInline
                className="w-full h-full object-contain transition-transform duration-200 cursor-pointer"
                style={{
                  filter: previewFilterCss,
                  transform: `scale(${previewZoomScale})`,
                }}
              />

              {/* Live Active Segment HUD Pill */}
              {activeSegmentAtCursor && (
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[10px] font-mono font-bold backdrop-blur-md border',
                      activeSegmentAtCursor.action === 'cut'
                        ? 'bg-rose-950/75 border-rose-500/50 text-rose-200'
                        : activeSegmentAtCursor.action === 'mute'
                          ? 'bg-amber-950/75 border-amber-500/50 text-amber-200'
                          : activeSegmentAtCursor.action === 'speed'
                            ? 'bg-sky-950/75 border-sky-500/50 text-sky-200'
                            : 'bg-emerald-950/75 border-emerald-500/50 text-emerald-200'
                    )}
                  >
                    #{activeSegmentAtCursor.index} · {activeSegmentAtCursor.label} (
                    {activeSegmentAtCursor.action.toUpperCase()})
                  </span>

                  <span className="px-2.5 py-1 rounded-full bg-black/70 border border-white/15 text-[10px] font-mono text-white tabular-nums">
                    {lang === 'ar' ? `صافي: ${formatClock(stats.outputDuration)}` : `Out: ${formatClock(stats.outputDuration)}`}
                    {stats.savedPercent > 0 ? ` (-${stats.savedPercent}%)` : ''}
                  </span>
                </div>
              )}

              {/* Loading Overlay while analyzing */}
              {isAnalyzing && (
                <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-white p-4">
                  <Loader2 size={28} className="animate-spin text-emerald-400" />
                  <div className="text-xs font-bold text-center">{analysisStage}</div>
                </div>
              )}
            </div>

            {/* Player Transport & Quick Controls */}
            <div className="rounded-xl border border-[#2D3139] bg-[#14171C] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="px-3 py-1.5 rounded-lg bg-[#24795e] hover:bg-[#1e6750] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                  <span>
                    {isPlaying
                      ? lang === 'ar'
                        ? 'إيقاف'
                        : 'Pause'
                      : lang === 'ar'
                        ? 'معاينة'
                        : 'Preview'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => seekTo(currentTime - 0.5)}
                  className="p-1.5 rounded-lg border border-[#2D3139] bg-[#0F1115] text-gray-300 hover:text-white"
                  title="-0.5s"
                >
                  <ChevronRight size={14} className={lang === 'en' ? 'rotate-180' : ''} />
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(currentTime + 0.5)}
                  className="p-1.5 rounded-lg border border-[#2D3139] bg-[#0F1115] text-gray-300 hover:text-white"
                  title="+0.5s"
                >
                  <ChevronLeft size={14} className={lang === 'en' ? 'rotate-180' : ''} />
                </button>

                {activeSegmentAtCursor && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSegment(activeSegmentAtCursor.id, {
                        action: activeSegmentAtCursor.action === 'cut' ? 'keep' : 'cut',
                      })
                    }
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold',
                      activeSegmentAtCursor.action === 'cut'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                    )}
                  >
                    <Trash2 size={11} />
                    <span>
                      {activeSegmentAtCursor.action === 'cut'
                        ? lang === 'ar'
                          ? 'استعادة المقطع الحالي'
                          : 'Restore Current'
                        : lang === 'ar'
                          ? 'حذف المقطع الحالي'
                          : 'Cut Current'}
                    </span>
                  </button>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-[10px] font-bold text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smartPreview}
                  onChange={(e) => setSmartPreview(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-500"
                />
                <Zap size={12} className="text-emerald-400" />
                <span>
                  {lang === 'ar' ? 'تخطي السكتات تلقائياً بالمعاينة' : 'Smart Skip Silence Preview'}
                </span>
              </label>
            </div>

            {/* Interactive Waveform Timeline */}
            <WaveformTimeline
              analysis={analysis}
              segments={segments}
              currentTime={currentTime}
              selectedSegmentId={selectedSegmentId}
              thresholdDb={silenceSettings.thresholdDb}
              trimIn={trimIn}
              trimOut={trimOut}
              zoom={timelineZoom}
              onZoomChange={setTimelineZoom}
              onSeek={seekTo}
              onSelectSegment={setSelectedSegmentId}
              onAdjustBoundary={handleAdjustBoundary}
              onSplitAt={handleSplitAt}
              lang={lang}
            />
          </div>

          {/* Right Control Deck */}
          <div className="lg:col-span-5 space-y-3 min-w-0">
            {/* 4 Tab Buttons */}
            <div
              role="tablist"
              className="grid grid-cols-4 gap-1 rounded-xl border border-[#2D3139] bg-[#14171C] p-1"
            >
              {(
                [
                  ['silence', Activity, lang === 'ar' ? 'السكتات' : 'Silence'],
                  ['segments', Film, lang === 'ar' ? 'المقاطع' : 'Clips'],
                  ['polish', Sliders, lang === 'ar' ? 'التحسين' : 'Polish'],
                  ['export', Download, lang === 'ar' ? 'تصدير' : 'Export'],
                ] as Array<[CutterTab, typeof Activity, string]>
              ).map(([tabId, Icon, lbl]) => (
                <button
                  key={tabId}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tabId}
                  onClick={() => setActiveTab(tabId)}
                  className={cn(
                    'flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[10px] font-bold transition-all',
                    activeTab === tabId
                      ? 'bg-[#24795e] text-white'
                      : 'text-gray-400 hover:text-white'
                  )}
                >
                  <Icon size={12} />
                  <span className="truncate">{lbl}</span>
                </button>
              ))}
            </div>

            {activeTab === 'silence' && (
              <SilencePanel
                lang={lang}
                settings={silenceSettings}
                duration={analysis?.duration || videoMeta.duration}
                hasAudio={analysis?.hasAudio ?? false}
                noiseFloorDb={analysis?.noiseFloorDb ?? -55}
                currentTime={currentTime}
                trimIn={trimIn}
                trimOut={trimOut}
                onUpdateSettings={updateSilenceSettings}
                onApplyPreset={handleApplyPreset}
                onAutoCalibrate={handleAutoCalibrate}
                onSplitEqual={(n) => {
                  const dur = analysis?.duration || videoMeta.duration;
                  if (dur > 0) commitSegments(splitEqualSegments(dur, n, lang));
                }}
                onSplitInterval={(sec) => {
                  const dur = analysis?.duration || videoMeta.duration;
                  if (dur > 0) commitSegments(splitByInterval(dur, sec, lang));
                }}
                onSetTrimIn={handleSetTrimIn}
                onSetTrimOut={handleSetTrimOut}
                onResetTrim={handleResetTrim}
              />
            )}

            {activeTab === 'segments' && (
              <SegmentsList
                lang={lang}
                segments={segments}
                selectedSegmentId={selectedSegmentId}
                globalSpeed={polish.globalSpeed}
                exportingClipId={exportingClipId}
                onSelectAndPlay={(seg) => {
                  setSelectedSegmentId(seg.id);
                  seekTo(seg.startTime);
                  const v = videoRef.current;
                  if (v && v.paused) void v.play();
                }}
                onUpdateSegment={handleUpdateSegment}
                onMergeNext={handleMergeNext}
                onBulkSilenceAction={handleBulkSilence}
                onExportSingleClip={handleExportSingleClip}
              />
            )}

            {activeTab === 'polish' && (
              <PolishPanel
                lang={lang}
                polish={polish}
                onUpdate={(patch) => setPolish((prev) => ({ ...prev, ...patch }))}
              />
            )}

            {activeTab === 'export' && (
              <ExportPanel
                lang={lang}
                exportOpts={exportOpts}
                polish={polish}
                stats={stats}
                hasAudio={analysis?.hasAudio ?? false}
                isExporting={isExporting}
                progress={exportProgress}
                stageLabel={exportStage}
                resultUrl={resultUrl}
                resultName={resultName}
                resultSizeMb={resultSizeMb}
                resultIsAudio={resultIsAudio}
                onUpdateExport={(patch) => setExportOpts((prev) => ({ ...prev, ...patch }))}
                onStartExport={handleStartExport}
                onCancelExport={handleCancelExport}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
