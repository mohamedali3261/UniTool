import { useState } from 'react';
import {
  Activity,
  Cpu,
  FastForward,
  Scissors,
  Sparkles,
  Timer,
  Trash2,
  VolumeX,
} from 'lucide-react';
import { SPEAKER_PRESETS } from '../presets';
import { formatClock } from '../audioAnalysis';
import type { SilenceActionMode, SilenceSettings } from '../types';
import { cn } from '../../../lib/utils';

interface SilencePanelProps {
  lang: 'ar' | 'en';
  settings: SilenceSettings;
  duration: number;
  hasAudio: boolean;
  noiseFloorDb: number;
  currentTime: number;
  trimIn: number;
  trimOut: number;
  onUpdateSettings: (patch: Partial<SilenceSettings>) => void;
  onApplyPreset: (presetId: string) => void;
  onAutoCalibrate: () => void;
  onSplitEqual: (count: number) => void;
  onSplitInterval: (sec: number) => void;
  onSetTrimIn: (t: number) => void;
  onSetTrimOut: (t: number) => void;
  onResetTrim: () => void;
}

export function SilencePanel({
  lang,
  settings,
  duration,
  hasAudio,
  noiseFloorDb,
  currentTime,
  trimIn,
  trimOut,
  onUpdateSettings,
  onApplyPreset,
  onAutoCalibrate,
  onSplitEqual,
  onSplitInterval,
  onSetTrimIn,
  onSetTrimOut,
  onResetTrim,
}: SilencePanelProps) {
  const [equalParts, setEqualParts] = useState(4);
  const [intervalSec, setIntervalSec] = useState(15);

  const silenceModes: Array<{
    id: SilenceActionMode;
    labelAr: string;
    labelEn: string;
    icon: typeof Trash2;
  }> = [
    { id: 'cut', labelAr: 'حذف تام', labelEn: 'Cut out', icon: Trash2 },
    { id: 'shorten', labelAr: 'تقصير طبيعي', labelEn: 'Shorten', icon: Timer },
    { id: 'speedup', labelAr: 'تسريع', labelEn: 'Speed up', icon: FastForward },
    { id: 'mute', labelAr: 'كتم الصوت', labelEn: 'Mute only', icon: VolumeX },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Smart Speaker Presets */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
            <Sparkles size={13} className="text-emerald-400" />
            <span>{lang === 'ar' ? 'قوالب قص السكتات الجاهزة' : 'Smart Speaker Presets'}</span>
          </div>
          {hasAudio && (
            <button
              type="button"
              onClick={onAutoCalibrate}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-[9px] font-bold text-emerald-300 hover:bg-emerald-500/20"
              title={
                lang === 'ar'
                  ? 'ضبط الحساسية تلقائياً بناءً على مستوى ضوضاء الخلفية'
                  : 'Auto-calibrate threshold from room noise floor'
              }
            >
              <Cpu size={11} />
              {lang === 'ar' ? 'معايرة ذكية' : 'Auto Calibrate'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {SPEAKER_PRESETS.map((preset) => {
            const active = settings.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={cn(
                  'text-start px-2.5 py-2 rounded-lg border transition-all',
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 text-white'
                    : 'border-[#2D3139] bg-[#0F1115] text-gray-300 hover:border-emerald-500/40'
                )}
              >
                <div className="text-[10px] font-bold truncate">
                  {lang === 'ar' ? preset.labelAr : preset.labelEn}
                </div>
                <div className="text-[8px] font-mono text-gray-400 truncate mt-0.5">
                  {lang === 'ar' ? preset.descAr : preset.descEn}
                </div>
              </button>
            );
          })}
        </div>

        {hasAudio && (
          <div className="text-[9px] font-mono text-gray-400 flex items-center justify-between pt-1 border-t border-[#2D3139]/60">
            <span>{lang === 'ar' ? 'ضجيج الغرفة المكتشف:' : 'Detected noise floor:'}</span>
            <span className="text-emerald-400 tabular-nums">{noiseFloorDb.toFixed(1)} dB</span>
          </div>
        )}
      </div>

      {/* 2. Silence Behavior & Detection Sensitivity */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3.5 space-y-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
          <Activity size={13} className="text-emerald-400" />
          <span>{lang === 'ar' ? 'التحكم في السكتات والتنفس' : 'Silence & Breath Detection'}</span>
        </div>

        {/* Silence Mode Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {silenceModes.map((m) => {
            const Icon = m.icon;
            const active = settings.silenceMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateSettings({ silenceMode: m.id })}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg border text-[10px] font-bold transition-all',
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2D3139] bg-[#0F1115] text-gray-400 hover:text-white'
                )}
              >
                <Icon size={13} />
                <span>{lang === 'ar' ? m.labelAr : m.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Sliders */}
        <div className="space-y-3 pt-1">
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-gray-300">
                {lang === 'ar' ? 'عتبة السكتة (حساسية المايك)' : 'Silence Threshold'}
              </span>
              <span className="font-mono text-emerald-400 tabular-nums">{settings.thresholdDb} dB</span>
            </div>
            <input
              type="range"
              min={-55}
              max={-18}
              step={1}
              value={settings.thresholdDb}
              onChange={(e) => onUpdateSettings({ thresholdDb: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
            <div className="flex justify-between text-[8px] font-mono text-gray-500">
              <span>{lang === 'ar' ? 'هادئ جداً (-55)' : 'Quiet room (-55)'}</span>
              <span>{lang === 'ar' ? 'ضجيج أعلى (-18)' : 'Noisy (-18)'}</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-gray-300">
                {lang === 'ar' ? 'أقل مدة للسكتة قبل قصها' : 'Min Silence Duration'}
              </span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {settings.minSilenceSec.toFixed(2)}s
              </span>
            </div>
            <input
              type="range"
              min={0.15}
              max={2.5}
              step={0.05}
              value={settings.minSilenceSec}
              onChange={(e) => onUpdateSettings({ minSilenceSec: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="text-gray-300">
                  {lang === 'ar' ? 'قبل الكلام' : 'Pre-speech'}
                </span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {Math.round(settings.paddingBeforeSec * 1000)}ms
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.45}
                step={0.02}
                value={settings.paddingBeforeSec}
                onChange={(e) => onUpdateSettings({ paddingBeforeSec: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="text-gray-300">
                  {lang === 'ar' ? 'بعد الكلام' : 'Post-speech'}
                </span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {Math.round(settings.paddingAfterSec * 1000)}ms
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.02}
                value={settings.paddingAfterSec}
                onChange={(e) => onUpdateSettings({ paddingAfterSec: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>

          {settings.silenceMode === 'shorten' && (
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="text-gray-300">
                  {lang === 'ar' ? 'الإبقاء على وقفة طبيعية بطول' : 'Keep natural pause'}
                </span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {settings.shortenToSec.toFixed(2)}s
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.65}
                step={0.05}
                value={settings.shortenToSec}
                onChange={(e) => onUpdateSettings({ shortenToSec: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>
          )}

          {settings.silenceMode === 'speedup' && (
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span className="text-gray-300">
                  {lang === 'ar' ? 'سرعة السكتات' : 'Silence Playback Speed'}
                </span>
                <span className="font-mono text-sky-400 tabular-nums">{settings.silenceSpeed}x</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={6}
                step={0.5}
                value={settings.silenceSpeed}
                onChange={(e) => onUpdateSettings({ silenceSpeed: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* 3. Manual Trim & Batch Split Tools */}
      <div className="rounded-xl border border-[#2D3139] bg-[#14171C] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-white">
            <Scissors size={13} className="text-emerald-400" />
            <span>{lang === 'ar' ? 'القص اليدوي والتجزئة السريعة' : 'Manual Trim & Batch Split'}</span>
          </div>
          {(trimIn > 0.05 || (duration > 0 && trimOut < duration - 0.05)) && (
            <button
              type="button"
              onClick={onResetTrim}
              className="text-[9px] font-mono text-amber-400 hover:underline"
            >
              {lang === 'ar' ? 'إلغاء تحديد البداية/النهاية' : 'Reset In/Out'}
            </button>
          )}
        </div>

        {/* In / Out Trim Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={duration <= 0}
            onClick={() => onSetTrimIn(currentTime)}
            className="px-2.5 py-2 rounded-lg border border-[#2D3139] bg-[#0F1115] text-[10px] text-gray-200 hover:border-emerald-500/50 disabled:opacity-40 flex items-center justify-between"
          >
            <span>{lang === 'ar' ? 'تعيين البداية (I)' : 'Set In (I)'}</span>
            <span className="font-mono text-emerald-400 tabular-nums">{formatClock(trimIn, true)}</span>
          </button>

          <button
            type="button"
            disabled={duration <= 0}
            onClick={() => onSetTrimOut(currentTime)}
            className="px-2.5 py-2 rounded-lg border border-[#2D3139] bg-[#0F1115] text-[10px] text-gray-200 hover:border-rose-500/50 disabled:opacity-40 flex items-center justify-between"
          >
            <span>{lang === 'ar' ? 'تعيين النهاية (O)' : 'Set Out (O)'}</span>
            <span className="font-mono text-rose-400 tabular-nums">{formatClock(trimOut, true)}</span>
          </button>
        </div>

        {/* Split Equal Parts & Split Every X sec */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#2D3139] bg-[#0F1115] p-1.5">
            <input
              type="number"
              min={2}
              max={40}
              value={equalParts}
              onChange={(e) => setEqualParts(Math.max(2, Math.min(40, Number(e.target.value) || 2)))}
              className="w-12 bg-transparent text-center font-mono text-[11px] text-white outline-none"
            />
            <button
              type="button"
              disabled={duration <= 0}
              onClick={() => onSplitEqual(equalParts)}
              className="flex-1 py-1.5 px-2 rounded bg-[#1A1D23] border border-[#2D3139] text-[10px] font-bold text-gray-200 hover:border-emerald-500/50 disabled:opacity-40"
            >
              {lang === 'ar' ? 'تجزئة لأجزاء متساوية' : 'Equal parts'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-[#2D3139] bg-[#0F1115] p-1.5">
            <input
              type="number"
              min={1}
              max={300}
              value={intervalSec}
              onChange={(e) => setIntervalSec(Math.max(1, Math.min(300, Number(e.target.value) || 10)))}
              className="w-12 bg-transparent text-center font-mono text-[11px] text-white outline-none"
            />
            <button
              type="button"
              disabled={duration <= 0}
              onClick={() => onSplitInterval(intervalSec)}
              className="flex-1 py-1.5 px-2 rounded bg-[#1A1D23] border border-[#2D3139] text-[10px] font-bold text-gray-200 hover:border-emerald-500/50 disabled:opacity-40"
            >
              {lang === 'ar' ? 'قص كل (ثانية)' : 'Every (sec)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
