import { SHAPES_CATALOG } from '../../../data/shapesCatalog';
import {
  PATTERNS_CATALOG,
  PATTERN_CATEGORIES,
  BackgroundPatternItem,
} from '../../../data/patternsCatalog';
import React, { useState } from 'react';
import {
  Square,
  Circle,
  Triangle,
  Star,
  Minus,
  MoveRight,
  Heart,
  Award,
  Shapes,
  Palette,
  Maximize2,
  Grid,
  Search,
  Check,
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';

const QUICK_SHAPE_COLORS = [
  '#24795E',
  '#0284C7',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#14B8A6',
  '#6366F1',
  '#D97706',
  '#EC4899',
  '#0F172A',
  '#334155',
  '#64748B',
  '#FFFFFF',
];

interface ElementsTabProps {
  onAddRectangle: (fill?: string, rx?: number) => void;
  onAddCircle: (fill?: string) => void;
  onAddTriangle: (fill?: string) => void;
  onAddStar: (fill?: string) => void;
  onAddLine: (stroke?: string) => void;
  onAddArrow: (stroke?: string) => void;
  onAddBadge: (fill?: string) => void;
  onAddHeart: (fill?: string) => void;
  onOpenShapesModal?: () => void;
  onOpenPatternsModal?: () => void;
  onSelectPattern?: (patternItem: BackgroundPatternItem) => void;
}

export const ElementsTab: React.FC<ElementsTabProps> = ({
  onAddRectangle,
  onAddCircle,
  onAddTriangle,
  onAddStar,
  onAddLine,
  onAddArrow,
  onAddBadge,
  onAddHeart,
  onOpenShapesModal,
  onOpenPatternsModal,
  onSelectPattern,
}) => {
  const { t, lang } = useDcLang();
  const isAr = lang === 'ar';
  const [selectedColor, setSelectedColor] = useState('#24795E');
  const [patternCategory, setPatternCategory] = useState<string>('all');
  const [patternSearch, setPatternSearch] = useState('');
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);

  const shapesList = [
    {
      id: 'rect',
      label: t.elemRect,
      icon: <Square className="w-4 h-4" />,
      action: () => onAddRectangle(selectedColor, 0),
    },
    {
      id: 'rounded-rect',
      label: t.elemRoundedRect,
      icon: <div className="w-4 h-3.5 rounded-sm border-2 border-current" />,
      action: () => onAddRectangle(selectedColor, 20),
    },
    {
      id: 'circle',
      label: t.elemCircle,
      icon: <Circle className="w-4 h-4" />,
      action: () => onAddCircle(selectedColor),
    },
    {
      id: 'triangle',
      label: t.elemTriangle,
      icon: <Triangle className="w-4 h-4" />,
      action: () => onAddTriangle(selectedColor),
    },
    {
      id: 'star',
      label: t.elemStar,
      icon: <Star className="w-4 h-4" />,
      action: () => onAddStar(selectedColor),
    },
    {
      id: 'badge',
      label: t.elemBadge,
      icon: <Award className="w-4 h-4" />,
      action: () => onAddBadge(selectedColor),
    },
    {
      id: 'line',
      label: t.elemLine,
      icon: <Minus className="w-4 h-4" />,
      action: () => onAddLine(selectedColor),
    },
    {
      id: 'arrow',
      label: t.elemArrow,
      icon: <MoveRight className="w-4 h-4" />,
      action: () => onAddArrow(selectedColor),
    },
    {
      id: 'heart',
      label: t.elemHeart,
      icon: <Heart className="w-4 h-4" />,
      action: () => onAddHeart(selectedColor),
    },
  ];

  const q = patternSearch.trim().toLowerCase();
  const filteredPatterns = PATTERNS_CATALOG.filter((item) => {
    const matchesCategory = patternCategory === 'all' || item.category === patternCategory;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.nameAr.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.descriptionAr.toLowerCase().includes(q)
    );
  });

  return (
    <div dir="ltr" className="dc-scrollbar-right flex h-full min-h-0 flex-col overflow-y-auto overflow-x-hidden overscroll-contain">
      <div dir={isAr ? 'rtl' : 'ltr'} className="flex min-h-full flex-col space-y-3 pr-0.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
          <Shapes className="w-3.5 h-3.5 text-[#85ccac]" />
          <span>{t.elemTitle}</span>
        </h3>
        {onOpenShapesModal && (
          <button
            type="button"
            onClick={onOpenShapesModal}
            title={t.elemOpenShapes}
            aria-label={t.elemOpenShapes}
            className="text-[10px] font-bold text-[#85ccac] hover:text-white flex items-center gap-1 bg-[#24795e]/15 hover:bg-[#24795e]/25 px-2 py-1 rounded-lg border border-[#438c6f]/45 transition"
          >
            <Maximize2 className="w-3 h-3 shrink-0" />
            <span className="max-w-[112px] truncate">{t.elemOpenShapes}</span>
            <span className="font-mono opacity-75">{SHAPES_CATALOG.length}</span>
          </button>
        )}
      </div>

      {/* Color Pre-selector */}
      <div className="p-2 bg-[#202020] rounded-xl border border-[#383838] space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-300">
          <span className="flex items-center gap-1 font-medium">
            <Palette className="w-3 h-3 text-[#85ccac]" /> {t.elemFillColor}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-[#85ccac]">{selectedColor}</span>
            <input
              type="color"
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              aria-label={t.elemFillColor}
              className="w-5 h-5 rounded border-0 bg-transparent p-0"
            />
          </div>
        </div>
        <div className="grid grid-cols-8 gap-1">
          {QUICK_SHAPE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              title={c}
              aria-label={c}
              onClick={() => setSelectedColor(c)}
              className={`w-5 h-5 rounded-md border border-black/15 transition ${
                selectedColor.toLowerCase() === c.toLowerCase()
                  ? 'ring-2 ring-[#24795E] scale-110'
                  : 'hover:scale-105'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      {/* Quick Shapes Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {shapesList.map((shape) => (
          <button
            key={shape.id}
            type="button"
            onClick={shape.action}
            className="p-2 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-[#383838] hover:border-[#438c6f] text-slate-200 hover:text-[#85ccac] transition flex flex-col items-center justify-center gap-1 group shadow-2xs"
          >
            <div className="p-1 rounded-lg bg-[#2c2c2c] group-hover:bg-[#24795e]/20 text-[#85ccac] transition">
              {shape.icon}
            </div>
            <span className="text-[10px] font-medium text-center leading-tight">{shape.label}</span>
          </button>
        ))}
      </div>

      {/* Patterned Backgrounds Section (60+ Seamless Patterns) */}
      <div
        data-testid="shapes-patterns-section"
        className="pt-2.5 border-t border-[#383838] space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
            <Grid className="w-3.5 h-3.5 text-[#85ccac]" />
            <span>{t.elemPatternsTitle}</span>
            <span className="text-[10px] font-mono bg-[#24795e]/20 text-[#85ccac] px-1.5 py-0.5 rounded-full border border-[#438c6f]/40">
              {PATTERNS_CATALOG.length}
            </span>
          </h4>
          {(onOpenPatternsModal || onOpenShapesModal) && (
            <button
              type="button"
              onClick={onOpenPatternsModal || onOpenShapesModal}
              className="text-[10px] font-bold text-[#85ccac] hover:text-white flex items-center gap-1 bg-[#24795e]/15 hover:bg-[#24795e]/25 px-2 py-0.5 rounded-lg border border-[#438c6f]/45 transition"
            >
              <Maximize2 className="w-2.5 h-2.5" />
              <span>{t.elemPatternsOpenWindow}</span>
            </button>
          )}
        </div>

        {/* Pattern Search */}
        <div className="relative">
          <Search
            className={`w-3.5 h-3.5 text-slate-400 absolute ${isAr ? 'right-2.5' : 'left-2.5'} top-1/2 -translate-y-1/2 pointer-events-none`}
          />
          <input
            type="text"
            value={patternSearch}
            onChange={(e) => setPatternSearch(e.target.value)}
            placeholder={t.elemPatternsSearch}
            aria-label={t.elemPatternsSearch}
            className={`w-full bg-[#202020] border border-[#383838] rounded-lg ${isAr ? 'pr-8 pl-2.5' : 'pl-8 pr-2.5'} py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-[#438c6f]`}
          />
        </div>

        {/* Pattern Category Pills */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs no-scrollbar">
          {PATTERN_CATEGORIES.map((cat) => {
            const active = patternCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPatternCategory(cat.id)}
                className={`px-2 py-1 rounded-lg text-[10px] whitespace-nowrap transition font-semibold border ${
                  active
                    ? '!bg-[#24795E] !text-white !border-[#24795E] shadow-2xs'
                    : 'bg-[#202020] text-slate-400 hover:text-white border-[#383838]'
                }`}
              >
                {isAr ? cat.nameAr : cat.name}
              </button>
            );
          })}
        </div>

        {/* 60 Patterned Backgrounds Grid */}
        {filteredPatterns.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-4">{t.elemPatternsEmpty}</p>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {filteredPatterns.map((item) => {
              const isSelected = selectedPatternId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-theme-art
                  title={isAr ? item.nameAr : item.name}
                  aria-label={isAr ? item.nameAr : item.name}
                  onClick={() => {
                    setSelectedPatternId(item.id);
                    onSelectPattern?.(item);
                  }}
                  className={`group relative aspect-square rounded-xl overflow-hidden border transition ${
                    isSelected
                      ? 'border-[#24795E] ring-2 ring-[#24795E]/60 shadow-sm'
                      : 'border-slate-800 hover:border-[#24795E]'
                  }`}
                >
                  <span
                    data-theme-art
                    aria-hidden="true"
                    className="block w-full h-full transition-transform duration-200 group-hover:scale-105"
                    style={{
                      backgroundImage: `url("${item.thumbnail}")`,
                      backgroundRepeat: item.type === 'svg-pattern' ? 'repeat' : 'no-repeat',
                      backgroundSize: item.type === 'svg-pattern' ? '40px 40px' : 'cover',
                      backgroundPosition: 'center',
                    }}
                  />
                  {isSelected && (
                    <span className="absolute top-1 left-1 p-0.5 rounded-full bg-[#24795E] !text-white shadow-sm">
                      <Check className="w-3 h-3 !text-white stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
