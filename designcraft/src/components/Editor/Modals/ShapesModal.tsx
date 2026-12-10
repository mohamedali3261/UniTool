import React, { useEffect, useRef, useState } from 'react';
import { SHAPES_CATALOG, SHAPE_CATEGORIES, ShapeItem } from '../../../data/shapesCatalog';
import {
  PATTERNS_CATALOG,
  PATTERN_CATEGORIES,
  BackgroundPatternItem,
} from '../../../data/patternsCatalog';
import { Search, Shapes, X, Palette, Check, Grid, Info } from 'lucide-react';
import { getEnglishKeywordsForSearch } from '../../../utils/searchTranslator';
import { useDcLang } from '../../../hooks/useDcLang';

const MODAL_COLORS = [
  '#24795E', '#0F766E', '#14B8A6', '#22C55E', '#84CC16',
  '#EAB308', '#F97316', '#EF4444', '#EC4899', '#A855F7',
  '#6366F1', '#2563EB', '#0EA5E9', '#1F2937', '#FFFFFF', '#000000',
];

export type ShapeStrokeMode = 'default' | 'custom' | 'none';
type ShapeColorTarget = 'fill' | 'stroke';

export interface ShapeStyleSelection {
  /** `none` inserts a transparent fill. */
  fill: string;
  /** `default` keeps the catalog's own outline; `custom` uses the chosen color/width. */
  strokeMode: ShapeStrokeMode;
  stroke: string;
  strokeWidth: number;
}

interface ShapesModalProps {
  isOpen: boolean;
  initialTab?: 'shapes' | 'patterns';
  onClose: () => void;
  onSelectShape: (shape: ShapeItem, style: ShapeStyleSelection) => void;
  onSelectPattern?: (pattern: BackgroundPatternItem) => void;
}

function normalizeHexColor(value: string): string | null {
  const clean = value.trim().replace(/^#/, '');
  if (/^[\da-f]{3}$/i.test(clean)) {
    return `#${clean.split('').map((digit) => `${digit}${digit}`).join('')}`.toUpperCase();
  }
  if (/^[\da-f]{6}$/i.test(clean)) return `#${clean}`.toUpperCase();
  return null;
}

function colorIsLight(color: string) {
  const hex = normalizeHexColor(color);
  if (!hex) return false;
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  return channels[0] * 0.299 + channels[1] * 0.587 + channels[2] * 0.114 > 160;
}

export const ShapesModal: React.FC<ShapesModalProps> = ({
  isOpen,
  initialTab = 'shapes',
  onClose,
  onSelectShape,
  onSelectPattern,
}) => {
  const { t, lang } = useDcLang();
  const isAr = lang === 'ar';
  const [mode, setMode] = useState<'shapes' | 'patterns'>(initialTab);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [patternCategory, setPatternCategory] = useState('all');
  const [fillColor, setFillColor] = useState('#24795E');
  const [strokeColor, setStrokeColor] = useState('#163F32');
  const [colorTarget, setColorTarget] = useState<ShapeColorTarget>('fill');
  const [hexDraft, setHexDraft] = useState('#24795E');
  const [fillEnabled, setFillEnabled] = useState(true);
  const [strokeMode, setStrokeMode] = useState<ShapeStrokeMode>('default');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const activeColor = colorTarget === 'fill' ? fillColor : strokeColor;
  const searchLabel = mode === 'shapes' ? t.shSearchPlaceholder : t.shPatternsSearchPlaceholder;

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialTab);
    setSearch('');
    setActiveCategory('all');
    setPatternCategory('all');
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusFrame = requestAnimationFrame(() => searchInputRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusables = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) || [],
      ).filter((element) => element.offsetParent !== null);
      if (focusables.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener('keydown', onKeyDown);
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
    };
  }, [isOpen, initialTab]);

  useEffect(() => {
    setHexDraft(activeColor);
  }, [activeColor]);

  if (!isOpen) return null;

  const setActiveColorValue = (rawColor: string) => {
    setHexDraft(rawColor);
    const normalized = normalizeHexColor(rawColor);
    if (!normalized) return;
    if (colorTarget === 'fill') {
      setFillColor(normalized);
    } else {
      setStrokeColor(normalized);
      setStrokeMode('custom');
    }
  };

  const query = search.trim().toLocaleLowerCase();
  const translatedTerms = getEnglishKeywordsForSearch(search);
  const filteredShapes = SHAPES_CATALOG.filter((shape) => {
    if (activeCategory !== 'all' && shape.category !== activeCategory) return false;
    if (!query) return true;
    const searchable = [shape.name, shape.nameAr, shape.category, shape.categoryAr].join(' ').toLocaleLowerCase();
    return searchable.includes(query) || translatedTerms.some((term) => searchable.includes(term));
  });

  const filteredPatterns = PATTERNS_CATALOG.filter((item) => {
    if (patternCategory !== 'all' && item.category !== patternCategory) return false;
    if (!query) return true;
    const category = PATTERN_CATEGORIES.find((entry) => entry.id === item.category);
    const searchable = [
      item.name,
      item.nameAr,
      item.descriptionAr,
      category?.name,
      category?.nameAr,
    ].filter(Boolean).join(' ').toLocaleLowerCase();
    return searchable.includes(query) || translatedTerms.some((term) => searchable.includes(term));
  });

  const previewFill = fillEnabled ? fillColor : 'none';
  const getPreviewStroke = (shape: ShapeItem) => {
    if (strokeMode === 'none') return 'none';
    if (strokeMode === 'custom') return strokeColor;
    if (shape.defaultStroke) return shape.defaultStroke;
    if (shape.type === 'rect' || shape.type === 'circle') return '#438C6F';
    if (shape.type === 'triangle') return '#85CCAC';
    if (shape.type === 'star') return '#FCD34D';
    return 'none';
  };
  const getPreviewStrokeWidth = (shape: ShapeItem) => {
    if (strokeMode === 'none') return 0;
    if (strokeMode === 'custom') return strokeWidth;
    if (shape.defaultStrokeWidth) return shape.defaultStrokeWidth;
    return ['rect', 'circle', 'triangle', 'star'].includes(shape.type) ? 2 : 0;
  };
  const getCategoryShapeCount = (categoryId: string) =>
    categoryId === 'all' ? SHAPES_CATALOG.length : SHAPES_CATALOG.filter((shape) => shape.category === categoryId).length;
  const getCategoryPatternCount = (categoryId: string) =>
    categoryId === 'all' ? PATTERNS_CATALOG.length : PATTERNS_CATALOG.filter((item) => item.category === categoryId).length;

  const clearFilters = () => {
    setSearch('');
    setActiveCategory('all');
    setPatternCategory('all');
  };

  const renderShapePreview = (shape: ShapeItem) => {
    const stroke = getPreviewStroke(shape);
    const common = {
      fill: previewFill,
      stroke,
      strokeWidth: getPreviewStrokeWidth(shape),
      strokeLinejoin: 'round' as const,
      strokeLinecap: 'round' as const,
    };
    return (
      <svg viewBox={shape.viewBox || '0 0 200 200'} className="w-9 h-9 drop-shadow-sm" aria-hidden="true">
        {shape.svgPath ? (
          <path d={shape.svgPath} {...common} />
        ) : shape.type === 'circle' ? (
          <circle cx="100" cy="100" r="72" {...common} />
        ) : shape.type === 'triangle' ? (
          <path d="M100 22 L182 174 L18 174 Z" {...common} />
        ) : shape.type === 'star' ? (
          <path d="M100 12 L122 72 L188 76 L138 119 L154 184 L100 150 L46 184 L62 119 L12 76 L78 72 Z" {...common} />
        ) : shape.id === 'sq-1' ? (
          <rect x="32" y="32" width="136" height="136" rx="4" {...common} />
        ) : (
          <rect x="20" y="48" width="160" height="104" rx="24" {...common} />
        )}
      </svg>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shapes-modal-title"
        dir={isAr ? 'rtl' : 'ltr'}
        data-testid="shapes-modal-dialog"
        onClick={(event) => event.stopPropagation()}
        tabIndex={-1}
        className="bg-[#171717] border border-[#383838] rounded-2xl w-full max-w-[560px] h-[min(82dvh,470px)] flex flex-col overflow-hidden shadow-2xl outline-none"
      >
        <div className="px-3.5 py-2.5 bg-[#202020] border-b border-[#2e2e2e] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-[#24795e]/20 text-[#85ccac] border border-[#438c6f]/40 shrink-0">
              {mode === 'shapes' ? <Shapes className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h2 id="shapes-modal-title" className="text-xs sm:text-sm font-bold text-white truncate">
                {mode === 'shapes' ? t.shTitle : t.elemPatternsTitle}
              </h2>
              <p className="text-[9px] text-slate-400 truncate">
                {mode === 'shapes' ? t.shSubtitle : t.shPatternsSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-[#171717] p-0.5 rounded-xl border border-[#383838] shrink-0" role="group" aria-label={t.shLibraryTabs}>
            <button
              type="button"
              aria-pressed={mode === 'shapes'}
              onClick={() => { setMode('shapes'); setSearch(''); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${mode === 'shapes' ? '!bg-[#24795E] !text-white shadow-2xs' : 'text-slate-300 hover:text-white'}`}
            >
              <span>{t.shTabShapes}</span>
              <span className="text-[9px] font-mono opacity-85">{SHAPES_CATALOG.length}</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === 'patterns'}
              onClick={() => { setMode('patterns'); setSearch(''); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${mode === 'patterns' ? '!bg-[#24795E] !text-white shadow-2xs' : 'text-slate-300 hover:text-white'}`}
            >
              <span>{t.shTabPatterns}</span>
              <span className="text-[9px] font-mono opacity-85">{PATTERNS_CATALOG.length}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            title={t.close}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#2c2c2c] transition shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#85ccac]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3.5 py-2.5 bg-[#1c1c1c] border-b border-[#2e2e2e] space-y-2 shrink-0">
          <div className="relative">
            <Search className={`w-3.5 h-3.5 text-slate-400 absolute ${isAr ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 pointer-events-none`} />
            <input
              ref={searchInputRef}
              type="search"
              placeholder={searchLabel}
              aria-label={searchLabel}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`w-full bg-[#202020] border border-[#383838] rounded-xl ${isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#438c6f]`}
            />
          </div>

          {mode === 'shapes' && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-0.5 bg-[#202020] p-0.5 rounded-lg border border-[#383838] shrink-0" role="group" aria-label={t.shPaintTarget}>
                  <button type="button" aria-pressed={colorTarget === 'fill'} onClick={() => setColorTarget('fill')} className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${colorTarget === 'fill' ? 'bg-[#24795E] text-white' : 'text-slate-400 hover:text-white'}`}>
                    {t.shFillColor}
                  </button>
                  <button type="button" aria-pressed={colorTarget === 'stroke'} onClick={() => setColorTarget('stroke')} className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${colorTarget === 'stroke' ? 'bg-[#24795E] text-white' : 'text-slate-400 hover:text-white'}`}>
                    {t.shStrokeColor}
                  </button>
                </div>

                <div className="flex min-w-0 flex-1 items-center gap-1 bg-[#202020] px-1.5 py-1 rounded-lg border border-[#383838]">
                  <Palette className="w-3.5 h-3.5 text-[#85ccac] shrink-0" aria-hidden="true" />
                  <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar py-0.5" role="group" aria-label={t.shColorPalette}>
                    {MODAL_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setActiveColorValue(color)}
                        title={`${t.shUseColor} ${color}`}
                        aria-label={`${t.shUseColor} ${color}`}
                        aria-pressed={activeColor.toUpperCase() === color}
                        className={`w-5 h-5 rounded-md border border-black/20 transition flex items-center justify-center shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#85ccac] ${activeColor.toUpperCase() === color ? 'ring-2 ring-[#24795E] scale-110' : 'hover:scale-105'}`}
                        style={{ backgroundColor: color }}
                      >
                        {activeColor.toUpperCase() === color && <Check className={`w-3 h-3 ${colorIsLight(color) ? 'text-black' : 'text-white'}`} />}
                      </button>
                    ))}
                  </div>
                  <input
                    type="color"
                    value={activeColor}
                    onInput={(event) => setActiveColorValue(event.currentTarget.value)}
                    onChange={(event) => setActiveColorValue(event.currentTarget.value)}
                    title={t.shCustomColor}
                    aria-label={t.shCustomColor}
                    data-testid="shape-color-picker"
                    className="w-6 h-6 rounded bg-transparent border-0 p-0 shrink-0 cursor-pointer"
                  />
                  <input
                    type="text"
                    inputMode="text"
                    value={hexDraft}
                    onChange={(event) => setActiveColorValue(event.target.value)}
                    onBlur={() => { if (!normalizeHexColor(hexDraft)) setHexDraft(activeColor); }}
                    pattern="#?([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})"
                    maxLength={7}
                    aria-label={t.shHexColor}
                    data-testid="shape-color-hex"
                    aria-invalid={!normalizeHexColor(hexDraft)}
                    className="w-[76px] rounded-md border border-[#383838] bg-[#171717] px-1.5 py-1 text-center font-mono text-[10px] text-white focus:outline-none focus:border-[#438c6f]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={!fillEnabled}
                  onClick={() => setFillEnabled((enabled) => !enabled)}
                  className={`px-2 py-1 rounded-md border text-[10px] font-semibold transition ${fillEnabled ? 'bg-[#202020] border-[#383838] text-slate-300 hover:text-white' : 'bg-[#24795E]/20 border-[#438c6f] text-[#a4e3c4]'}`}
                >
                  {fillEnabled ? t.shNoFill : t.shEnableFill}
                </button>
                <div className="flex items-center gap-0.5 bg-[#202020] p-0.5 rounded-lg border border-[#383838]" role="group" aria-label={t.shOutlineStyle}>
                  {(['default', 'custom', 'none'] as ShapeStrokeMode[]).map((option) => {
                    const labels = { default: t.shOutlineDefault, custom: t.shOutlineCustom, none: t.shOutlineNone };
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={strokeMode === option}
                        onClick={() => setStrokeMode(option)}
                        className={`px-1.5 py-1 rounded-md text-[9px] font-medium transition ${strokeMode === option ? 'bg-[#24795E] text-white' : 'text-slate-400 hover:text-white'}`}
                      >
                        {labels[option]}
                      </button>
                    );
                  })}
                </div>
                <label className={`flex items-center gap-1 text-[10px] text-slate-400 ${strokeMode !== 'custom' ? 'opacity-50' : ''}`}>
                  <span>{t.shOutlineWidth}</span>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    step={1}
                    value={strokeWidth}
                    disabled={strokeMode !== 'custom'}
                    aria-label={t.shOutlineWidth}
                    onChange={(event) => setStrokeWidth(Number(event.target.value))}
                    className="w-16 accent-[#58b58a]"
                  />
                  <output className="w-6 text-center font-mono text-slate-300">{strokeWidth}</output>
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-xs no-scrollbar" role="group" aria-label={mode === 'shapes' ? t.shShapeCategories : t.shPatternCategories}>
            {mode === 'shapes'
              ? SHAPE_CATEGORIES.map((category) => {
                  const active = activeCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveCategory(category.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] whitespace-nowrap transition font-medium border inline-flex items-center gap-1 ${active ? '!bg-[#24795E] !text-white !border-[#24795E] font-bold shadow-2xs' : 'bg-[#202020] text-slate-400 hover:text-white border-[#383838]'}`}
                    >
                      <span>{isAr ? category.label : category.labelEn}</span>
                      <span className="text-[9px] font-mono opacity-75">{getCategoryShapeCount(category.id)}</span>
                    </button>
                  );
                })
              : PATTERN_CATEGORIES.map((category) => {
                  const active = patternCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPatternCategory(category.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] whitespace-nowrap transition font-medium border inline-flex items-center gap-1 ${active ? '!bg-[#24795E] !text-white !border-[#24795E] font-bold shadow-2xs' : 'bg-[#202020] text-slate-400 hover:text-white border-[#383838]'}`}
                    >
                      <span>{isAr ? category.nameAr : category.name}</span>
                      <span className="text-[9px] font-mono opacity-75">{getCategoryPatternCount(category.id)}</span>
                    </button>
                  );
                })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-3.5 py-1.5 border-b border-[#2e2e2e] bg-[#191919] shrink-0">
          <p className="flex min-w-0 items-center gap-1 text-[9px] text-slate-400" aria-live="polite">
            <Info className="w-3 h-3 shrink-0 text-[#85ccac]" aria-hidden="true" />
            <span className="truncate">{mode === 'shapes' ? t.shShapesFound.replace('{count}', String(filteredShapes.length)) : t.shPatternsFound.replace('{count}', String(filteredPatterns.length))}</span>
          </p>
          <p className="hidden sm:block text-[9px] text-slate-500 truncate">
            {mode === 'shapes' ? t.shTapToAdd : t.shPatternHint}
          </p>
        </div>

        {mode === 'shapes' ? (
          filteredShapes.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-slate-500 py-10">
              <Shapes className="w-8 h-8 text-slate-500" />
              <p className="text-xs font-semibold text-slate-300">{t.shNoResults}</p>
              <button type="button" onClick={clearFilters} className="px-3 py-1.5 rounded-lg bg-[#24795E]/20 text-[#a4e3c4] text-[10px] hover:bg-[#24795E]/35">{t.shResetFilters}</button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto p-3">
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {filteredShapes.map((shape) => (
                  <button
                    key={shape.id}
                    type="button"
                    data-shape-id={shape.id}
                    onClick={() => {
                      onSelectShape(shape, {
                        fill: previewFill,
                        strokeMode,
                        stroke: strokeColor,
                        strokeWidth,
                      });
                      onClose();
                    }}
                    title={`${isAr ? shape.nameAr : shape.name} · ${isAr ? shape.categoryAr : (SHAPE_CATEGORIES.find((category) => category.id === shape.category)?.labelEn || shape.category)} · ${t.shTapToAdd}`}
                    aria-label={isAr ? shape.nameAr : shape.name}
                    aria-description={`${isAr ? shape.categoryAr : shape.category} — ${t.shTapToAdd}`}
                    className="group aspect-square rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-[#2e2e2e] hover:border-[#24795E] transition flex flex-col items-center justify-center p-2 relative shadow-2xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#85ccac]"
                  >
                    <div className="flex w-full flex-1 items-center justify-center transition-transform group-hover:scale-110">
                      {renderShapePreview(shape)}
                    </div>
                    <span className="text-[9.5px] text-slate-400 group-hover:text-slate-100 font-medium truncate w-full text-center mt-1">
                      {isAr ? shape.nameAr : shape.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )
        ) : filteredPatterns.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-slate-500 py-10">
            <Grid className="w-8 h-8 text-slate-500" />
            <p className="text-xs font-semibold text-slate-300">{t.elemPatternsEmpty}</p>
            <button type="button" onClick={clearFilters} className="px-3 py-1.5 rounded-lg bg-[#24795E]/20 text-[#a4e3c4] text-[10px] hover:bg-[#24795E]/35">{t.shResetFilters}</button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto p-3">
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {filteredPatterns.map((item) => {
                const isSelected = selectedPatternId === item.id;
                const patternCategoryLabel = PATTERN_CATEGORIES.find((category) => category.id === item.category);
                const patternDescription = isAr ? item.descriptionAr : (patternCategoryLabel?.name || item.name);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-theme-art
                    data-pattern-id={item.id}
                    title={`${isAr ? item.nameAr : item.name} — ${patternDescription}`}
                    aria-label={`${isAr ? item.nameAr : item.name}. ${patternDescription}`}
                    onClick={() => {
                      setSelectedPatternId(item.id);
                      onSelectPattern?.(item);
                      onClose();
                    }}
                    className={`group relative aspect-square rounded-xl overflow-hidden border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#85ccac] ${isSelected ? 'border-[#24795E] ring-2 ring-[#24795E]/60 shadow-sm' : 'border-slate-800 hover:border-[#24795E]'}`}
                  >
                    <span
                      data-theme-art
                      aria-hidden="true"
                      className="absolute inset-0 block transition-transform duration-200 group-hover:scale-105"
                      style={{
                        backgroundImage: `url("${item.thumbnail}")`,
                        backgroundRepeat: item.type === 'svg-pattern' ? 'repeat' : 'no-repeat',
                        backgroundSize: item.type === 'svg-pattern' ? '44px 44px' : 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/75 px-1.5 py-1 text-start text-[9px] text-white backdrop-blur-sm">
                      <span className="block truncate font-semibold">{isAr ? item.nameAr : item.name}</span>
                      <span className="block truncate text-[8px] text-white/75">{patternDescription}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
