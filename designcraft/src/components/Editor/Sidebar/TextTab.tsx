import React, { useState,useEffect } from 'react';
import { TEXT_PRESETS, POPULAR_FONTS, COLOR_PALETTES } from '../../../data/presets';
import { TextPreset, ActiveObjectProperties } from '../../../types';
import { useDcLang } from '../../../hooks/useDcLang';
import {
  Type,
  Sparkles,
  Plus,
  Sliders,
  X,
  Palette,
  Wand2
} from 'lucide-react';

interface TextTabProps {
  onAddText?: (options: {
    text: string;
    fontSize: number;
    fontWeight: string | number;
    fontFamily: string;
    fill?: string;
    backgroundColor?: string;
    shadow?: string;
    fontStyle?: '' | 'normal' | 'italic' | 'oblique';
    textAlign?: string;
  }) => void;
  onAddHeading?: () => void;
  onAddSubheading?: () => void;
  onAddBodyText?: () => void;
  activeProperties?: ActiveObjectProperties | null;
  onUpdateProperty?: (key: keyof ActiveObjectProperties, value: any) => void;
}

/* ---------- Shared section card: colored header + body ---------- */
const Section: React.FC<{
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}> = ({ icon, iconBg, title, trailing, children }) => (
  <div className="shrink-0 rounded-xl bg-[#202020] border border-[#383838] shadow-xs overflow-hidden">
    <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#2e2e2e] bg-white/[0.02]">
      <div className="flex items-center gap-2 min-w-0">
        <span className={`shrink-0 p-1 rounded-lg ${iconBg} flex items-center justify-center`}>
          {icon}
        </span>
        <h3 className="text-[11px] font-bold text-slate-200 truncate">{title}</h3>
      </div>
      {trailing}
    </div>
    <div className="p-3 space-y-2.5">{children}</div>
  </div>
);

/* Category accent colors for the filter chips */
const CAT_COLORS: Record<string, string> = {
  all: '#85CCAC',
  headings: '#A78BFA',
  gold: '#FBBF24',
  neon: '#34D399',
  calligraphy: '#F472B6',
  badges: '#34D399',
  '3d': '#FB923C',
  english: '#F472B6'
};

export const TextTab: React.FC<TextTabProps> = ({
  onAddText,
  onAddHeading,
  onAddSubheading,
  onAddBodyText,
  activeProperties,
  onUpdateProperty
}) => {
  const { lang, t } = useDcLang();
  const isAr = lang === 'ar';
  const [customText, setCustomText] = useState('');
  const [selectedFont, setSelectedFont] = useState('Cairo');
  const [selectedColor, setSelectedColor] = useState('#000000');

  // Preset customizer state
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [presetScale, setPresetScale] = useState<number>(100); // 100% size multiplier
  const [overridePresetColor, setOverridePresetColor] = useState<string | null>(null);

  const isTextSelected = activeProperties && (
    activeProperties.type === 'textbox' ||
    activeProperties.type === 'text' ||
    activeProperties.type === 'i-text'
  );

  useEffect(()=>{if(!isTextSelected){setSelectedFont('Cairo');setSelectedColor('#000000');setPresetScale(100);setOverridePresetColor(null);}},[!!isTextSelected]);

  const safeAddText = (options: {
    text: string;
    fontSize: number;
    fontWeight: string | number;
    fontFamily: string;
    fill?: string;
    backgroundColor?: string;
    shadow?: string;
    fontStyle?: '' | 'normal' | 'italic' | 'oblique';
    textAlign?: string;
  }) => {
    if (typeof onAddText === 'function') {
      onAddText(options);
    } else if (typeof onAddHeading === 'function') {
      onAddHeading();
    }
  };

  const safeAddStyled = (kind: 'heading' | 'subheading' | 'body') => {
    if (kind === 'heading' && typeof onAddHeading === 'function') onAddHeading();
    else if (kind === 'subheading' && typeof onAddSubheading === 'function') onAddSubheading();
    else if (typeof onAddBodyText === 'function') onAddBodyText();
    else safeAddText({
      text: t.addNewText,
      fontSize: kind === 'heading' ? 48 : kind === 'subheading' ? 32 : 20,
      fontWeight: kind === 'body' ? 400 : 800,
      fontFamily: selectedFont,
      fill: selectedColor
    });
  };

  const handleAddCustomText = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customText.trim()) return;
    const textToAdd = customText;
    safeAddText({
      text: textToAdd,
      fontSize: Math.round(36 * (presetScale / 100)),
      fontWeight: 400,
      fontFamily: selectedFont,
      fill: selectedColor
    });
    setCustomText('');
  };

  const handleApplyPreset = (preset: TextPreset) => {
    if (isTextSelected && onUpdateProperty) {
      onUpdateProperty('fontFamily', preset.fontFamily);
      onUpdateProperty('fontWeight', preset.fontWeight);
      if (preset.fill) onUpdateProperty('fill', preset.fill);
      if (preset.backgroundColor) onUpdateProperty('textBackgroundColor', preset.backgroundColor);
      if (preset.fontStyle) onUpdateProperty('fontStyle', preset.fontStyle);
      return;
    }

    const textToAdd = customText.trim() || preset.text;
    const finalSize = Math.round(preset.fontSize * (presetScale / 100));
    const finalColor = overridePresetColor || preset.fill;

    safeAddText({
      text: textToAdd,
      fontSize: finalSize,
      fontWeight: preset.fontWeight,
      fontFamily: preset.fontFamily,
      fill: finalColor,
      backgroundColor: preset.backgroundColor,
      shadow: preset.shadow,
      fontStyle: preset.fontStyle as any
    });
  };

  const categories = [
    { id: 'all', label: t.catAllText },
    { id: 'headings', label: t.catHeadings },
    { id: 'gold', label: t.catGolden },
    { id: 'neon', label: t.catNeon },
    { id: 'calligraphy', label: t.catArabicFonts },
    { id: 'badges', label: t.catBadges },
    { id: '3d', label: t.cat3D },
    { id: 'english', label: t.catEnglish }
  ];

  const filteredPresets = TEXT_PRESETS.filter((p) => {
    if (activeCategory === 'all') return true;
    return p.category === activeCategory;
  });

  return (
    <div className="space-y-3 select-none">

      {/* Page intro header */}
      <div className="shrink-0 flex items-start gap-2.5 px-1 pt-1">
        <span className="shrink-0 p-1.5 rounded-xl bg-[#24795e]/20 border border-[#438c6f]/40 text-[#85ccac] flex items-center justify-center">
          <Type className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-white leading-snug">{t.textTabDesc}</h3>
          <p className="text-[10px] text-slate-400 leading-relaxed">{t.textTabSubdesc}</p>
        </div>
      </div>

      {/* 1. Quick add custom text */}
      <Section
        title={t.enterCustomText}
        icon={<Plus className="w-3.5 h-3.5 text-[#85ccac]" />}
        iconBg="bg-[#24795e]/20"
        trailing={<span className="text-[10px] text-[#85ccac] font-normal shrink-0">{t.livePreview}</span>}
      >
        <form onSubmit={handleAddCustomText} className="flex gap-1.5">
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder={t.textInputPlaceholder}
            className="flex-1 min-w-0 bg-[#171717] border border-[#383838] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#438c6f] transition"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-xl bg-[#24795e] hover:bg-[#1d634b] text-white font-bold text-xs flex items-center gap-1 transition shadow-md shadow-black/20 shrink-0 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.addBtn}</span>
          </button>
        </form>

        {/* Quick structure add chips */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { kind: 'heading' as const, label: t.quickHeading, cls: 'border-[#438c6f]/50 text-[#85ccac] hover:bg-[#24795e]/20' },
            { kind: 'subheading' as const, label: t.quickSubheading, cls: 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15' },
            { kind: 'body' as const, label: t.quickBody, cls: 'border-[#383838] text-slate-300 hover:bg-[#2c2c2c]' }
          ].map((c) => (
            <button
              key={c.kind}
              type="button"
              onClick={() => safeAddStyled(c.kind)}
              className={`py-1.5 rounded-xl border text-[10px] font-bold transition ${c.cls}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </Section>

      {/* 2. Customizer: scale + color before adding */}
      <Section
        title={t.scaleSection}
        icon={<Sliders className="w-3.5 h-3.5 text-amber-300" />}
        iconBg="bg-amber-500/15"
        trailing={<span className="text-[10px] text-[#85ccac] font-mono font-bold shrink-0">{presetScale}%</span>}
      >
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-slate-400 font-medium">
            <span>{t.scaleSliderHint}</span>
            <span className="text-[#85ccac] font-mono">{presetScale}%</span>
          </div>
          <input
            type="range"
            min="20"
            max="300"
            step="5"
            value={presetScale}
            onChange={(e) => setPresetScale(parseInt(e.target.value) || 100)}
            className="w-full accent-[#24795e] cursor-pointer h-1.5 bg-[#383838] rounded-lg"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#2e2e2e] text-[11px]">
          <span className="text-slate-400 shrink-0">{t.customColorLabel}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setOverridePresetColor(null)}
              className={`px-1.5 py-0.5 rounded-md text-[10px] border transition ${
                overridePresetColor === null
                  ? 'bg-[#24795e]/20 border-[#438c6f] text-[#85ccac]'
                  : 'bg-[#2c2c2c] border-[#383838] text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.originalLabel}
            </button>
            {['#FFFFFF', '#FCD34D', '#38BDF8', '#F43F5E', '#10B981', '#A855F7'].map((c) => (
              <button
                key={c}
                type="button"
                title={c}
                aria-label={c}
                onClick={() => setOverridePresetColor(c)}
                className={`w-[18px] h-[18px] rounded-md border transition hover:scale-110 ${
                  overridePresetColor === c ? 'border-white ring-2 ring-[#438c6f] scale-110' : 'border-[#383838]'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      </Section>

      {/* 3. Styled presets gallery */}
      <Section
        title={`${t.textPresetsLibrary} · ${filteredPresets.length}`}
        icon={<Wand2 className="w-3.5 h-3.5 text-[#85ccac]" />}
        iconBg="bg-[#24795e]/20"
      >
        {/* Category filter chips with accent dots */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar -mx-0.5 px-0.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-semibold whitespace-nowrap transition border ${
                activeCategory === cat.id
                  ? 'bg-[#24795e] text-white border-[#438c6f] shadow-xs'
                  : 'bg-[#171717] hover:bg-[#2c2c2c] border-[#383838] text-slate-300'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: CAT_COLORS[cat.id] || '#85ccac' }}
              />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Preset cards */}
        <div className="dc-scrollbar-right grid max-h-80 grid-cols-2 gap-2 overflow-y-auto overscroll-contain pr-0.5">
          {filteredPresets.map((preset) => {
            const previewText = customText.trim() || preset.text;
            const previewColor = overridePresetColor || preset.fill;
            // Live-scaled preview: base size + proportional transform so the
            // slider visibly scales the card at every step (not clamp-flat)
            const baseFontSize = Math.max(6, Math.min(18, Math.round(preset.fontSize * 0.18)));
            const scaleFactor = Math.max(0.45, Math.min(2.2, presetScale / 100));

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="h-16 px-2 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] border border-[#383838] hover:border-[#438c6f] transition group flex flex-col items-center justify-center gap-0.5 text-center"
              >
                <div className="flex-1 flex items-center justify-center min-w-0 w-full overflow-hidden">
                  <div
                    className="truncate max-w-full"
                    style={{
                      fontFamily: preset.fontFamily,
                      color: previewColor,
                      fontSize: baseFontSize,
                      fontWeight: preset.fontWeight,
                      fontStyle: preset.fontStyle || 'normal',
                      backgroundColor: preset.backgroundColor || (previewColor.toLowerCase() === '#000000' ? '#eef4f2' : 'transparent'),
                      padding: preset.backgroundColor || previewColor.toLowerCase() === '#000000' ? '2px 8px' : '0',
                      borderRadius: '6px',
                      letterSpacing: preset.letterSpacing ? `${preset.letterSpacing / 16}px` : 'normal',
                      display: 'inline-block',
                      transform: `scale(${scaleFactor})`,
                      transition: 'transform .12s ease-out'
                    }}
                  >
                    {previewText}
                  </div>
                </div>
                <div
                  className="text-[9px] text-slate-400 group-hover:text-[#85ccac] transition truncate max-w-full font-sans"
                  title={isAr ? preset.labelAr : preset.label}
                >
                  {isAr ? preset.labelAr : preset.label}
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      {/* 4. Fonts gallery */}
      <Section
        title={t.textFontsLibrary}
        icon={<Type className="w-3.5 h-3.5 text-[#85ccac]" />}
        iconBg="bg-[#24795e]/20"
      >
        <div className="dc-scrollbar-right grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto overscroll-contain pr-0.5">
          {POPULAR_FONTS.map((font) => (
            <button
              key={font.name}
              type="button"
              onClick={() => {
                setSelectedFont(font.name);
                if (isTextSelected && onUpdateProperty) {
                  onUpdateProperty('fontFamily', font.name);
                } else {
                  safeAddText({
                    text: customText.trim() || font.name,
                    fontSize: Math.round(30 * (presetScale / 100)),
                    fontWeight: 700,
                    fontFamily: font.name,
                    fill: selectedColor
                  });
                }
              }}
              className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-0.5 min-h-[46px] ${
                selectedFont === font.name
                  ? 'bg-[#24795e]/20 border-[#438c6f] text-[#85ccac] shadow-xs ring-1 ring-[#438c6f]/40'
                  : 'bg-[#171717] hover:bg-[#2c2c2c] border-[#383838] text-slate-200 hover:border-[#4a4a4a]'
              }`}
            >
              <span className="text-sm font-bold truncate max-w-full w-full" style={{ fontFamily: font.name }}>
                {customText.trim() || font.name}
              </span>
              <span className="text-[9px] text-slate-500 font-sans truncate max-w-full w-full">{font.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </Section>

      {/* 5. Quick colors */}
      <Section
        title={t.basicColors}
        icon={<Palette className="w-3.5 h-3.5 text-emerald-300" />}
        iconBg="bg-emerald-500/15"
      >
        <div className="grid grid-cols-8 gap-1.5">
          {COLOR_PALETTES.solids.slice(0, 24).map((c, i) => (
            <button
              key={i}
              type="button"
              title={c}
              aria-label={c}
              onClick={() => {
                setSelectedColor(c);
                if (isTextSelected && onUpdateProperty) {
                  onUpdateProperty('fill', c);
                }
              }}
              className={`w-6 h-6 rounded-lg transition border hover:scale-110 hover:border-slate-400 ${
                selectedColor === c ? 'border-white ring-2 ring-[#438c6f] scale-110' : 'border-[#383838]'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </Section>

      {/* bottom spacing */}
      <div className="shrink-0 pb-1" />
    </div>
  );
};
