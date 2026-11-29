import type {
  AspectRatioSpec,
  ExportSettings,
  PolishSettings,
  SilenceSettings,
  SpeakerPreset,
  VisualFilterSpec,
} from './types';

export const SPEAKER_PRESETS: SpeakerPreset[] = [
  {
    id: 'youtube',
    labelAr: 'يوتيوب سريع',
    labelEn: 'YouTube Jump-Cut',
    descAr: 'حذف السكتات بحدة لإيقاع مشدود',
    descEn: 'Tight jump-cuts with crisp pacing',
    silence: {
      thresholdDb: -33,
      minSilenceSec: 0.28,
      paddingBeforeSec: 0.08,
      paddingAfterSec: 0.1,
      minSpeechSec: 0.18,
      silenceMode: 'cut',
      shortenToSec: 0.22,
      silenceSpeed: 3,
    },
  },
  {
    id: 'podcast',
    labelAr: 'بودكاست طبيعي',
    labelEn: 'Natural Podcast',
    descAr: 'تقليص السكتات الطويلة إلى وقفة طبيعية',
    descEn: 'Shortens long gaps into natural breaths',
    silence: {
      thresholdDb: -37,
      minSilenceSec: 0.55,
      paddingBeforeSec: 0.14,
      paddingAfterSec: 0.18,
      minSpeechSec: 0.22,
      silenceMode: 'shorten',
      shortenToSec: 0.24,
      silenceSpeed: 2,
    },
  },
  {
    id: 'reels',
    labelAr: 'ريلز وشورتس',
    labelEn: 'Reels & Shorts',
    descAr: 'إزالة فورية للتوقفات مع زوم حركي',
    descEn: 'Ultra-punchy cuts + alternating zoom',
    recommendedPunchZoom: true,
    silence: {
      thresholdDb: -30,
      minSilenceSec: 0.2,
      paddingBeforeSec: 0.06,
      paddingAfterSec: 0.07,
      minSpeechSec: 0.15,
      silenceMode: 'cut',
      shortenToSec: 0.15,
      silenceSpeed: 3,
    },
  },
  {
    id: 'lecture',
    labelAr: 'شروحات ومحاضرات',
    labelEn: 'Course & Demo',
    descAr: 'تسريع وقت السكوت 3x بدل حذفه',
    descEn: 'Speeds up silent demos 3x instead of dropping',
    silence: {
      thresholdDb: -36,
      minSilenceSec: 0.5,
      paddingBeforeSec: 0.12,
      paddingAfterSec: 0.14,
      minSpeechSec: 0.2,
      silenceMode: 'speedup',
      shortenToSec: 0.25,
      silenceSpeed: 3,
    },
  },
  {
    id: 'cleanGate',
    labelAr: 'كتم السكتات فقط',
    labelEn: 'Silence Noise Gate',
    descAr: 'كتم الأنفاس والضوضاء دون تغيير مدة الفيديو',
    descEn: 'Mutes pause noise while keeping exact timing',
    silence: {
      thresholdDb: -35,
      minSilenceSec: 0.35,
      paddingBeforeSec: 0.1,
      paddingAfterSec: 0.12,
      minSpeechSec: 0.18,
      silenceMode: 'mute',
      shortenToSec: 0.22,
      silenceSpeed: 2,
    },
  },
];

export const DEFAULT_SILENCE_SETTINGS: SilenceSettings = {
  presetId: 'youtube',
  ...SPEAKER_PRESETS[0].silence,
};

export const DEFAULT_POLISH_SETTINGS: PolishSettings = {
  punchZoom: false,
  punchZoomAmount: 1.08,
  audioFadeMs: 25,
  voiceCleanup: false,
  voiceClarity: false,
  normalizeAudio: true,
  globalSpeed: 1,
  aspectRatio: 'original',
  reframeMode: 'blur',
  visualFilter: 'none',
};

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  mode: 'merged',
  quality: 'balanced',
  resolution: 'source',
  fastCopy: false,
};

export const VISUAL_FILTERS: VisualFilterSpec[] = [
  {
    id: 'none',
    labelAr: 'أصلي',
    labelEn: 'Original',
    ffmpegFilter: '',
    cssFilter: 'none',
  },
  {
    id: 'studio',
    labelAr: 'استوديو دافئ',
    labelEn: 'Warm Studio',
    ffmpegFilter: 'eq=contrast=1.06:brightness=0.02:saturation=1.12',
    cssFilter: 'contrast(1.06) brightness(1.03) saturate(1.12)',
  },
  {
    id: 'daylight',
    labelAr: 'نهاري واضح',
    labelEn: 'Crisp Daylight',
    ffmpegFilter: 'eq=contrast=1.08:brightness=0.04:saturation=1.08',
    cssFilter: 'contrast(1.08) brightness(1.05) saturate(1.08)',
  },
  {
    id: 'contrast',
    labelAr: 'تباين سينمائي',
    labelEn: 'Cinematic',
    ffmpegFilter: 'eq=contrast=1.2:saturation=1.15',
    cssFilter: 'contrast(1.2) saturate(1.15)',
  },
  {
    id: 'bw',
    labelAr: 'أبيض وأسود',
    labelEn: 'B&W',
    ffmpegFilter: 'hue=s=0,eq=contrast=1.14',
    cssFilter: 'grayscale(1) contrast(1.14)',
  },
];

export const ASPECT_RATIOS: AspectRatioSpec[] = [
  { id: 'original', labelAr: 'الأصلي', labelEn: 'Original', ratio: null },
  { id: '16:9', labelAr: '16:9 يوتيوب', labelEn: '16:9 YouTube', ratio: 16 / 9 },
  { id: '9:16', labelAr: '9:16 ريلز', labelEn: '9:16 Reels', ratio: 9 / 16 },
  { id: '1:1', labelAr: '1:1 مربع', labelEn: '1:1 Square', ratio: 1 },
  { id: '4:5', labelAr: '4:5 إنستغرام', labelEn: '4:5 Portrait', ratio: 4 / 5 },
];

export const GLOBAL_SPEEDS = [0.75, 1, 1.15, 1.25, 1.5, 2];
export const SILENCE_SPEEDS = [2, 3, 4];

export const QUALITY_PROFILES = {
  fast: { crf: '28', preset: 'ultrafast', labelAr: 'سريع', labelEn: 'Fast' },
  balanced: { crf: '23', preset: 'veryfast', labelAr: 'متوازن', labelEn: 'Balanced' },
  high: { crf: '18', preset: 'fast', labelAr: 'جودة عالية', labelEn: 'High' },
} as const;
