import React, { useState, useMemo, useEffect } from 'react';
import {
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORIES,
  GOOGLE_PLAY_CATEGORIES,
  DesignTemplate,
  TemplateCategory
} from '../../../data/templates';
import { Search, LayoutTemplate, X, Zap, Smartphone, Star, Box, Sparkles, Plus } from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';
import type { CartonSize } from '../../../packaging/geometry';
import type { ArtworkOptions } from '../../../packaging/artwork';
import { BoxPreview } from '../../../packaging/BoxPreview';
import { TemplatePreview } from '../../Common/TemplatePreview';

interface TemplatesTabProps {
  onApplyTemplate: (template: DesignTemplate) => void;
  onAddTemplateAsFrame?: (template: DesignTemplate) => void;
  onAddGooglePlayStarterSet?: () => void;
  packagingSize?: CartonSize | null;
  onApplyCartonTheme?: (artwork: ArtworkOptions) => void;
}

const PACKAGING_BRAND_THEMES: Array<{
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  artwork: ArtworkOptions;
}> = [
  {
    id: 'emerald-atelier',
    titleAr: 'حديقة الزمرد الفاخرة',
    titleEn: 'Emerald Botanical Atelier',
    descAr: 'تغليف عطور وعناية طبيعية بهوية زمردية وذهبية',
    descEn: 'Botanical emerald & warm gold perfume styling',
    artwork: {
      style: 'emerald',
      brand: 'BOTANICA',
      product: 'VERDANT ELIXIR',
      accent: '#c9d5ab',
      ml: 50,
    },
  },
  {
    id: 'noir-gold',
    titleAr: 'نوار ملكي ذهبي',
    titleEn: 'Royal Noir & Gold',
    descAr: 'إصدار ليلي فاخر بتفاصيل ذهبية كلاسيكية',
    descEn: 'Luxury dark edition with classic gold foil accents',
    artwork: {
      style: 'noir',
      brand: 'MAISON NOIR',
      product: 'NOCTURNE OUD',
      accent: '#d6b77b',
      ml: 100,
    },
  },
  {
    id: 'velvet-rose',
    titleAr: 'وردة مخملية ناعمة',
    titleEn: 'Velvet Rose Beauty',
    descAr: 'مثالي لمستحضرات التجميل والسيروم والعطور الزهرية',
    descEn: 'Tailored for cosmetics, serums & floral scents',
    artwork: {
      style: 'rose',
      brand: 'ATELIER ROSE',
      product: 'VELVET BLOOM',
      accent: '#883e54',
      ml: 30,
    },
  },
  {
    id: 'artisan-kraft',
    titleAr: 'كرافت حرفي طبيعي',
    titleEn: 'Artisan Kraft Stock',
    descAr: 'خامة كرافت دافئة للشموع والقهوة والمنتجات اليدوية',
    descEn: 'Warm kraft board for candles, specialty goods & food',
    artwork: {
      style: 'emerald',
      brand: 'TERRA CRAFT',
      product: 'HAND POURED',
      descriptor: 'SMALL BATCH',
      quantity: '100% NATURAL',
      accent: '#24795e',
      stock: 'kraft',
      ml: 50,
    },
  },
  {
    id: 'specialty-roast',
    titleAr: 'محمصة قهوة مختصة',
    titleEn: 'Specialty Coffee Box',
    descAr: 'هوية جريئة لعلب القهوة والشاي والشوكولاتة',
    descEn: 'Bold identity for coffee, cacao & gourmet boxes',
    artwork: {
      style: 'noir',
      brand: 'ROASTERY CO.',
      product: 'SINGLE ORIGIN',
      descriptor: 'ARABICA BEANS',
      quantity: 'NET WT 250G',
      accent: '#d99b52',
      ml: 100,
    },
  },
  {
    id: 'patisserie-rose',
    titleAr: 'باتيسري وحلويات فاخرة',
    titleEn: 'Fine Patisserie Box',
    descAr: 'تصميم أنيق لعلب الحلويات والهدايا والمخبوزات',
    descEn: 'Refined layout for bakery, sweets & gift boxes',
    artwork: {
      style: 'rose',
      brand: 'LA PATISSERIE',
      product: 'ARTISAN SWEETS',
      descriptor: 'FRESHLY BAKED',
      quantity: 'GIFT EDITION',
      accent: '#9f3a56',
      ml: 50,
    },
  },
];

const GP_CATEGORY_IDS = new Set<string>(GOOGLE_PLAY_CATEGORIES);
const MAIN_CATEGORIES = TEMPLATE_CATEGORIES.filter((c) => c.id === 'all' || !GP_CATEGORY_IDS.has(c.id));

export const TemplatesTab: React.FC<TemplatesTabProps> = ({
  onApplyTemplate,
  onAddTemplateAsFrame,
  onAddGooglePlayStarterSet,
  packagingSize,
  onApplyCartonTheme,
}) => {
  const { t, lang } = useDcLang();
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { const ids = JSON.parse(localStorage.getItem('designcraft-template-favorites') || '[]'); return Array.isArray(ids) ? ids.filter((id: unknown) => typeof id === 'string' && TEMPLATE_CATALOG.some(t => t.id === id)) : []; } catch { return []; }
  });
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [orientation, setOrientation] = useState('all');
  const [storageFailed, setStorageFailed] = useState(false);
  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<{ ids: string[]; failed: boolean }>).detail;
      if (detail) { setFavorites(detail.ids); setStorageFailed(detail.failed); }
    };
    window.addEventListener('designcraft:template-favorites', sync);
    return () => window.removeEventListener('designcraft:template-favorites', sync);
  }, []);
  const toggleFavorite = (id: string) => {
    const ids = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
    let failed = false;
    try { localStorage.setItem('designcraft-template-favorites', JSON.stringify(ids)); } catch { failed = true; }
    setFavorites(ids); setStorageFailed(failed);
    window.dispatchEvent(new CustomEvent('designcraft:template-favorites', { detail: { ids, failed } }));
  };
  const [category, setCategory] = useState<TemplateCategory | 'all'>('all');

  const filtered = useMemo(() => {
    return TEMPLATE_CATALOG.filter((tpl) => {
      // Google Play is presented as one coordinated, multi-frame starter set below.
      if (GP_CATEGORY_IDS.has(tpl.cat)) return false;
      if (favoriteOnly && !favorites.includes(tpl.id)) return false;
      if (orientation === 'landscape' && tpl.baseW <= tpl.baseH) return false;
      if (orientation === 'portrait' && tpl.baseW >= tpl.baseH) return false;
      if (orientation === 'square' && tpl.baseW !== tpl.baseH) return false;
      if (category !== 'all' && tpl.cat !== category) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase().trim();
      return (
        tpl.nameAr.toLowerCase().includes(q) ||
        tpl.nameEn.toLowerCase().includes(q) ||
        (tpl.descAr || '').toLowerCase().includes(q) ||
        (tpl.descEn || '').toLowerCase().includes(q)
      );
    });
  }, [query, category, favoriteOnly, favorites, orientation]);

  const groups = useMemo(
    () =>
      TEMPLATE_CATEGORIES.filter((c) => c.id !== 'all')
        .map((cat) => ({ cat, items: filtered.filter((tpl) => tpl.cat === cat.id) }))
        .filter((g) => g.items.length > 0),
    [filtered]
  );

  const catCount = (id: string) =>
    id === 'all'
      ? TEMPLATE_CATALOG.filter((template) => !GP_CATEGORY_IDS.has(template.cat)).length
      : TEMPLATE_CATALOG.filter((template) => template.cat === id).length;
  const googlePlaySearchTerms = [
    'google', 'play', 'android', 'store', 'listing', 'icon', 'feature', 'phone', 'foldable', 'screenshot',
    'جوجل', 'بلاي', 'متجر', 'تطبيق', 'أيقونة', 'ايقونة', 'هاتف', 'لقطة', 'قابل', 'طي', 'ترويجية',
  ];
  const googlePlaySearchMatches = !query.trim() || googlePlaySearchTerms.some((term) =>
    term.includes(query.trim().toLocaleLowerCase()) || query.trim().toLocaleLowerCase().includes(term),
  );
  const showGooglePlayBoard = Boolean(
    onAddGooglePlayStarterSet && category === 'all' && !favoriteOnly && googlePlaySearchMatches,
  );

  if (packagingSize && onApplyCartonTheme) {
    const q = query.trim().toLowerCase();
    const visibleThemes = PACKAGING_BRAND_THEMES.filter(
      (th) =>
        !q ||
        th.titleAr.toLowerCase().includes(q) ||
        th.titleEn.toLowerCase().includes(q) ||
        th.descAr.toLowerCase().includes(q) ||
        th.descEn.toLowerCase().includes(q)
    );
    return (
      <div className="dc-carton-themes-panel" data-testid="packaging-templates-panel" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="dc-carton-tab-hero">
          <div className="dc-carton-tab-hero__badge">
            <Box className="w-4 h-4" />
            <span>{isAr ? 'قوالب وهويات العلب الجاهزة' : 'Carton Brand Themes'}</span>
          </div>
          <p className="dc-carton-tab-hero__desc">
            {isAr
              ? 'قوالب مصممة خصيصًا لتوزيع الألوان والشعارات على أوجه العلبة مع الحفاظ التام على خطوط القص والطي ومقاساتك الحالية.'
              : 'Multi-face packaging themes fitted automatically to your exact carton dimensions while preserving cut & fold dielines.'}
          </p>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute end-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? 'ابحث في قوالب العلب...' : 'Search carton themes...'}
            className="dc-carton-theme-search"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="dc-carton-themes-grid">
          {visibleThemes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              data-testid={`carton-theme-${theme.id}`}
              className="dc-carton-theme-card"
              onClick={() => onApplyCartonTheme(theme.artwork)}
            >
              <div className="dc-carton-theme-card__preview" data-theme-art>
                <BoxPreview size={packagingSize} artwork={theme.artwork} />
              </div>
              <div className="dc-carton-theme-card__meta">
                <strong>{isAr ? theme.titleAr : theme.titleEn}</strong>
                <small>{isAr ? theme.descAr : theme.descEn}</small>
                <span className="dc-carton-theme-card__cta">
                  <Sparkles className="w-3 h-3" />
                  {isAr ? 'تطبيق الهوية على العلبة' : 'Apply to carton'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="space-y-1">
        <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
          <LayoutTemplate className="w-3.5 h-3.5 text-[#85ccac]" />
          <span>{t.tplTitle}</span>
        </h3>
        <p className="text-[10px] text-slate-400">{t.tplDesc}</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute end-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.tplSearch}
          className="w-full bg-[#202020] border border-[#383838] rounded-xl ps-8 pe-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#438c6f]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button type="button" aria-pressed={favoriteOnly} onClick={() => setFavoriteOnly(!favoriteOnly)} className={`flex items-center gap-1 rounded-lg border p-2 text-xs ${favoriteOnly ? 'bg-amber-500 text-slate-950' : 'border-[#383838] text-slate-300'}`}><Star className="h-3 w-3" />{lang === 'ar' ? 'المفضلة' : 'Favorites'}</button>
        <select aria-label={lang === 'ar' ? 'اتجاه القالب' : 'Template orientation'} value={orientation} onChange={e => setOrientation(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#383838] bg-[#202020] p-2 text-xs text-white">
          <option value="all">{lang === 'ar' ? 'كل الأشكال' : 'All orientations'}</option>
          <option value="landscape">{lang === 'ar' ? 'أفقي' : 'Landscape'}</option>
          <option value="portrait">{lang === 'ar' ? 'رأسي' : 'Portrait'}</option>
          <option value="square">{lang === 'ar' ? 'مربع' : 'Square'}</option>
        </select>
      </div>
      {storageFailed && <p role="status" className="text-xs text-amber-300">{lang === 'ar' ? 'المفضلة متاحة مؤقتًا؛ تعذر حفظها في المتصفح.' : 'Favorites are temporary; browser storage is unavailable.'}</p>}
      <p className="rounded-lg border border-[#438c6f]/40 bg-[#24795e]/15 p-2 text-[10px] leading-relaxed text-[#85ccac]">{lang === 'ar' ? 'قوالب الطباعة بمقاسات مقترحة عند 300 DPI. اختر المقاس نفسه في المطبعة وراجع النصوص. لا تشمل نزيفًا أو مسارات قص تلقائية. أمام وخلف الكارت قالبان منفصلان.' : 'Print templates use suggested sizes at 300 DPI. Set matching dimensions at your printer and review text. No automatic bleed or die-cut paths. Card fronts and backs are separate templates.'}</p>
      {/* Category pills */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {MAIN_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id as TemplateCategory | 'all')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-medium whitespace-nowrap transition flex items-center gap-1 ${
              category === cat.id
                ? 'bg-[#24795e] text-white font-bold shadow-sm'
                : 'bg-[#202020] text-slate-400 hover:text-white border border-[#383838]'
            }`}
          >
            <span>{lang === 'ar' ? cat.nameAr : cat.nameEn}</span>
            <span className={`text-[9px] px-1 py-0.5 rounded-full font-mono ${category === cat.id ? 'bg-white/20 text-white' : 'bg-[#2c2c2c] text-slate-400'}`}>
              {catCount(cat.id)}
            </span>
          </button>
        ))}
      </div>

      {/* One unified Google Play starter board: distinct editable artboards for each required slot. */}
      {showGooglePlayBoard && onAddGooglePlayStarterSet && (
        <section className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-[#13261f] to-[#202020] p-2.5 space-y-2" data-testid="google-play-starter-board">
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-[#24795e]/30 text-[#9be0bb] flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-[11px] font-bold text-white">{isAr ? 'قالب أصول Google Play الموحّد' : 'Unified Google Play Asset Board'}</h4>
              <p className="mt-0.5 text-[9px] leading-relaxed text-slate-300">
                {isAr
                  ? 'مجموعة واحدة تضم خانات الأيقونة والصورة الترويجية والهاتف والقابل للطي، مرتبة معًا كلوحات منفصلة قابلة للتحرير.'
                  : 'One coordinated set for the icon, feature graphic, phone and foldable slots, arranged together as separate editable frames.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5" aria-label={isAr ? 'معاينة خانات أصول Google Play الأربع' : 'Preview of the four Google Play asset slots'}>
            <div className="min-h-[62px] rounded-lg border border-white/10 bg-black/20 p-1.5 flex items-center gap-2">
              <div className="h-8 w-8 shrink-0 rounded-lg border border-white/15 bg-gradient-to-br from-indigo-500 to-cyan-400 shadow-inner" />
              <div className="min-w-0"><div className="text-[9px] font-semibold text-slate-100">{isAr ? 'أيقونة التطبيق' : 'App icon'}</div><div className="text-[8px] text-slate-400">512 × 512</div></div>
            </div>
            <div className="min-h-[62px] rounded-lg border border-white/10 bg-black/20 p-1.5 flex items-center gap-2">
              <div className="h-6 w-12 shrink-0 rounded border border-white/15 bg-gradient-to-r from-violet-500/80 to-cyan-400/80" />
              <div className="min-w-0"><div className="text-[9px] font-semibold text-slate-100">{isAr ? 'الصورة الترويجية' : 'Feature graphic'}</div><div className="text-[8px] text-slate-400">1024 × 500</div></div>
            </div>
            <div className="min-h-[62px] rounded-lg border border-white/10 bg-black/20 p-1.5 flex items-center gap-2">
              <div className="flex shrink-0 items-end gap-1"><div className="h-8 w-4 rounded border border-cyan-200/40 bg-cyan-500/25" /><div className="h-5 w-8 rounded border border-indigo-200/40 bg-indigo-500/25" /></div>
              <div className="min-w-0"><div className="text-[9px] font-semibold text-slate-100">{isAr ? 'لقطات الهاتف' : 'Phone screenshots'}</div><div className="text-[8px] text-slate-400">9:16 · 16:9</div></div>
            </div>
            <div className="min-h-[62px] rounded-lg border border-white/10 bg-black/20 p-1.5 flex items-center gap-2">
              <div className="flex shrink-0 items-end gap-1"><div className="h-6 w-6 rounded border border-emerald-200/40 bg-emerald-500/20" /><div className="h-5 w-7 rounded border border-emerald-200/40 bg-emerald-500/20" /><div className="h-8 w-4 rounded border border-emerald-200/40 bg-emerald-500/20" /></div>
              <div className="min-w-0"><div className="text-[9px] font-semibold text-slate-100">{isAr ? 'لقطات الأجهزة القابلة للطي' : 'Foldable screenshots'}</div><div className="text-[8px] text-slate-400">1:1 · 4:3 · 10:16</div></div>
            </div>
          </div>

          <button
            type="button"
            onClick={onAddGooglePlayStarterSet}
            data-testid="google-play-create-board"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#24795e] px-2.5 py-2 text-[10px] font-bold text-white transition hover:bg-[#1d634b]"
          >
            <Plus className="w-3.5 h-3.5" />
            {isAr ? 'إنشاء المجموعة القابلة للتحرير' : 'Create editable Google Play set'}
          </button>
        </section>
      )}

      {/* Template cards grouped by section */}
      {filtered.length === 0 && !showGooglePlayBoard ? (
        <div className="p-8 text-center rounded-2xl bg-[#202020] border border-dashed border-[#383838] space-y-2">
          <LayoutTemplate className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-300">{t.tplNoResults}</p>
          <button
            type="button"
            onClick={() => { setQuery(''); setCategory('all'); setOrientation('all'); setFavoriteOnly(false); }}
            className="text-xs text-[#85ccac] hover:underline font-bold"
          >
            {t.resetFilters || 'RESET'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(({ cat, items }) => (
            <section key={cat.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h4 className="text-[10px] font-bold text-slate-300 flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#438c6f]" />
                  <span className="truncate">{lang === 'ar' ? cat.nameAr : cat.nameEn}</span>
                </h4>
                <span className="text-[9px] text-slate-500 font-mono shrink-0">{items.length}</span>
              </div>

              <div className="dc-template-grid">
                {items.map((tpl) => (
                  <article key={tpl.id} className="dc-template-card" data-template-id={tpl.id}>
                    <button
                      type="button"
                      onClick={() => onApplyTemplate(tpl)}
                      className="dc-template-apply group text-start w-full"
                      title={lang === 'ar' ? tpl.descAr : tpl.descEn}
                      aria-label={`${lang === 'ar' ? 'معاينة وتطبيق' : 'Preview and apply'} ${lang === 'ar' ? tpl.nameAr : tpl.nameEn}`}
                    >
                      <div className="relative">
                        <TemplatePreview tpl={tpl} />
                        {tpl.isNew && (
                          <span className="dc-template-new-badge">
                            <Sparkles className="h-2.5 w-2.5" />
                            {t.tplNew}
                          </span>
                        )}
                        <div className="dc-template-apply-overlay">
                          <span>
                            <Zap className="h-3 w-3" />
                            {t.tplApply}
                          </span>
                        </div>
                      </div>

                      <div className="dc-template-card__meta">
                        <h4 className="dc-template-card__title">
                          {lang === 'ar' ? tpl.nameAr : tpl.nameEn}
                        </h4>
                        <p className="dc-template-card__description">
                          {lang === 'ar' ? tpl.descAr : tpl.descEn}
                        </p>
                        <div className="dc-template-card__details">
                          <span dir="ltr">{tpl.baseW} × {tpl.baseH}</span>
                          <span>{tpl.objects.length} {t.tplObjects}</span>
                        </div>
                        {tpl.print && (
                          <p className="dc-template-card__print">
                            {tpl.print.widthMm} × {tpl.print.heightMm} mm · 300 DPI
                          </p>
                        )}
                        <span className="dc-template-card__apply-hint">
                          <Zap className="h-3 w-3" />
                          {t.tplApply}
                        </span>
                      </div>
                    </button>

                    {onAddTemplateAsFrame && (
                      <button
                        type="button"
                        data-testid={`add-template-frame-${tpl.id}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          onAddTemplateAsFrame(tpl);
                        }}
                        className="dc-template-card__frame"
                        title={isAr ? 'إضافة هذا القالب كتصميم/لوحة جديدة بدون مسح الموجود' : 'Add template as a new frame alongside current designs'}
                      >
                        <Plus className="h-3 w-3 shrink-0" />
                        <span className="truncate">{isAr ? 'إضافة كتصميم جديد' : 'Add as New Frame'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`${lang === 'ar' ? 'تفضيل' : 'Favorite'} ${lang === 'ar' ? tpl.nameAr : tpl.nameEn}`}
                      aria-pressed={favorites.includes(tpl.id)}
                      onClick={() => toggleFavorite(tpl.id)}
                      className="dc-template-card__favorite"
                    >
                      <Star className="h-3.5 w-3.5" fill={favorites.includes(tpl.id) ? 'currentColor' : 'none'} />
                    </button>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="text-[9px] text-slate-600 leading-relaxed pt-1">
        {t.tplHint}
      </p>
    </div>
  );
};
