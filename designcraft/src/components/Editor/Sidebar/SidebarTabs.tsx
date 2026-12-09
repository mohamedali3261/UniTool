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
  Sliders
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
  labelEn: string;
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

  // Order follows usage flow: carton tools first on packaging projects, then content & page tools
  const TABS: TabItem[] = [
    ...(isPackaging
      ? [
          {
            id: 'carton' as SidebarTabType,
            label: isAr ? 'العلبة' : 'Box',
            labelEn: 'Box',
            icon: <Box className="w-4 h-4" strokeWidth={1.75} />,
            dividerAfter: true,
          },
        ]
      : []),
    { id: 'media', label: t.tabMedia, labelEn: 'Media', icon: <Image className="w-4 h-4" strokeWidth={1.75} />, dividerAfter: !isPackaging },
    { id: 'templates', label: t.tabTemplates, labelEn: 'Templates', icon: <LayoutTemplate className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'text', label: t.tabText, labelEn: 'Text', icon: <Type className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'elements', label: t.tabElements, labelEn: 'Elements', icon: <Shapes className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'background', label: t.tabBackground, labelEn: 'Background', icon: <Palette className="w-4 h-4" strokeWidth={1.75} /> },
    { id: 'layers', label: t.tabLayers, labelEn: 'Layers', icon: <Layers className="w-4 h-4" strokeWidth={1.75} /> }
  ];
  // Mobile Bottom Bar Navigation
  if (variant === 'bottom-bar') {
    return (
      <nav
        id="mobile-bottom-nav"
        className="fixed bottom-0 inset-x-0 h-14 bg-[#0B132B]/95 backdrop-blur-md border-t border-slate-800 flex items-center justify-around z-30 px-1 select-none md:hidden shadow-[0_-10px_25px_rgba(0,0,0,0.5)]"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <React.Fragment key={tab.id}>
              <button
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition min-h-[44px] ${
                  isActive
                    ? 'text-sky-400 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <div className={`p-1 rounded-lg transition ${isActive ? 'bg-sky-500/20 scale-110' : ''}`}>
                  {tab.icon}
                </div>
                <span className="text-[9px] tracking-tight truncate max-w-[44px]">{tab.label}</span>
              </button>
              {tab.dividerAfter && <div className="w-px h-8 bg-slate-700/70 mx-0.5 shrink-0" />}
            </React.Fragment>
          );
        })}

        {/* Quick Properties Button on Mobile */}
        {onToggleProperties && (
          <button
            type="button"
            onClick={onToggleProperties}
            title={isPropertiesOpen ? t.hideProps : t.showProps}
            aria-pressed={!!isPropertiesOpen}
            className={`flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition min-h-[44px] ${
              isPropertiesOpen
                ? 'text-amber-400 font-bold'
                : hasSelection
                ? 'text-amber-300 animate-pulse'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <div className={`p-1 rounded-lg transition ${isPropertiesOpen ? 'bg-amber-500/20 scale-110' : ''}`}>
              <Sliders className="w-4 h-4" />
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
      className="w-12 bg-[#0B132B] border-r border-slate-800 hidden md:flex flex-col items-center py-2 space-y-1 shrink-0 z-20 select-none"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <React.Fragment key={tab.id}>
            <button
              type="button"
              onClick={() => onSelectTab(tab.id)}
              title={`${tab.label} (${tab.labelEn})`}
              className={`w-10 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 transition ${
                isActive
                  ? 'dc-rail-active bg-[#1C2541] text-sky-400 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-[#1C2541]/40'
              }`}
            >
              <div>{tab.icon}</div>
              <span className="text-[8.5px] leading-tight tracking-tight truncate max-w-[38px]">{tab.label}</span>
            </button>
            {tab.dividerAfter && <div className="w-6 h-px bg-slate-700/60 my-1" />}
          </React.Fragment>
        );
      })}

      {onToggleProperties && (
        <>
          <div className="w-6 h-px bg-slate-700/60 my-1" />
          <button
            type="button"
            onClick={onToggleProperties}
            title={`${t.tabProperties} (${isPropertiesOpen ? t.hideProps : t.showProps})`}
            aria-label={isPropertiesOpen ? t.hideProps : t.showProps}
            aria-pressed={!!isPropertiesOpen}
            className={`w-10 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 transition ${
              isPropertiesOpen
                ? 'dc-rail-active bg-[#1C2541] text-sky-400 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-[#1C2541]/40'
            }`}
          >
            <div>
              <Sliders className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <span className="text-[8.5px] leading-tight tracking-tight truncate max-w-[38px]">{t.tabProperties}</span>
          </button>
        </>
      )}
    </aside>
  );
};
