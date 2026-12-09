import {DesignerThemeToggle} from '../Common/DesignerThemeToggle';
import {isPackagingProject} from '../../packaging/projectScope';
import { SiteNavbar } from '../../../../src/components/SiteNavbar';
import {PackagingPage} from '../../packaging/PackagingPage';
import { StorageManager } from './StorageManager';
import { STORAGE_CHANGED_EVENT, removeProject } from '../../utils/projectStorage';
import React, { useState, useEffect, useRef } from 'react';
import { ProjectItem, DimensionPreset } from '../../types';
import { DIMENSION_PRESETS } from '../../data/presets';
import { TEMPLATE_CATALOG, type DesignTemplate } from '../../data/templates';
import { PresetSilhouette } from './PresetSilhouette';
import {
  getSavedProjects,
  saveProjectToStorage
} from '../../utils/fabricHelpers';
import {
  Sparkles,
  ArrowRight,
  Maximize2,
  Lock,
  Unlock,
  Search,
  Clock,
  Trash2,
  Copy,
  FolderOpen,
  ArrowUpDown,
  Sliders,
  Plus,
  X,
  Upload,
  Database,
  Box,
  LayoutTemplate,
  ArrowUpLeft,
  LayoutGrid,
  Ruler
} from "lucide-react";
import { type PackagingSectionView } from '../../packaging/PackagingPage';
import { setDcLang, useDcLang } from '../../hooks/useDcLang';
import { ToolsMenu } from '../../../../src/components/ToolsMenu';

interface NewDesignScreenProps {
  onSelectPreset: (preset: DimensionPreset) => void;
  onCreateCustom: (data: {
    title: string;
    width: number;
    height: number;
    backgroundColor: string;
  }) => void;
  onOpenProject: (project: ProjectItem) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}


export const NewDesignScreen: React.FC<NewDesignScreenProps> = ({
  onSelectPreset,
  onCreateCustom,
  onOpenProject,
  onShowToast
}) => {
  const { lang, t } = useDcLang();

  type DashboardPage = 'create' | 'projects' | 'storage' | 'packaging' | 'packaging-projects';
  const pageFromHash = (): DashboardPage => {
    const page = window.location.hash.slice(1);
    return ['projects', 'storage', 'packaging', 'packaging-projects'].includes(page)
      ? (page as DashboardPage)
      : 'create';
  };
  const [activeTab, setTab] = useState<DashboardPage>(pageFromHash);
  const [lastStudio, setLastStudio] = useState<'design' | 'packaging'>(() => {
    const init = pageFromHash();
    return init === 'packaging' || init === 'packaging-projects' ? 'packaging' : 'design';
  });
  const [designSection, setDesignSection] = useState<'all' | 'templates' | 'dimensions' | 'saved'>('all');
  const [pkgSection, setPkgSection] = useState<PackagingSectionView>('all');

  const studioMode: 'design' | 'packaging' =
    activeTab === 'packaging' || activeTab === 'packaging-projects'
      ? 'packaging'
      : activeTab === 'create' || activeTab === 'projects'
        ? 'design'
        : lastStudio;

  const setActiveTab = (page: DashboardPage) => {
    if (page === 'packaging' || page === 'packaging-projects') {
      setLastStudio('packaging');
    } else if (page === 'create' || page === 'projects') {
      setLastStudio('design');
    }
    window.location.hash = page;
    setTab(page);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const changed = () => {
      const next = pageFromHash();
      setTab(next);
      if (next === 'packaging' || next === 'packaging-projects') setLastStudio('packaging');
      else if (next === 'create' || next === 'projects') setLastStudio('design');
    };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  const [customWidth, setCustomWidth] = useState<number>(1080);
  const [customHeight, setCustomHeight] = useState<number>(1080);
  const [customTitle, setCustomTitle] = useState<string>('');
  const [selectedBg, setSelectedBg] = useState<string>('#FFFFFF');
  const [aspectLocked, setAspectLocked] = useState<boolean>(false);
  const [aspectRatioVal, setAspectRatioVal] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [graphicUnit, setGraphicUnit] = useState<'px' | 'cm'>('px');
  const [graphicTplCat, setGraphicTplCat] = useState<string>('all');
  const [graphicTplSearch, setGraphicTplSearch] = useState<string>('');
  const PX_PER_CM_300DPI = 118.11;

  // Saved projects
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [projectSearch, setProjectSearch] = useState<string>('');
  const [projectSort, setProjectSort] = useState<'newest' | 'oldest' | 'name'>('newest');

  // Direction follows the chosen language (Arabic = RTL) — truncation & alignment stay correct
  const dir: string = lang === 'ar' ? 'rtl' : 'ltr';

  // True-shape mini preview: measure the preview stage and fit the ratio inside it
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 0, h: 116 });
  useEffect(() => {
    const el = previewStageRef.current;
    if (!el) return;
    const update = () => setStageSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeTab]);
  const pw = Math.max(1, customWidth);
  const ph = Math.max(1, customHeight);
  const previewPad = 10;
  const availW = Math.max(24, stageSize.w - previewPad);
  const availH = Math.max(24, stageSize.h - previewPad);
  const fitScale = Math.min(availW / pw, availH / ph);
  const dispW = Math.max(24, Math.round(pw * fitScale));
  const dispH = Math.max(16, Math.round(ph * fitScale));

  useEffect(() => {
    const refresh = () => setProjects(getSavedProjects());
    refresh();
    window.addEventListener(STORAGE_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(STORAGE_CHANGED_EVENT, refresh);
  }, []);

  const toggleLang = () => setDcLang(lang === 'ar' ? 'en' : 'ar');

  const handleWidthChange = (val: number) => {
    const safeVal = Math.max(50, Math.min(val, 5000));
    setCustomWidth(safeVal);
    if (aspectLocked && aspectRatioVal > 0) {
      setCustomHeight(Math.round(safeVal / aspectRatioVal));
    }
  };

  const handleHeightChange = (val: number) => {
    const safeVal = Math.max(50, Math.min(val, 5000));
    setCustomHeight(safeVal);
    if (aspectLocked && aspectRatioVal > 0) {
      setCustomWidth(Math.round(safeVal * aspectRatioVal));
    }
  };

  const setRatioPreset = (w: number, h: number, titleAr: string, titleEn: string) => {
    setCustomWidth(w);
    setCustomHeight(h);
    setAspectRatioVal(w / (h || 1));
    if (!customTitle) {
      setCustomTitle(lang === 'ar' ? titleAr : titleEn);
    }
  };

  const toggleAspectLock = () => {
    if (!aspectLocked) {
      setAspectRatioVal(customWidth / (customHeight || 1));
    }
    setAspectLocked(!aspectLocked);
  };

  const handleStartCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const finalW = Math.max(100, Math.min(customWidth, 5000));
    const finalH = Math.max(100, Math.min(customHeight, 5000));
    onCreateCustom({
      title: customTitle.trim() || t.newDesignDefault,
      width: finalW,
      height: finalH,
      backgroundColor: selectedBg
    });
  };

  const handleDuplicateProject = async (project: ProjectItem) => {
    const duplicated: ProjectItem = {
      ...project,
      id: `proj-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: `${project.title} ${t.copySuffix}`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    const ok = await saveProjectToStorage(duplicated);
    onShowToast?.(ok ? t.toastDuplicated : t.storageActionFailed, ok ? duplicated.title : undefined, ok ? 'success' : 'error');
  };

  const handleDeleteProject = async (projectId: string) => {
    const ok = await removeProject(projectId);
    onShowToast?.(ok ? t.toastDeleted : t.storageActionFailed, '', ok ? 'info' : 'error');
  };

  // Filter presets based on category and search query
  const filteredPresets = DIMENSION_PRESETS.filter((p) => {
    if (p.id === 'custom') return false;

    const categoryMatches =
      selectedCategory === 'all' ||
      (selectedCategory === 'google-play' && p.category === 'google-play') ||
      (selectedCategory === 'social' && p.category === 'social') ||
      (selectedCategory === 'video' && p.category === 'video');

    if (!categoryMatches) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      p.titleAr.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      (p.descriptionAr && p.descriptionAr.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q)) ||
      p.width.toString().includes(q) ||
      p.height.toString().includes(q) ||
      p.aspectRatio.toLowerCase().includes(q)
    );
  });

  const getCategoryCount = (catId: string) => {
    if (catId === 'all') return DIMENSION_PRESETS.filter((p) => p.id !== 'custom').length;
    return DIMENSION_PRESETS.filter((p) => p.id !== 'custom' && p.category === catId).length;
  };

  const designProjects = projects.filter((p) => !isPackagingProject(p));
  const boxProjectsCount = projects.filter((p) => isPackagingProject(p)).length;
  const matchingGraphicTemplates = TEMPLATE_CATALOG.filter((tpl) => {
    const catOk =
      graphicTplCat === 'all' ||
      (graphicTplCat === 'social' && (tpl.cat === 'social' || tpl.cat === 'quote')) ||
      (graphicTplCat === 'promo' && (tpl.cat === 'promo' || tpl.cat === 'event')) ||
      (graphicTplCat === 'youtube' && tpl.cat === 'youtube') ||
      (graphicTplCat === 'gp' && tpl.cat.startsWith('gp-'));
    if (!catOk) return false;
    if (!graphicTplSearch.trim()) return true;
    const q = graphicTplSearch.toLowerCase().trim();
    return (
      tpl.nameAr.toLowerCase().includes(q) ||
      tpl.nameEn.toLowerCase().includes(q) ||
      (tpl.descAr && tpl.descAr.toLowerCase().includes(q)) ||
      (tpl.descEn && tpl.descEn.toLowerCase().includes(q))
    );
  });
  const featuredGraphicTemplates =
    designSection === 'templates' || graphicTplCat !== 'all' || graphicTplSearch.trim()
      ? matchingGraphicTemplates
      : matchingGraphicTemplates.slice(0, 9);

  const handleLaunchGraphicTemplate = (tpl: DesignTemplate) => {
    const newProj: ProjectItem & { _autoTemplate?: DesignTemplate } = {
      id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: lang === 'ar' ? tpl.nameAr : tpl.nameEn,
      width: tpl.baseW,
      height: tpl.baseH,
      canvasData: null,
      category: 'template',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      _autoTemplate: tpl,
    };
    onOpenProject(newProj);
  };
  const filteredProjects = designProjects
    .filter((p) => {
      if (!projectSearch.trim()) return true;
      const q = projectSearch.toLowerCase().trim();
      return (
        (p.title && p.title.toLowerCase().includes(q)) ||
        p.width.toString().includes(q) ||
        p.height.toString().includes(q)
      );
    })
    .sort((a, b) => {
      if (projectSort === 'name') {
        return a.title.localeCompare(b.title, lang === 'ar' ? 'ar' : 'en');
      }
      const aTime = a.updatedAt || a.createdAt;
      const bTime = b.updatedAt || b.createdAt;
      return projectSort === 'oldest' ? aTime - bTime : bTime - aTime;
    });

  // Calculate live custom ratio text
  const customRatioNum = (customWidth / (customHeight || 1));
  const getCustomRatioLabel = () => {
    if (Math.abs(customRatioNum - 1) < 0.05) return t.ratioSquare;
    if (Math.abs(customRatioNum - 1.777) < 0.05) return t.ratioWide;
    if (Math.abs(customRatioNum - 0.5625) < 0.05) return t.ratioTall;
    if (Math.abs(customRatioNum - 2.048) < 0.05) return t.ratioBanner;
    if (customWidth > customHeight) return `${t.ratioLandscape} ${customRatioNum.toFixed(2)}:1`;
    return `${t.ratioPortrait} ${(1 / customRatioNum).toFixed(2)}:1`;
  };

  const linkStyle: React.CSSProperties = {
    fontSize: 12, textDecoration: 'none', padding: '5px 11px', borderRadius: 16,
    transition: 'all .25s',
  };

  return (
    <div dir={dir} className={`min-h-screen bg-[#070D1E] text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-white antialiased dc-dashboard`} style={{ textAlign: dir === 'rtl' ? 'right' : 'left' }}>
      <SiteNavbar fixed lang={lang} onToggleLang={toggleLang} actions={<DesignerThemeToggle/>}/>


      {/* Body */}
      <div className="flex-1">
        {/* Main Container */}
        <main className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-6 space-y-5 sm:space-y-6" style={{ paddingTop: 90, marginInlineStart: 'auto' }}>
          {/* Two-Button Studio Mode Switcher: استوديو التصميم | تصميم العلب */}
          <nav
            className="dc-two-studio-bar"
            data-testid="studio-section-switcher"
            aria-label={lang === 'ar' ? 'اختيار الاستوديو' : 'Choose Studio'}
          >
            <button
              type="button"
              data-testid="studio-btn-design"
              aria-pressed={studioMode === 'design'}
              className={`dc-two-studio-btn dc-two-studio-btn--design ${
                studioMode === 'design' ? 'is-active' : ''
              }`}
              onClick={() => {
                setDesignSection('all');
                setActiveTab('create');
              }}
            >
              <span className="dc-two-studio-btn__icon">
                <LayoutTemplate className="w-5 h-5" />
              </span>
              <span className="dc-two-studio-btn__copy">
                <strong>{lang === 'ar' ? 'استوديو التصميم' : 'Design Studio'}</strong>
                <small>
                  {lang === 'ar'
                    ? `القوالب · المقاسات · المحفوظات (${designProjects.length})`
                    : `Templates · Sizes · Saved (${designProjects.length})`}
                </small>
              </span>
            </button>

            <button
              type="button"
              data-testid="studio-btn-packaging"
              aria-pressed={studioMode === 'packaging'}
              className={`dc-two-studio-btn dc-two-studio-btn--packaging ${
                studioMode === 'packaging' ? 'is-active' : ''
              }`}
              onClick={() => {
                setPkgSection('all');
                setActiveTab('packaging');
              }}
            >
              <span className="dc-two-studio-btn__icon">
                <Box className="w-5 h-5" />
              </span>
              <span className="dc-two-studio-btn__copy">
                <strong>{lang === 'ar' ? 'تصميم العلب' : 'Packaging studio'}</strong>
                <small>
                  {lang === 'ar'
                    ? `القوالب · مقاسات سم/مم · المحفوظات (${boxProjectsCount})`
                    : `Templates · cm/mm Sizes · Saved (${boxProjectsCount})`}
                </small>
              </span>
            </button>
          </nav>

          {/* Page Header (Graphic Designs Studio) */}
          {studioMode === 'design' && activeTab !== 'storage' && (
            <header className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#16223F] via-[#101A33] to-[#0B132B] border border-slate-700/70 p-5 sm:p-7 shadow-xl shadow-black/30">
              <div className="absolute -top-16 -end-10 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 -start-10 w-56 h-56 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-sky-300 bg-sky-500/10 border border-sky-500/25 px-2.5 py-1 rounded-full">
                    <Sparkles className="w-3 h-3" />
                    {t.studioBadge}
                  </span>
                  <h1 className="text-xl sm:text-2xl font-bold text-white">{t.studioTitle}</h1>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl">
                    {t.studioDesc}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                  <div className="flex items-center gap-2.5 bg-[#0B132B]/80 border border-slate-700/70 rounded-2xl px-3.5 py-2.5 min-w-[112px]">
                    <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-lg font-bold text-white font-mono">{designProjects.length}</div>
                      <div className="text-[10px] text-slate-400">{t.statProjects}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 bg-[#0B132B]/80 border border-slate-700/70 rounded-2xl px-3.5 py-2.5 min-w-[112px]">
                    <div className="w-8 h-8 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center shrink-0">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-lg font-bold text-white font-mono">{getCategoryCount('all')}</div>
                      <div className="text-[10px] text-slate-400">{t.statPresets}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="switch-to-boxes-btn"
                    onClick={() => {
                      setPkgSection('all');
                      setActiveTab('packaging');
                    }}
                    className="dc-quick-box-jump flex items-center gap-1.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
                  >
                    <Box className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'قوالب العلب والمقاسات' : 'Carton templates & dimensions'}</span>
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </header>
          )}

          {/* Studio-Scoped Navigation Bar (for the active Studio ONLY) */}
          <div className="dc-page-tabs flex items-center gap-2 flex-wrap bg-[#0B132B] p-1.5 rounded-2xl border border-slate-700/70 w-full sm:w-fit">
            <button
              type="button"
              onClick={() => {
                if (studioMode === 'packaging') {
                  setPkgSection('all');
                  setActiveTab('packaging');
                } else {
                  setDesignSection('all');
                  setActiveTab('create');
                }
              }}
              className={`flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                activeTab === 'create' || activeTab === 'packaging'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 shadow-lg shadow-sky-500/10'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{t.newDesign}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveTab(studioMode === 'packaging' ? 'packaging-projects' : 'projects')
              }
              className={`flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                activeTab === 'projects' || activeTab === 'packaging-projects'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 shadow-lg shadow-sky-500/10'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>{t.myProjects}</span>
              {(studioMode === 'packaging' ? boxProjectsCount : designProjects.length) > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                    activeTab === 'projects' || activeTab === 'packaging-projects'
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {studioMode === 'packaging' ? boxProjectsCount : designProjects.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('storage')}
              className={`flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                activeTab === 'storage'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 shadow-lg shadow-sky-500/10'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>{t.storageTab}</span>
            </button>
          </div>

          {(activeTab === 'packaging' || activeTab === 'packaging-projects') && (
            <PackagingPage
              onCreate={onOpenProject}
              onDuplicateProject={(proj, e) => {
                e.stopPropagation();
                handleDuplicateProject(proj);
              }}
              onDeleteProject={(id, e) => {
                e.stopPropagation();
                handleDeleteProject(id);
              }}
              projects={projects}
              sectionView={activeTab === 'packaging-projects' ? 'saved' : pkgSection}
              onChangeSectionView={(v) => {
                setPkgSection(v);
                if (activeTab === 'packaging-projects' && v !== 'saved') {
                  setActiveTab('packaging');
                }
              }}
            />
          )}
          {activeTab === 'storage' && (
            <StorageManager
              projects={projects}
              onOpenProject={onOpenProject}
              onShowToast={onShowToast}
            />
          )}

          {/* Create New Design (Graphic Designs Studio: القوالب + المقاسات + المحفوظات) */}
          {activeTab === 'create' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Dedicated Section Filter Bar inside Graphic Design Studio */}
              <div
                className="dc-section-pills"
                data-testid="graphic-section-pills"
                role="group"
                aria-label={lang === 'ar' ? 'أقسام استوديو التصميم' : 'Design studio sections'}
              >
                <button
                  type="button"
                  aria-pressed={designSection === 'all'}
                  data-testid="graphic-pill-all"
                  onClick={() => setDesignSection('all')}
                >
                  <LayoutGrid size={14} />
                  <span>{lang === 'ar' ? 'كل أقسام التصميم' : 'All Design Sections'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={designSection === 'templates'}
                  data-testid="graphic-pill-templates"
                  onClick={() => setDesignSection('templates')}
                >
                  <LayoutTemplate size={14} />
                  <span>
                    {lang === 'ar'
                      ? `القوالب الجاهزة (${TEMPLATE_CATALOG.length})`
                      : `Templates (${TEMPLATE_CATALOG.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={designSection === 'dimensions'}
                  data-testid="graphic-pill-dimensions"
                  onClick={() => setDesignSection('dimensions')}
                >
                  <Ruler size={14} />
                  <span>
                    {lang === 'ar' ? 'المقاسات والإنشاء (px / سم)' : 'Dimensions (px / cm)'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={designSection === 'saved'}
                  data-testid="graphic-pill-saved"
                  onClick={() => setDesignSection('saved')}
                >
                  <FolderOpen size={14} />
                  <span>
                    {lang === 'ar'
                      ? `المحفوظات (${designProjects.length})`
                      : `Saved Designs (${designProjects.length})`}
                  </span>
                </button>
              </div>

              {/* SECTION 1: Ready Graphic Templates Showcase */}
              {(designSection === 'all' || designSection === 'templates') && (
                <section
                  className="dc-graphic-showcase"
                  data-testid="graphic-ready-templates"
                  aria-label={lang === 'ar' ? 'قوالب استوديو التصميم الجاهزة' : 'Ready graphic templates'}
                >
                  <div className="dc-graphic-showcase__head">
                    <div>
                      <h3>
                        <LayoutTemplate className="w-4 h-4" />
                        <span>
                          {lang === 'ar'
                            ? 'قوالب استوديو التصميم الجاهزة'
                            : 'Design Studio Ready Templates'}
                        </span>
                      </h3>
                      <p>
                        {lang === 'ar'
                          ? 'قوالب مخصصة لاستوديو التصميم فقط: سوشيال ميديا، عروض، يوتيوب وتطبيقات — عدّل كل طبقة بحرية.'
                          : 'Multi-layer social, promo, YouTube, and app store templates dedicated to Design Studio.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="packaging-search dc-graphic-tpl-search">
                        <Search size={14} />
                        <input
                          type="search"
                          value={graphicTplSearch}
                          onChange={(e) => setGraphicTplSearch(e.target.value)}
                          placeholder={lang === 'ar' ? 'ابحث في قوالب التصميم…' : 'Search design templates…'}
                          aria-label={lang === 'ar' ? 'بحث في قوالب التصميم' : 'Search design templates'}
                        />
                      </label>
                      <div className="dc-graphic-showcase__pills" role="group">
                        {(
                          [
                            ['all', 'الكل', 'All'],
                            ['social', 'سوشيال ميديا', 'Social'],
                            ['promo', 'عروض وإعلانات', 'Promo & Events'],
                            ['youtube', 'يوتيوب', 'YouTube'],
                            ['gp', 'جوجل بلاي', 'Google Play'],
                          ] as const
                        ).map(([catId, arLabel, enLabel]) => (
                          <button
                            key={catId}
                            type="button"
                            aria-pressed={graphicTplCat === catId}
                            onClick={() => setGraphicTplCat(catId)}
                          >
                            {lang === 'ar' ? arLabel : enLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="dc-graphic-showcase__grid">
                    {featuredGraphicTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`graphic-starter-tpl-${tpl.id}`}
                        className="dc-graphic-tpl-card"
                        onClick={() => handleLaunchGraphicTemplate(tpl)}
                      >
                        <div
                          data-theme-art
                          className="dc-graphic-tpl-card__art"
                          style={{
                            background: tpl.bg2
                              ? `linear-gradient(135deg, ${tpl.bg} 0%, ${tpl.bg2} 100%)`
                              : tpl.bg,
                          }}
                        >
                          <span className="dc-graphic-tpl-card__ratio" dir="ltr">
                            {tpl.baseW} × {tpl.baseH}
                          </span>
                          <strong className="dc-graphic-tpl-card__sample">
                            {lang === 'ar' ? tpl.nameAr : tpl.nameEn}
                          </strong>
                        </div>
                        <div className="dc-graphic-tpl-card__meta">
                          <strong>{lang === 'ar' ? tpl.nameAr : tpl.nameEn}</strong>
                          <small>
                            {lang === 'ar'
                              ? tpl.descAr || 'قالب متعدد الطبقات'
                              : tpl.descEn || 'Layered template'}
                          </small>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* SECTION 2: Graphic Dimensions & Custom Creation */}
              {(designSection === 'all' || designSection === 'dimensions') && (
                <div className="space-y-6" data-testid="graphic-dimensions-section">
              {/* Custom Dimension Box */}
              <section className="bg-[#141E38] border border-slate-700/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl shadow-black/30 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-72 h-72 bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10 space-y-5">
                  {/* Header of custom size */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 border-b border-slate-700/60">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500/30 to-cyan-500/10 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0 shadow-sm shadow-sky-500/10">
                        <Sliders className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                          <span>{t.customSizeTitle}</span>
                        </h2>
                        <p className="text-[11px] sm:text-xs text-slate-400">
                          {t.customSizeDesc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                      <div
                        className="carton-unit-switch"
                        role="group"
                        data-testid="graphic-custom-unit-toggle"
                        aria-label={lang === 'ar' ? 'وحدة مقاس اللوحة' : 'Canvas dimension unit'}
                      >
                        <button
                          type="button"
                          aria-pressed={graphicUnit === 'px'}
                          onClick={() => setGraphicUnit('px')}
                        >
                          {lang === 'ar' ? 'بيكسل · px' : 'px'}
                        </button>
                        <button
                          type="button"
                          aria-pressed={graphicUnit === 'cm'}
                          onClick={() => setGraphicUnit('cm')}
                        >
                          {lang === 'ar' ? 'سم · 300 DPI' : 'cm · 300 DPI'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 bg-[#0B132B] px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-mono text-sky-300">
                        <span className="text-slate-400 font-sans">{t.ratio}</span>
                        <span className="font-bold">{getCustomRatioLabel()}</span>
                      </div>
                    </div>
                  </div>

                  <button type="button" data-testid="dimensions-import" onClick={() => document.getElementById('designer-project-input')?.click()} className="mb-4 flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-sky-500/50 bg-sky-500/10 px-4 py-3 text-sm font-semibold text-sky-200 hover:bg-sky-500/20">
                    <Upload className="h-4 w-4" />{lang === 'ar' ? 'استيراد مشروع من ملف' : 'Import project from file'}
                  </button>

                  {/* Form & Live Proportional Canvas Preview Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                    {/* Preview Box */}
                    <div className="lg:col-span-4 bg-gradient-to-b from-[#101A33]/95 to-[#0B132B]/95 border border-sky-500/20 rounded-2xl p-4 flex flex-col items-center justify-between gap-3 min-h-[170px] relative overflow-hidden shadow-lg shadow-sky-950/40">
                      <div className="w-full flex items-center justify-between text-[11px] text-slate-400">
                        <span className="flex items-center gap-1 font-semibold text-slate-300">
                          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                          <span>{t.sizePreview}</span>
                        </span>
                        <span dir="ltr" className="font-mono text-sky-400 font-bold bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                          {customWidth} × {customHeight} px
                        </span>
                      </div>

                      <div ref={previewStageRef} className="w-full h-28 flex items-center justify-center p-2 relative">
                        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:8px_8px] opacity-40 pointer-events-none" />

                        <div
                          className="relative rounded-lg border-2 border-sky-400/80 flex items-center justify-center transition-all duration-300 shadow-lg shadow-sky-500/10 overflow-hidden"
                          style={{
                            /* Exact fitted pixels — the mini preview always keeps the REAL ratio */
                            width: dispW,
                            height: dispH,
                            backgroundColor: selectedBg
                          }}
                        >
                          <div className="absolute inset-0 flex items-center justify-center p-1 pointer-events-none">
                            <div dir="ltr" className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded shadow-sm ${
                              selectedBg === '#FFFFFF' ? 'text-slate-800 bg-white/90' : 'text-white bg-slate-950/70'
                            }`}>
                              {customWidth}×{customHeight}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="w-full text-center">
                        <span className="text-[10px] text-slate-400 font-sans">
                          {t.aspectRatioLabel} {customRatioNum.toFixed(2)}:1 ({getCustomRatioLabel()})
                        </span>
                      </div>
                    </div>

                    {/* Form Controls */}
                    <form onSubmit={handleStartCustom} className="lg:col-span-8 space-y-4">
                      {/* Quick Fast-Click Aspect Presets */}
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-slate-300">{t.quickSizes}</span>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => setRatioPreset(1024, 500, 'بانر جوجل بلاي', 'Google Play Banner')}
                            className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                              customWidth === 1024 && customHeight === 500
                                ? 'bg-sky-500/20 border-sky-400 text-sky-300 ring-1 ring-sky-400'
                                : 'bg-[#0B132B] hover:bg-[#152042] border-slate-700/80 text-slate-200'
                            }`}
                          >
                            <span className="font-bold text-emerald-400 text-[11px]">{t.googlePlay}</span>
                            <span dir="ltr" className="text-[10px] text-slate-400 font-mono">1024 × 500</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setRatioPreset(1080, 1080, 'منشور مربع', 'Square Post')}
                            className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                              customWidth === 1080 && customHeight === 1080
                                ? 'bg-sky-500/20 border-sky-400 text-sky-300 ring-1 ring-sky-400'
                                : 'bg-[#0B132B] hover:bg-[#152042] border-slate-700/80 text-slate-200'
                            }`}
                          >
                            <span className="font-bold text-white text-[11px]">{t.square1x1}</span>
                            <span dir="ltr" className="text-[10px] text-slate-400 font-mono">1080 × 1080</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setRatioPreset(1080, 1920, 'ستوري ريلز', 'Story Reels')}
                            className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                              customWidth === 1080 && customHeight === 1920
                                ? 'bg-sky-500/20 border-sky-400 text-sky-300 ring-1 ring-sky-400'
                                : 'bg-[#0B132B] hover:bg-[#152042] border-slate-700/80 text-slate-200'
                            }`}
                          >
                            <span className="font-bold text-pink-400 text-[11px]">{t.story9x16}</span>
                            <span dir="ltr" className="text-[10px] text-slate-400 font-mono">1080 × 1920</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setRatioPreset(1280, 720, 'يوتيوب فيديو', 'YouTube Video')}
                            className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                              customWidth === 1280 && customHeight === 720
                                ? 'bg-sky-500/20 border-sky-400 text-sky-300 ring-1 ring-sky-400'
                                : 'bg-[#0B132B] hover:bg-[#152042] border-slate-700/80 text-slate-200'
                            }`}
                          >
                            <span className="font-bold text-rose-400 text-[11px]">{t.youtube16x9}</span>
                            <span dir="ltr" className="text-[10px] text-slate-400 font-mono">1280 × 720</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setRatioPreset(512, 512, 'أيقونة تطبيق', 'App Icon')}
                            className={`col-span-2 md:col-span-1 p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                              customWidth === 512 && customHeight === 512
                                ? 'bg-sky-500/20 border-sky-400 text-sky-300 ring-1 ring-sky-400'
                                : 'bg-[#0B132B] hover:bg-[#152042] border-slate-700/80 text-slate-200'
                            }`}
                          >
                            <span className="font-bold text-amber-400 text-[11px]">{t.icon512}</span>
                            <span dir="ltr" className="text-[10px] text-slate-400 font-mono">512 × 512</span>
                          </button>
                        </div>
                      </div>

                      {/* Inputs Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        {/* Design Title */}
                        <div className="sm:col-span-4 space-y-1">
                          <label className="text-xs font-semibold text-slate-300">{t.designName}</label>
                          <input
                            type="text"
                            value={customTitle}
                            onChange={(e) => setCustomTitle(e.target.value)}
                            placeholder={t.designNamePlaceholder}
                            className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition min-h-[44px]"
                          />
                        </div>

                        {/* Width & Height + Lock Switch */}
                        <div className="sm:col-span-5 grid grid-cols-3 sm:grid-cols-7 gap-2 items-end">
                          {/* Width */}
                          <div className="col-span-1 sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-slate-300">
                              {t.width} ({graphicUnit === 'cm' ? (lang === 'ar' ? 'سم' : 'cm') : 'px'})
                            </label>
                            <input
                              type="number"
                              step={graphicUnit === 'cm' ? '0.1' : '1'}
                              min={graphicUnit === 'cm' ? '1' : '50'}
                              max={graphicUnit === 'cm' ? '42' : '5000'}
                              value={
                                graphicUnit === 'cm'
                                  ? +(customWidth / PX_PER_CM_300DPI).toFixed(1)
                                  : customWidth
                              }
                              onChange={(e) => {
                                const raw = parseFloat(e.target.value) || 0;
                                handleWidthChange(
                                  graphicUnit === 'cm' ? Math.round(raw * PX_PER_CM_300DPI) : Math.round(raw)
                                );
                              }}
                              className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white font-mono text-center focus:outline-none focus:border-sky-500 transition min-h-[44px]"
                            />
                          </div>

                          {/* Aspect Lock Toggle */}
                          <div className="col-span-1 flex items-center justify-center pb-0.5">
                            <button
                              type="button"
                              onClick={toggleAspectLock}
                              title={aspectLocked ? t.unlockRatio : t.lockRatio}
                              className={`p-2 rounded-xl border transition min-h-[44px] flex items-center justify-center w-full ${
                                aspectLocked
                                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                                  : 'bg-[#0B132B] border-slate-700 text-slate-400 hover:text-white'
                              }`}
                            >
                              {aspectLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </button>
                          </div>

                          {/* Height */}
                          <div className="col-span-1 sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-slate-300">
                              {t.height} ({graphicUnit === 'cm' ? (lang === 'ar' ? 'سم' : 'cm') : 'px'})
                            </label>
                            <input
                              type="number"
                              step={graphicUnit === 'cm' ? '0.1' : '1'}
                              min={graphicUnit === 'cm' ? '1' : '50'}
                              max={graphicUnit === 'cm' ? '42' : '5000'}
                              value={
                                graphicUnit === 'cm'
                                  ? +(customHeight / PX_PER_CM_300DPI).toFixed(1)
                                  : customHeight
                              }
                              onChange={(e) => {
                                const raw = parseFloat(e.target.value) || 0;
                                handleHeightChange(
                                  graphicUnit === 'cm' ? Math.round(raw * PX_PER_CM_300DPI) : Math.round(raw)
                                );
                              }}
                              className="w-full bg-[#0B132B] border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white font-mono text-center focus:outline-none focus:border-sky-500 transition min-h-[44px]"
                            />
                          </div>
                        </div>

                        {/* Start Design CTA Button */}
                        <div className="sm:col-span-3">
                          <button
                            type="submit"
                            className="w-full min-h-[44px] bg-gradient-to-r from-sky-600 via-sky-500 to-cyan-500 hover:from-sky-500 hover:to-cyan-400 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-sky-500/25 transition flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                          >
                            <span>{t.startDesign}</span>
                            <ArrowRight className="w-4 h-4" style={{ transform: dir === 'rtl' ? 'rotate(180deg)' : 'none' }} />
                          </button>
                        </div>
                      </div>

                      {/* Canvas Background Color Chooser */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-700/40 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-300 text-xs font-semibold">{t.canvasBg}</span>
                          <div className="flex items-center gap-2">
                            {[
                              { color: '#FFFFFF', label: t.bgWhite },
                              { color: '#0B132B', label: t.bgNavy },
                              { color: '#1E293B', label: t.bgGray },
                              { color: '#0369A1', label: t.bgOcean },
                              { color: '#4C1D95', label: t.bgPurple },
                              { color: '#064E3B', label: t.bgEmerald }
                            ].map((c) => (
                              <button
                                key={c.color}
                                type="button"
                                onClick={() => setSelectedBg(c.color)}
                                title={c.label}
                                className={`w-7 h-7 rounded-full border transition hover:scale-110 shadow-sm ${
                                  selectedBg === c.color ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-[#141E38] scale-110' : 'border-slate-600'
                                }`}
                                style={{ backgroundColor: c.color }}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span dir="ltr" className="font-mono text-slate-300">{customWidth} × {customHeight} px</span>
                          <span className="text-slate-600">·</span>
                          <span>{getCustomRatioLabel()}</span>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
              </section>

              {/* Presets Catalog Section */}
              <section className="space-y-4">
                {/* Section Header & Filters */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#141E38] p-3.5 sm:p-4 rounded-2xl border border-slate-700/70">
                  <div className="flex items-center gap-2.5 shrink-0 lg:max-w-[46%]">
                    <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white">
                        {t.libraryTitle}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {t.libraryDesc}
                      </p>
                    </div>
                  </div>

                  {/* Search & Category Tabs */}
                  <div className="flex flex-col sm:flex-row items-stretch lg:items-center gap-2">
                    {/* Search Input */}
                    <div className="relative min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute end-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="w-full bg-[#0B132B] border border-slate-700 rounded-xl ps-8 pe-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Category Pills with counts */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs no-scrollbar">
                      {[
                        { id: 'all', label: t.catAll },
                        { id: 'google-play', label: t.catGooglePlay },
                        { id: 'social', label: t.catSocial },
                        { id: 'video', label: t.catVideo }
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap transition min-h-[34px] flex items-center gap-1.5 ${
                            selectedCategory === cat.id
                              ? 'bg-sky-500 text-white font-bold shadow-sm'
                              : 'bg-[#0B132B] text-slate-400 hover:text-white border border-slate-700/60'
                          }`}
                        >
                          <span>{cat.label}</span>
                          <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${
                            selectedCategory === cat.id ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {getCategoryCount(cat.id)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Grid of Dimension Preset Cards */}
                {filteredPresets.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-[#141E38] border border-dashed border-slate-700/80 space-y-3">
                    <Maximize2 className="w-8 h-8 text-slate-500 mx-auto" />
                    <p className="text-sm font-semibold text-slate-300">{t.noResults}</p>
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
                      className="text-xs text-sky-400 hover:underline font-bold"
                    >
                      {t.resetFilters}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-3.5">
                    {filteredPresets.map((preset) => {
                      const isGp = preset.category === 'google-play';
                      const isVideo = preset.category === 'video';
                      const isSocial = preset.category === 'social';

                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onSelectPreset(preset)}
                          className="p-3 sm:p-4 rounded-2xl bg-[#141E38]/90 hover:bg-[#192444] border border-slate-700/80 hover:border-sky-400/90 transition-all duration-200 text-start flex items-center gap-3.5 group shadow-sm hover:shadow-xl hover:shadow-sky-500/5 hover:-translate-y-0.5 active:scale-[0.98] w-full"
                        >
                          <PresetSilhouette
                            width={preset.width}
                            height={preset.height}
                            category={preset.category}
                            icon={preset.icon}
                          />

                          <div className="flex-1 min-w-0 flex flex-col justify-between h-full gap-2">
                            <div>
                              <div className="flex items-center justify-between gap-1.5 mb-1">
                                <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-sky-300 transition truncate">
                                  {lang === 'ar' ? preset.titleAr : preset.title}
                                </h4>

                                {isGp && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[9px] font-mono border border-emerald-500/30 shrink-0 font-bold">
                                    Google Play
                                  </span>
                                )}
                                {isVideo && (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 text-[9px] font-mono border border-rose-500/30 shrink-0 font-bold">
                                    YouTube
                                  </span>
                                )}
                                {isSocial && (
                                  <span className="px-2 py-0.5 rounded-full bg-pink-500/15 text-pink-400 text-[9px] font-mono border border-pink-500/30 shrink-0 font-bold">
                                    Social
                                  </span>
                                )}
                              </div>

                              <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                                {lang === 'ar' ? (preset.descriptionAr || preset.description) : (preset.description || preset.descriptionAr)}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-700/60">
                              <span dir="ltr" className="text-[11px] sm:text-xs font-mono font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-md border border-sky-500/20">
                                {preset.width} × {preset.height} px
                              </span>
                              <span dir="ltr" className="text-[10px] font-mono text-slate-400 bg-[#0B132B] px-2 py-0.5 rounded-md border border-slate-700/70">
                                {preset.aspectRatio}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: Saved Graphic Projects (المحفوظات — مشاريع استوديو التصميم فقط) */}
          {(activeTab === 'projects' ||
            (activeTab === 'create' &&
              (designSection === 'all' || designSection === 'saved'))) && (
            <div
              className="space-y-4 animate-in fade-in duration-200"
              data-testid="graphic-saved-projects"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#141E38] p-4 rounded-2xl border border-slate-700/70">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-sky-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {lang === 'ar'
                        ? `المحفوظات — مشاريع استوديو التصميم (${designProjects.length})`
                        : `${t.savedProjects} — Design Studio (${designProjects.length})`}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {lang === 'ar'
                        ? 'محفوظات التصميمات الجرافيكية منفصلة تماماً عن محفوظات العلب.'
                        : t.savedProjectsDesc}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  {designProjects.length > 0 && (
                    <div className="relative min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute end-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={projectSearch}
                        onChange={(e) => setProjectSearch(e.target.value)}
                        placeholder={t.searchProjects}
                        className="w-full bg-[#0B132B] border border-slate-700 rounded-xl ps-8 pe-4 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  )}

                  {designProjects.length > 0 && (
                    <div className="relative">
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={projectSort}
                        onChange={(e) => setProjectSort(e.target.value as 'newest' | 'oldest' | 'name')}
                        aria-label={t.sortProjects}
                        title={t.sortProjects}
                        className="w-full sm:w-auto bg-[#0B132B] border border-slate-700 rounded-xl ps-3 pe-9 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer appearance-none"
                      >
                        <option value="newest">{t.sortNewest}</option>
                        <option value="oldest">{t.sortOldest}</option>
                        <option value="name">{t.sortNameAsc}</option>
                      </select>
                    </div>
                  )}

                  {designProjects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('create')}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-bold hover:bg-sky-500/25 hover:text-white transition shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.newDesign}</span>
                    </button>
                  )}
                </div>
              </div>

              {designProjects.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-[#141E38] border border-dashed border-slate-700/80 space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center mx-auto">
                    <FolderOpen className="w-8 h-8" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1">
                    <h3 className="text-base font-bold text-white">{t.noProjects}</h3>
                    <p className="text-xs text-slate-400">
                      {t.noProjectsDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className="px-6 py-2.5 bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-500 hover:to-cyan-400 text-white rounded-xl text-xs font-bold shadow-lg shadow-sky-500/20 transition cursor-pointer"
                  >
                    {t.createNow}
                  </button>
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-[#141E38] border border-slate-700 space-y-2">
                  <p className="text-sm text-slate-300">{t.noProjectResults} "{projectSearch}"</p>
                  <button
                    type="button"
                    onClick={() => setProjectSearch('')}
                    className="text-xs text-sky-400 hover:underline font-bold"
                  >
                    {t.clearSearch}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {filteredProjects.map((p) => (
                    <div
                      key={p.id}
                      className="group rounded-2xl bg-[#141E38] border border-slate-700/80 hover:border-sky-400 overflow-hidden transition shadow-lg flex flex-col justify-between"
                    >
                      {/* Thumbnail Preview */}
                      <div
                        onClick={() => onOpenProject(p)}
                        className="relative aspect-[4/3] bg-[#070D1E] bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:14px_14px] cursor-pointer overflow-hidden flex items-center justify-center border-b border-slate-800"
                      >
                        {p.thumbnail ? (
                          <img
                            src={p.thumbnail}
                            alt={p.title}
                            className="w-full h-full object-contain p-3 group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-1.5 text-slate-500">
                            <PresetSilhouette
                              width={p.width}
                              height={p.height}
                              category={p.category}
                              className="w-12 h-12"
                            />
                            <span className="text-[10px] font-mono text-slate-400">
                              {p.packaging ? `${p.packaging.size.width} × ${p.packaging.size.height} × ${p.packaging.size.depth} mm` : `${Math.round(p.width)} × ${Math.round(p.height)} px`}
                            </span>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center backdrop-blur-xs">
                          <span className="px-4 py-2 bg-sky-500 text-white text-xs font-bold rounded-xl shadow-lg transform group-hover:scale-105 transition">
                            {t.continueEditing}
                          </span>
                        </div>
                      </div>

                      {/* Metadata & Actions */}
                      <div className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4
                            onClick={() => onOpenProject(p)}
                            className="text-xs sm:text-sm font-bold text-white truncate cursor-pointer hover:text-sky-300 transition flex-1"
                          >
                            {p.title}
                          </h4>
                          <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20 shrink-0">
                            {p.packaging
                              ? `${p.packaging.size.width}×${p.packaging.size.height}×${p.packaging.size.depth} mm`
                              : p.pages && p.pages.length > 1
                                ? `${p.pages.length} ${lang === 'ar' ? 'تصاميم' : 'frames'}`
                                : `${Math.round(p.width)}×${Math.round(p.height)}`}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-700/60">
                          <span>{new Date(p.updatedAt || p.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}</span>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDuplicateProject(p)}
                              title={t.duplicateProject}
                              className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-slate-800 rounded-lg transition"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(p.id)}
                              title={t.deleteProject}
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
