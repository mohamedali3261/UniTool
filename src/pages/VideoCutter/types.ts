export type SilenceActionMode = 'cut' | 'shorten' | 'speedup' | 'mute';
export type SegmentStatus = 'keep' | 'cut' | 'mute' | 'speed';
export type SegmentKind = 'speech' | 'silence' | 'manual';

export type AspectRatioOption = 'original' | '16:9' | '9:16' | '1:1' | '4:5';
export type ReframeMode = 'blur' | 'crop' | 'pad';
export type VisualFilterId = 'none' | 'studio' | 'daylight' | 'contrast' | 'bw';

export type ExportMode = 'merged' | 'zip' | 'audio-mp3' | 'audio-wav';
export type ExportQuality = 'fast' | 'balanced' | 'high';
export type ExportResolution = 'source' | '1080' | '720' | '480';

export type SidebarTab = 'silence' | 'segments' | 'polish' | 'export';
export type MobileTab = 'stage' | 'segments' | 'controls';
export type SegmentFilter = 'all' | 'keep' | 'cut' | 'highlight';

export interface ClipSegment {
  id: string;
  index: number;
  label: string;
  startTime: number;
  endTime: number;
  kind: SegmentKind;
  action: SegmentStatus;
  speed: number;
  zoomBoost: boolean;
  chapterTitle?: string;
  isHighlight?: boolean;
  avgDb?: number;
}

export interface SilenceSettings {
  presetId: string;
  thresholdDb: number;
  minSilenceSec: number;
  paddingBeforeSec: number;
  paddingAfterSec: number;
  minSpeechSec: number;
  silenceMode: SilenceActionMode;
  shortenToSec: number;
  silenceSpeed: number;
}

export interface PolishSettings {
  punchZoom: boolean;
  punchZoomAmount: number;
  audioFadeMs: number;
  voiceCleanup: boolean;
  voiceClarity: boolean;
  normalizeAudio: boolean;
  globalSpeed: number;
  aspectRatio: AspectRatioOption;
  reframeMode: ReframeMode;
  visualFilter: VisualFilterId;
}

export interface ExportSettings {
  mode: ExportMode;
  quality: ExportQuality;
  resolution: ExportResolution;
  fastCopy: boolean;
}

export interface WaveformAnalysis {
  duration: number;
  sampleRate: number;
  frameSec: number;
  rms: number[];
  rmsDb: number[];
  peaks: number[];
  noiseFloorDb: number;
  hasAudio: boolean;
}

export interface TimelineStats {
  originalDuration: number;
  outputDuration: number;
  removedDuration: number;
  savedPercent: number;
  keptCount: number;
  cutCount: number;
  muteCount: number;
  speedCount: number;
  silenceCount: number;
}

export interface SpeakerPreset {
  id: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  silence: Omit<SilenceSettings, 'presetId'>;
  recommendedPunchZoom?: boolean;
}

export interface VisualFilterSpec {
  id: VisualFilterId;
  labelAr: string;
  labelEn: string;
  ffmpegFilter: string;
  cssFilter: string;
}

export interface AspectRatioSpec {
  id: AspectRatioOption;
  labelAr: string;
  labelEn: string;
  ratio: number | null;
}
