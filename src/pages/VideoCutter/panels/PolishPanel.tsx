import { Gauge, Maximize2, Mic2, Palette, Sparkles, ZoomIn } from 'lucide-react';
import { ASPECT_RATIOS, GLOBAL_SPEEDS, VISUAL_FILTERS } from '../presets';
import type { PolishSettings, ReframeMode } from '../types';
import { cn } from '../../../lib/utils';

interface PolishPanelProps {
  lang: 'ar' | 'en';
  polish: PolishSettings;
  onUpdate: (patch: Partial<PolishSettings>) => void;
}

export function PolishPanel({ lang, polish, onUpdate }: PolishPanelProps) {
  return (
    <div className="space-y-4">
      {/* 1. Jump-Cut Punch Zoom & Global Speed */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3.5 space-y-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
          <ZoomIn size={13} className="text-emerald-400" />
          <span>{lang === 'ar' ? 'إيقاع المونتاج والزوم التلقائي' : 'Dynamic Cuts & Pacing'}</span>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-[#2D3139] bg-[#0F1115] px-3 py-2 cursor-pointer">
          <div>
            <div className="text-[11px] font-bold text-white">
              {lang === 'ar' ? 'زوم قفزي تلقائي (Jump-Cut Punch Zoom)' : 'Auto Jump-Cut Punch Zoom'}
            </div>
            <div className="text-[9px] text-gray-400">
              {lang === 'ar'
                ? 'تقريب ذكي خفيف على جملة بعد جملة لكسر الرتابة في اليوتيوب والريلز'
                : 'Alternates subtle camera punch-in on every other spoken clip'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={polish.punchZoom}
            onChange={(e) => onUpdate({ punchZoom: e.target.checked })}
            className="w-4 h-4 accent-emerald-500"
          />
        </label>

        {polish.punchZoom && (
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-gray-300">{lang === 'ar' ? 'مقدار التقريب' : 'Zoom Strength'}</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {Math.round((polish.punchZoomAmount - 1) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={1.04}
              max={1.2}
              step={0.02}
              value={polish.punchZoomAmount}
              onChange={(e) => onUpdate({ punchZoomAmount: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
          </div>
        )}

        <div>
          <div className="flex items-center gap-1.5 text-[10px] text-gray-300 mb-1.5">
            <Gauge size={11} className="text-emerald-400" />
            <span>{lang === 'ar' ? 'السرعة العامة للفيديو' : 'Overall Speech Pace'}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {GLOBAL_SPEEDS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onUpdate({ globalSpeed: spd })}
                className={cn(
                  'px-2.5 py-1 rounded-lg border text-[10px] font-mono font-bold transition-all',
                  polish.globalSpeed === spd
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2D3139] bg-[#0F1115] text-gray-400 hover:text-white'
                )}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Speaker Audio Studio Polish */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
          <Mic2 size={13} className="text-emerald-400" />
          <span>{lang === 'ar' ? 'تحسين صوت المتحدث وتنعيم القص' : 'Voice Studio & Smooth Cuts'}</span>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-[#2D3139] bg-[#0F1115] px-3 py-2 cursor-pointer">
          <div>
            <div className="text-[10px] font-bold text-white">
              {lang === 'ar' ? 'عزل ضجيج الخلفية المنخفض (De-rumble)' : 'Clean Low-End Rumble & Hiss'}
            </div>
            <div className="text-[8px] text-gray-400">
              {lang === 'ar' ? 'فلتر High-pass 85Hz لإزالة همهمة التكييف والمايك' : 'High-pass 85Hz filter for cleaner speech'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={polish.voiceCleanup}
            onChange={(e) => onUpdate({ voiceCleanup: e.target.checked })}
            className="w-4 h-4 accent-emerald-500"
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-[#2D3139] bg-[#0F1115] px-3 py-2 cursor-pointer">
          <div>
            <div className="text-[10px] font-bold text-white">
              {lang === 'ar' ? 'إبراز وضوح الصوت (Voice Clarity EQ)' : 'Podcast Voice Presence Boost'}
            </div>
            <div className="text-[8px] text-gray-400">
              {lang === 'ar' ? 'توضيح مخارج الحروف وتخفيف التضخيم الزائد' : 'Boosts vocal clarity and cuts muddiness'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={polish.voiceClarity}
            onChange={(e) => onUpdate({ voiceClarity: e.target.checked })}
            className="w-4 h-4 accent-emerald-500"
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-[#2D3139] bg-[#0F1115] px-3 py-2 cursor-pointer">
          <div>
            <div className="text-[10px] font-bold text-white">
              {lang === 'ar' ? 'موازنة مستوى الصوت تلقائياً (Normalize)' : 'Auto Loudness Normalization'}
            </div>
            <div className="text-[8px] text-gray-400">
              {lang === 'ar' ? 'رفع الصوت المنخفض ليكون بمستوى موحد طوال الفيديو' : 'Keeps speaker volume balanced across cuts'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={polish.normalizeAudio}
            onChange={(e) => onUpdate({ normalizeAudio: e.target.checked })}
            className="w-4 h-4 accent-emerald-500"
          />
        </label>

        <div>
          <div className="flex justify-between text-[10px] mb-1">
            <span className="text-gray-300">
              {lang === 'ar' ? 'تنعيم حواف القص لمنع الطقطقة (Micro-fade)' : 'Cut Boundary Micro-Fade'}
            </span>
            <span className="font-mono text-emerald-400 tabular-nums">{polish.audioFadeMs} ms</span>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            step={5}
            value={polish.audioFadeMs}
            onChange={(e) => onUpdate({ audioFadeMs: Number(e.target.value) })}
            className="w-full accent-emerald-500"
          />
        </div>
      </div>

      {/* 3. Aspect Ratio Reframe & Color Looks */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3.5 space-y-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
          <Maximize2 size={13} className="text-emerald-400" />
          <span>{lang === 'ar' ? 'تغيير المقاس للسوشيال ميديا' : 'Social Media Aspect Reframe'}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {ASPECT_RATIOS.map((ar) => (
            <button
              key={ar.id}
              type="button"
              onClick={() => onUpdate({ aspectRatio: ar.id })}
              className={cn(
                'px-2.5 py-2 rounded-lg border text-[10px] font-bold text-start transition-all',
                polish.aspectRatio === ar.id
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#2D3139] bg-[#0F1115] text-gray-300 hover:border-emerald-500/40'
              )}
            >
              {lang === 'ar' ? ar.labelAr : ar.labelEn}
            </button>
          ))}
        </div>

        {polish.aspectRatio !== 'original' && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(
              [
                ['blur', lang === 'ar' ? 'خلفية ضبابية ذكية' : 'Blurred BG'],
                ['crop', lang === 'ar' ? 'ملء الشاشة (قص)' : 'Fill Crop'],
                ['pad', lang === 'ar' ? 'إطار أسود' : 'Black Bars'],
              ] as Array<[ReframeMode, string]>
            ).map(([mode, lbl]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdate({ reframeMode: mode })}
                className={cn(
                  'px-2.5 py-1 rounded border text-[9px] font-bold',
                  polish.reframeMode === mode
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2D3139] bg-[#0F1115] text-gray-400 hover:text-white'
                )}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-[#2D3139]/60">
          <div className="flex items-center gap-1.5 text-[10px] text-gray-300 mb-1.5">
            <Palette size={11} className="text-emerald-400" />
            <span>{lang === 'ar' ? 'فلاتر الألوان والإضاءة' : 'Visual Color Looks'}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {VISUAL_FILTERS.map((vf) => (
              <button
                key={vf.id}
                type="button"
                onClick={() => onUpdate({ visualFilter: vf.id })}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-bold transition-all',
                  polish.visualFilter === vf.id
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2D3139] bg-[#0F1115] text-gray-400 hover:text-white'
                )}
              >
                <Sparkles size={10} />
                {lang === 'ar' ? vf.labelAr : vf.labelEn}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
