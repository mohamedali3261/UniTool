import React, { useState } from 'react';
import { ICONS_CATALOG, COLOR_PALETTES } from '../../../data/presets';
import { Search, SmilePlus, Palette, Sparkles, Check, Maximize2 } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { getEnglishKeywordsForSearch } from '../../../utils/searchTranslator';
import { useDcLang } from '../../../hooks/useDcLang';

interface IconsTabProps {
  onAddIcon: (iconName: string, color: string) => void;
  onOpenIconsModal?: () => void;
}

export const IconsTab: React.FC<IconsTabProps> = ({ onAddIcon, onOpenIconsModal }) => {
  const { lang, t } = useDcLang();
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [selectedColor, setSelectedColor] = useState('#24795E');
  const [activeCategory, setActiveCategory] = useState('all');

  const allIcons = ICONS_CATALOG.flatMap((cat) =>
    cat.icons.map((ic) => ({ ...ic, category: cat.category, categoryAr: cat.categoryAr }))
  );

  const searchKeywords = getEnglishKeywordsForSearch(search);

  const filteredIcons = allIcons.filter((item) => {
    const matchCat = activeCategory === 'all' || item.category === activeCategory;
    if (!search.trim()) return matchCat;

    const nameLower = item.name.toLowerCase();
    const labelLower = item.label.toLowerCase();

    const matchSearch = searchKeywords.some(
      (kw) => nameLower.includes(kw) || labelLower.includes(kw)
    );

    return matchSearch && matchCat;
  });

  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
          <SmilePlus className="w-3.5 h-3.5 text-[#85ccac]" />
          <span>{t.iconsLibrary}</span>
        </h3>
        {onOpenIconsModal && (
          <button
            type="button"
            onClick={onOpenIconsModal}
            className="text-[10px] font-bold text-[#85ccac] hover:text-white flex items-center gap-1 bg-[#24795e]/15 hover:bg-[#24795e]/25 px-2 py-1 rounded-lg border border-[#438c6f]/45 transition"
          >
            <Maximize2 className="w-3 h-3" />
            <span>{t.iconsFullWindow}</span>
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder={t.iconsSearchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#202020] border border-[#383838] rounded-xl pr-8 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#438c6f]"
        />
      </div>

      {/* Icon Color Picker */}
      <div className="p-2.5 bg-[#202020] rounded-2xl border border-[#383838] space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span className="flex items-center gap-1.5 font-bold">
            <Palette className="w-3.5 h-3.5 text-[#85ccac]" />
            <span>{t.iconsColor}</span>
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="w-5 h-5 rounded-md cursor-pointer bg-transparent border-0"
            />
            <span className="font-mono text-[11px] text-[#85ccac] font-bold">{selectedColor}</span>
          </div>
        </div>
        <div className="grid grid-cols-8 gap-1">
          {COLOR_PALETTES.solids.slice(0, 16).map((c) => (
            <button
              key={c}
              type="button"
              title={c}
              aria-label={c}
              onClick={() => setSelectedColor(c)}
              className={`w-5 h-5 rounded-md transition flex items-center justify-center ${
                selectedColor === c ? 'ring-2 ring-white scale-110 shadow-sm' : 'hover:scale-105'
              }`}
              style={{ backgroundColor: c }}
            >
              {selectedColor === c && (
                <Check className={`w-3 h-3 ${c === '#FFFFFF' ? 'text-black' : 'text-white'}`} />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1.5 rounded-xl text-[11px] whitespace-nowrap transition font-medium ${
            activeCategory === 'all'
              ? 'bg-[#24795e] text-white font-bold shadow-sm'
              : 'bg-[#202020] text-slate-400 hover:text-white border border-[#383838]'
          }`}
        >
          {t.iconsAll} ({allIcons.length})
        </button>
        {ICONS_CATALOG.map((cat) => (
          <button
            key={cat.category}
            type="button"
            onClick={() => setActiveCategory(cat.category)}
            className={`px-3 py-1.5 rounded-xl text-[11px] whitespace-nowrap transition font-medium ${
              activeCategory === cat.category
                ? 'bg-[#24795e] text-white font-bold shadow-sm'
                : 'bg-[#202020] text-slate-400 hover:text-white border border-[#383838]'
            }`}
          >
            {isAr ? cat.categoryAr : cat.category} ({cat.icons.length})
          </button>
        ))}
      </div>

      {/* Clean Icons Grid */}
      <div className="dc-scrollbar-right grid min-h-0 flex-1 grid-cols-4 gap-2 overflow-y-auto overscroll-contain pr-0.5">
        {filteredIcons.map((ic, idx) => {
          const IconComponent = (LucideIcons as any)[ic.name] || LucideIcons.Sparkles;
          return (
            <button
              key={`${ic.name}-${idx}`}
              type="button"
              onClick={() => onAddIcon(ic.name, selectedColor)}
              title={`${ic.label} (${ic.name})`}
              className="h-14 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-[#383838] hover:border-[#438c6f] transition flex flex-col items-center justify-center group shadow-sm hover:scale-105 active:scale-95 relative"
            >
              <div style={{ color: selectedColor }}>
                <IconComponent className="w-5 h-5 transition-transform group-hover:scale-110" />
              </div>
              <span className="text-[9px] text-slate-400 group-hover:text-slate-200 mt-1 max-w-[90%] truncate">
                {ic.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
