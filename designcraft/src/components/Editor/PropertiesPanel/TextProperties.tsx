import React from 'react';
import { ActiveObjectProperties } from '../../../types';
import { POPULAR_FONTS } from '../../../data/presets';
import { ColorPickerPopover } from '../../Common/ColorPickerPopover';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Type,
  Minus,
  Plus,
  Palette,
  Shuffle,
  MoreHorizontal,
  Blend
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';

interface TextPropertiesProps {
  properties: ActiveObjectProperties;
  onUpdate: (key: string, value: any) => void;
  onResetFormatting?: () => void;
}

/* Flat Figma-style inspector section with thin divider & monochrome icon */
const PropCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}> = ({ icon, title, trailing, children }) => (
  <section className="dc-inspector-section space-y-2 pb-2.5 border-b border-[var(--fg-border,#3e3e3e)]">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="shrink-0 text-[var(--fg-muted,#b3b3b3)] flex items-center justify-center">
          {icon}
        </span>
        <h4 className="text-[11px] font-semibold text-[var(--fg-ink,#ffffff)] truncate">
          {title}
        </h4>
      </div>
      {trailing}
    </div>
    <div className="space-y-2">{children}</div>
  </section>
);

const SliderRow: React.FC<{
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  value_: number;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, value_, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[10.5px] text-[var(--fg-muted,#b3b3b3)] font-medium">
      <span>{label}</span>
      <span className="font-mono text-[var(--fg-accent-ink,#85ccac)]">{value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value_}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-[#24795e] cursor-pointer h-1.5 bg-[var(--fg-subtle,#383838)] rounded-lg"
    />
  </div>
);

export const TextProperties: React.FC<TextPropertiesProps> = ({ properties, onUpdate, onResetFormatting }) => {
  const { t, lang } = useDcLang();
  const currentFontSize = properties.fontSize || 40;
  const isBold =
    properties.fontWeight === 'bold' ||
    properties.fontWeight === 700 ||
    properties.fontWeight === 800 ||
    properties.fontWeight === 900;
  const isItalic = properties.fontStyle === 'italic';
  const isUnderline = !!properties.underline;
  const isLinethrough = !!properties.linethrough;

  const GRADIENTS = [
    { label: t.tpGold, stops: ['#FDE68A', '#F59E0B', '#D97706'] },
    { label: t.tpNeon, stops: ['#85CCAC', '#438C6F', '#24795E'] },
    { label: t.tpSunset, stops: ['#F87171', '#FB923C', '#FBBF24'] },
    { label: t.tpEmerald, stops: ['#34D399', '#10B981', '#047857'] },
    { label: t.tpSilver, stops: ['#FFFFFF', '#CBD5E1', '#64748B'] },
    { label: t.tpMaroon, stops: ['#F43F5E', '#BE123C', '#881337'] }
  ];

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5 pb-2.5 border-b border-[var(--fg-border,#3e3e3e)]">
        <label className="block text-[11px] font-semibold text-[var(--fg-ink,#ffffff)]">
          {lang === 'ar' ? 'محتوى النص' : 'Text content'}
          <textarea
            aria-label={lang === 'ar' ? 'محتوى النص' : 'Text content'}
            value={properties.text ?? ''}
            onChange={(e) => onUpdate('text', e.target.value)}
            rows={2}
            dir="auto"
            className="mt-1 w-full resize-y rounded-md border border-[var(--fg-border,#3e3e3e)] bg-[var(--fg-subtle,#383838)] p-1.5 text-xs text-[var(--fg-ink,#ffffff)]"
          />
        </label>
        <p className="text-[10px] leading-relaxed text-[var(--fg-muted,#b3b3b3)]">
          {lang === 'ar'
            ? 'اكتب داخل الصندوق أو انقر النص مرتين على اللوحة. حذف المحتوى لا يضيف نصًا افتراضيًا.'
            : 'Type in this box or double-click text on the canvas. Clearing content does not insert placeholder text.'}
        </p>
        {onResetFormatting && (
          <button
            type="button"
            onClick={onResetFormatting}
            className="w-full rounded-md border border-[#438c6f]/50 bg-[#24795e]/15 hover:bg-[#24795e]/25 px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-accent-ink,#85ccac)] transition"
          >
            {lang === 'ar' ? 'إزالة التنسيق مع الاحتفاظ بالنص' : 'Clear formatting, keep text'}
          </button>
        )}
      </div>

      {/* 1. Font family */}
      <PropCard
        title={t.tpFontFamily}
        icon={<Type className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <select
          value={properties.fontFamily || 'Cairo'}
          onChange={(e) => onUpdate('fontFamily', e.target.value)}
          className="w-full bg-[var(--fg-subtle,#383838)] border border-[var(--fg-border,#3e3e3e)] rounded-md px-2 py-1.5 text-[11px] text-[var(--fg-ink,#ffffff)] focus:outline-none focus:border-[#438c6f] cursor-pointer font-medium transition"
        >
          {POPULAR_FONTS.map((font) => (
            <option key={font.name} value={font.name}>
              {font.label}
            </option>
          ))}
        </select>

        <div className="pt-0.5 space-y-1">
          <label className="text-[10px] font-medium text-[var(--fg-muted,#b3b3b3)]">{t.tpWeight}</label>
          <select
            value={properties.fontWeight || 'normal'}
            onChange={(e) => onUpdate('fontWeight', e.target.value)}
            className="w-full bg-[var(--fg-subtle,#383838)] border border-[var(--fg-border,#3e3e3e)] rounded-md px-2 py-1 text-[11px] text-[var(--fg-ink,#ffffff)] focus:outline-none focus:border-[#438c6f] cursor-pointer transition"
          >
            <option value="300">{t.tpLight}</option>
            <option value="normal">{t.tpRegular}</option>
            <option value="600">{t.tpMedium}</option>
            <option value="bold">{t.tpBold}</option>
            <option value="900">{t.tpBlack}</option>
          </select>
        </div>
      </PropCard>

      {/* 2. Font size */}
      <PropCard
        title={t.tpFontSize}
        icon={<span className="text-[10px] font-mono font-bold text-[var(--fg-accent-ink,#85ccac)]">{Math.round(currentFontSize)}</span>}
      >
        <input
          type="range"
          min="8"
          max="300"
          step="1"
          value={Math.round(currentFontSize)}
          onChange={(e) => onUpdate('fontSize', parseInt(e.target.value) || 12)}
          className="w-full accent-[#24795e] cursor-pointer h-1.5 bg-[var(--fg-subtle,#383838)] rounded-lg"
        />

        {/* Stepper + quick sizes */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center bg-[var(--fg-subtle,#383838)] border border-[var(--fg-border,#3e3e3e)] rounded-md p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onUpdate('fontSize', Math.max(8, currentFontSize - 2))}
              className="p-1 text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] rounded transition"
              title={t.tpSizeDown}
            >
              <Minus className="w-3 h-3" strokeWidth={1.6} />
            </button>
            <input
              type="number"
              value={Math.round(currentFontSize)}
              onChange={(e) => onUpdate('fontSize', parseInt(e.target.value) || 12)}
              className="dc-bare-input w-9 bg-transparent text-center text-[11px] text-[var(--fg-ink,#ffffff)] font-mono focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onUpdate('fontSize', currentFontSize + 2)}
              className="p-1 text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] rounded transition"
              title={t.tpSizeUp}
            >
              <Plus className="w-3 h-3" strokeWidth={1.6} />
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
            {[16, 24, 36, 48, 72, 96, 120, 180, 240].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onUpdate('fontSize', size)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition border shrink-0 ${
                  Math.round(currentFontSize) === size
                    ? 'bg-[#24795e] text-white border-[#24795e]'
                    : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </PropCard>

      {/* 3. Formatting: style + align in one section */}
      <PropCard
        title={t.tpFormatting}
        icon={<Blend className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUpdate('fontWeight', isBold ? 'normal' : 'bold')}
            className={`flex-1 p-1.5 rounded-md transition border ${
              isBold
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpBoldTitle}
          >
            <Bold className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onUpdate('fontStyle', isItalic ? 'normal' : 'italic')}
            className={`flex-1 p-1.5 rounded-md transition border ${
              isItalic
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpItalicTitle}
          >
            <Italic className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onUpdate('underline', !isUnderline)}
            className={`flex-1 p-1.5 rounded-md transition border ${
              isUnderline
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpUnderline}
          >
            <Underline className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onUpdate('linethrough', !isLinethrough)}
            className={`flex-1 p-1.5 rounded-md transition border ${
              isLinethrough
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpStrikethrough}
          >
            <Strikethrough className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => onUpdate('textAlign', 'right')}
            className={`p-1.5 rounded-md transition border ${
              properties.textAlign === 'right'
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpAlignRight}
          >
            <AlignRight className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onUpdate('textAlign', 'center')}
            className={`p-1.5 rounded-md transition border ${
              properties.textAlign === 'center'
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpAlignCenter}
          >
            <AlignCenter className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onUpdate('textAlign', 'left')}
            className={`p-1.5 rounded-md transition border ${
              properties.textAlign === 'left'
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpAlignLeft}
          >
            <AlignLeft className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onUpdate('textAlign', 'justify')}
            className={`p-1.5 rounded-md transition border ${
              properties.textAlign === 'justify'
                ? 'bg-[#24795e] border-[#24795e] text-white'
                : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
            }`}
            title={t.tpAlignJustify}
          >
            <AlignJustify className="w-3.5 h-3.5 mx-auto" strokeWidth={1.6} />
          </button>
        </div>
      </PropCard>

      {/* 4. Colors: fill, gradients, highlight */}
      <PropCard
        title={t.tpTextColors}
        icon={<Palette className="w-3.5 h-3.5" strokeWidth={1.5} />}
        trailing={<span className="text-[9px] text-[var(--fg-accent-ink,#85ccac)] font-normal shrink-0">{t.tpLuxury}</span>}
      >
        <ColorPickerPopover
          label={t.tpColor}
          color={properties.fill || '#FFFFFF'}
          onChange={(color) => onUpdate('fill', color)}
          onApplyGradient={(stops) => onUpdate('textGradient', stops)}
        />

        <div className="grid grid-cols-3 gap-1">
          {GRADIENTS.map((g, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onUpdate('textGradient', g.stops)}
              className="px-1 py-1 rounded-md border border-white/15 hover:border-[#438c6f] text-[9.5px] font-bold text-white flex items-center justify-center transition shadow-xs"
              style={{ background: `linear-gradient(135deg, ${g.stops.join(', ')})` }}
            >
              <span className="drop-shadow-md text-white truncate">{g.label}</span>
            </button>
          ))}
        </div>

        <ColorPickerPopover
          label={t.tpHighlight}
          color={properties.textBackgroundColor || 'transparent'}
          onChange={(color) => onUpdate('textBackgroundColor', color)}
          allowTransparent={true}
        />
      </PropCard>

      {/* 5. Curve text */}
      <PropCard
        title={t.tpCurve}
        icon={<Shuffle className="w-3.5 h-3.5" strokeWidth={1.5} />}
        trailing={<span className="text-[10px] font-mono text-[var(--fg-accent-ink,#85ccac)] font-bold shrink-0">{properties.curve || 0}°</span>}
      >
        <input
          type="range"
          min="-100"
          max="100"
          step="5"
          value={properties.curve || 0}
          onChange={(e) => onUpdate('curve', parseInt(e.target.value) || 0)}
          className="w-full accent-[#24795e] cursor-pointer h-1.5 bg-[var(--fg-subtle,#383838)] rounded-lg"
        />
        <div className="flex justify-between items-center text-[10px] text-[var(--fg-muted,#b3b3b3)] px-0.5">
          <span>{t.tpCurveDown}</span>
          <button
            type="button"
            onClick={() => onUpdate('curve', 0)}
            className="text-[var(--fg-accent-ink,#85ccac)] hover:underline font-semibold"
          >
            {t.tpCurveStraight}
          </button>
          <span>{t.tpCurveUp}</span>
        </div>
      </PropCard>

      {/* 6. Fine tuning: spacing + opacity */}
      <PropCard
        title={t.tpFineTune}
        icon={<MoreHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <SliderRow
          label={t.tpLineHeight}
          value={(properties.lineHeight?.toFixed(1) || '1.2')}
          value_={properties.lineHeight || 1.2}
          min={0.8}
          max={2.5}
          step={0.1}
          onChange={(v) => onUpdate('lineHeight', v)}
        />
        <SliderRow
          label={t.tpLetterSpacing}
          value={String(properties.charSpacing || 0)}
          value_={properties.charSpacing || 0}
          min={-50}
          max={300}
          step={10}
          onChange={(v) => onUpdate('charSpacing', Math.round(v))}
        />
        <SliderRow
          label={t.tpOpacity}
          value={`${Math.round((properties.opacity ?? 1) * 100)}%`}
          value_={properties.opacity ?? 1}
          min={0.1}
          max={1}
          step={0.05}
          onChange={(v) => onUpdate('opacity', v)}
        />
      </PropCard>
    </div>
  );
};
