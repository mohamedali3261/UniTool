import React from 'react';
import { SidebarTabType } from '../../../types';
import {
  Box,
  Type,
  Shapes,
  LayoutTemplate,
  Image,
  Palette,
  Layers,
  Sliders,
  WandSparkles,
  MoreHorizontal
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';

interface SidebarTabsProps {
  activeTab: SidebarTabType | null;
  onSelectTab: (tab: SidebarTabType) => void;
  isPackaging?: boolean;
  variant?: 'rail' | 'bottom-bar';
  hasSelection?: boolean;
  onToggleProperties?: () => void;
  isPropertiesOpen?: boolean;
}

interface TabItem {
  id: SidebarTabType;
  label: string;
  icon: React.ReactNode;
  // Visual divider after this tab: separates "insert content" tools from "page" tools
  dividerAfter?: boolean;
}

export const SidebarTabs: React.FC<SidebarTabsProps> = ({
  activeTab,
  onSelectTab,
  isPackaging,
  variant = 'rail',
  hasSelection,
  onToggleProperties,
  isPropertiesOpen
}) => {
  const { lang, t } = useDcLang();
  const isAr = lang === 'ar';
  const [isMoreOpen, setIsMoreOpen] = React.useState(false);
  const moreMenuRef = React.useRef<HTMLDivElement | null>(null);
  const moreButtonRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    if (!isMoreOpen || variant !== 'bottom-bar') return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !moreMenuRef.current?.contains(event.target)) {
        setIsMoreOpen(false);
      }
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [isMoreOpen, variant]);

  React.useEffect(() => {
    setIsMoreOpen(false);
  }, [activeTab]);

  // Order follows usage flow: carton tools first on packaging projects, then content & page tools
  const TABS: TabItem[] = [
    ...(isPackaging
      ? [
          {
            id: 'carton' as SidebarTabType,
            label: isAr ? 'العلبة' : 'Box',
            icon: <Box className="w-4 h-4" strokeWidth={1.6} />,
            dividerAfter: true,
          },
        ]
      : []),
    { id: 'media', label: t.tabMedia, icon: <Image className="w-4 h-4" strokeWidth={1.6} />, dividerAfter: !isPackaging },
    { id: 'templates', label: t.tabTemplates, icon: <LayoutTemplate className="w-4 h-4" strokeWidth={1.6} /> },
    { id: 'text', label: t.tabText, icon: <Type className="w-4 h-4" strokeWidth={1.6} /> },
    { id: 'elements', label: t.tabElements, icon: <Shapes className="w-4 h-4" strokeWidth={1.6} /> },
    { id: 'background', label: t.tabBackground, icon: <Palette className="w-4 h-4" strokeWidth={1.6} /> },
    { id: 'design', label: t.tabDesign, icon: <WandSparkles className="w-4 h-4" strokeWidth={1.6} /> },
    { id: 'layers', label: t.tabLayers, icon: <Layers className="w-4 h-4" strokeWidth={1.6} /> }
  ];
  const mobilePrimaryIds: SidebarTabType[] = isPackaging
    ? ['carton', 'media', 'templates', 'text', 'elements']
    : ['media', 'templates', 'text', 'elements', 'layers'];
  const mobilePrimaryTabs = TABS.filter((tab) => mobilePrimaryIds.includes(tab.id));
  const mobileMoreTabs = TABS.filter((tab) => !mobilePrimaryIds.includes(tab.id));
  const moreLabel = isAr ? 'المزيد' : 'More';
  const activeMoreTab = mobileMoreTabs.find((tab) => tab.id === activeTab);

  // Mobile Bottom Bar Navigation
  if (variant === 'bottom-bar') {
    return (
      <nav
        id="mobile-bottom-nav"
        dir={isAr ? 'rtl' : 'ltr'}
        aria-label={isAr ? 'أدوات التصميم' : 'Design tools'}
        className="fixed bottom-0 inset-x-0 h-14 bg-[#2c2c2c]/95 backdrop-blur-md border-t border-[#3e3e3e] flex items-center justify-around z-30 px-1 select-none md:hidden shadow-[0_-10px_25px_rgba(0,0,0,0.45)]"
      >
        {mobilePrimaryTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`sidebar-tab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              title={tab.label}
              aria-pressed={isActive}
              className={`min-w-0 flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition min-h-[44px] ${
                isActive
                  ? 'text-[#85ccac] font-bold'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <div className={`p-1 rounded-lg transition ${isActive ? 'bg-[#24795e]/25 scale-105' : ''}`}>
                {tab.icon}
              </div>
              <span className="text-[9px] tracking-tight truncate max-w-[44px]">{tab.label}</span>
            </button>
          );
        })}

        {mobileMoreTabs.length > 0 && (
          <div
            ref={moreMenuRef}
            className="relative min-w-0 flex-1"
            onBlur={(event) => {
              if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
                setIsMoreOpen(false);
              }
            }}
          >
            <button
              ref={moreButtonRef}
              type="button"
              title={activeMoreTab ? `${moreLabel}: ${activeMoreTab.label}` : moreLabel}
              aria-label={moreLabel}
              aria-description={activeMoreTab ? `${isAr ? 'التبويب المحدد' : 'Active tab'}: ${activeMoreTab.label}` : undefined}
              aria-expanded={isMoreOpen}
              aria-controls="mobile-nav-more-menu"
              onClick={() => setIsMoreOpen((open) => !open)}
              className={`relative flex min-h-[44px] w-full flex-col items-center justify-center rounded-xl py-1 transition ${
                isMoreOpen || activeMoreTab
                  ? 'font-bold text-[#85ccac]'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <div className={`rounded-lg p-1 transition ${isMoreOpen || activeMoreTab ? 'bg-[#24795e]/25 scale-105' : ''}`}>
                <MoreHorizontal className="w-4 h-4" strokeWidth={1.6} />
              </div>
              <span className="max-w-[44px] truncate text-[9px] tracking-tight">{moreLabel}</span>
              {activeMoreTab && <span aria-hidden="true" className="absolute right-1/2 top-1 h-1 w-1 translate-x-1/2 rounded-full bg-[#85ccac]" />}
            </button>
            <div
              id="mobile-nav-more-menu"
              role="group"
              aria-label={isAr ? 'تبويبات إضافية' : 'Additional tabs'}
              hidden={!isMoreOpen}
              className={`absolute bottom-full z-50 mb-2 grid grid-cols-2 gap-1.5 rounded-xl border border-[#3e3e3e] bg-[#252525] p-2 shadow-[0_12px_30px_rgba(0,0,0,0.55)] ${isAr ? 'left-0' : 'right-0'}`}
              style={{ width: 'min(240px, calc(100vw - 16px))', display: isMoreOpen ? 'grid' : 'none' }}
            >
              {mobileMoreTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setIsMoreOpen(false);
                      onSelectTab(tab.id);
                      moreButtonRef.current?.focus();
                    }}
                    className={`flex min-h-[44px] min-w-0 items-center gap-2 rounded-lg border px-2 py-1.5 text-start text-[11px] transition ${
                      isActive
                        ? 'border-[#438c6f] bg-[#24795e]/25 font-bold text-[#85ccac]'
                        : 'border-transparent text-[#d1d5db] hover:border-[#438c6f]/60 hover:bg-[#303030] hover:text-white'
                    }`}
                  >
                    <span className="shrink-0">{tab.icon}</span>
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Properties Button on Mobile */}
        {onToggleProperties && (
          <button
            type="button"
            onClick={onToggleProperties}
            title={isPropertiesOpen ? t.hideProps : t.showProps}
            aria-pressed={!!isPropertiesOpen}
            className={`min-w-0 flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition min-h-[44px] ${
              isPropertiesOpen
                ? 'text-[#85ccac] font-bold'
                : hasSelection
                ? 'text-[#438c6f]'
                : 'text-[#b3b3b3] hover:text-white'
            }`}
          >
            <div className={`p-1 rounded-lg transition ${isPropertiesOpen ? 'bg-[#24795e]/25 scale-105' : ''}`}>
              <Sliders className="w-4 h-4" strokeWidth={1.6} />
            </div>
            <span className="text-[9px] tracking-tight truncate max-w-[44px]">{t.tabProperties}</span>
          </button>
        )}
      </nav>
    );
  }

  // Desktop Vertical Rail
  return (
    <aside
      id="sidebar-nav-tabs"
      className="w-[52px] bg-[#2c2c2c] border-r border-[#3e3e3e] hidden md:flex flex-col items-center py-1.5 space-y-1 shrink-0 z-20 select-none"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <React.Fragment key={tab.id}>
            <button
              type="button"
              data-testid={`sidebar-tab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              title={tab.label}
              className={`w-11 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 transition ${
                isActive
                  ? 'dc-rail-active bg-[#24795e]/22 text-[#85ccac] font-semibold'
                  : 'text-[#b3b3b3] hover:text-white hover:bg-[#383838]'
              }`}
            >
              <div>{tab.icon}</div>
              <span className="text-[8.5px] leading-tight tracking-tight truncate max-w-[42px]">{tab.label}</span>
            </button>
            {tab.dividerAfter && <div className="w-6 h-px bg-white/10 my-1" />}
          </React.Fragment>
        );
      })}

      {onToggleProperties && (
        <>
          <div className="w-6 h-px bg-white/10 my-1" />
          <button
            type="button"
            onClick={onToggleProperties}
            title={`${t.tabProperties} — ${isPropertiesOpen ? t.hideProps : t.showProps}`}
            aria-label={isPropertiesOpen ? t.hideProps : t.showProps}
            aria-pressed={!!isPropertiesOpen}
            className={`w-11 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 transition ${
              isPropertiesOpen
                ? 'dc-rail-active bg-[#24795e]/22 text-[#85ccac] font-semibold'
                : 'text-[#b3b3b3] hover:text-white hover:bg-[#383838]'
            }`}
          >
            <div>
              <Sliders className="w-4 h-4" strokeWidth={1.6} />
            </div>
            <span className="text-[8.5px] leading-tight tracking-tight truncate max-w-[42px]">{t.tabProperties}</span>
          </button>
        </>
      )}
    </aside>
  );
};
