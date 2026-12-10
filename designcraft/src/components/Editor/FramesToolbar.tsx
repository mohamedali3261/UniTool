import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Hash,
  LayoutGrid,
  LayoutTemplate,
  Maximize2,
  Plus,
  Trash2,
  X,
  ChevronDown,
  Focus,
} from 'lucide-react';
import type { CanvasPage } from '../../types';
import { QUICK_FRAME_PRESETS } from '../../utils/frames';
import { useDcLang } from '../../hooks/useDcLang';

interface FramesToolbarProps {
  frames: CanvasPage[];
  activeFrameId: string;
  onSelectFrame: (id: string, focus?: boolean) => void;
  onAddFrame: (opts: { title?: string; width: number; height: number; background?: string }) => void;
  onDuplicateFrame: (id: string) => void;
  onDeleteFrame: (id: string) => void;
  onFitAllFrames: () => void;
  onFocusFrame: (id: string) => void;
  onTidyFrames: () => void;
  onOpenTemplatesToAdd: () => void;
}

export const FramesToolbar: React.FC<FramesToolbarProps> = ({
  frames,
  activeFrameId,
  onSelectFrame,
  onAddFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onFitAllFrames,
  onFocusFrame,
  onTidyFrames,
  onOpenTemplatesToAdd,
}) => {
  const { lang } = useDcLang();
  const isAr = lang === 'ar';
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [listMenuOpen, setListMenuOpen] = useState(false);

  const activeFrame = frames.find((f) => f.id === activeFrameId) || frames[0];
  const activeIndex = Math.max(0, frames.findIndex((f) => f.id === activeFrame?.id));

  const [customTitle, setCustomTitle] = useState('');
  const [customW, setCustomW] = useState(String(activeFrame?.width || 1080));
  const [customH, setCustomH] = useState(String(activeFrame?.height || 1080));
  const [customBg, setCustomBg] = useState('#FFFFFF');

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!addMenuOpen && !listMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
        setListMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAddMenuOpen(false);
        setListMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [addMenuOpen, listMenuOpen]);

  const handleOpenAdd = () => {
    setListMenuOpen(false);
    setCustomW(String(Math.round(activeFrame?.width || 1080)));
    setCustomH(String(Math.round(activeFrame?.height || 1080)));
    setCustomTitle('');
    setAddMenuOpen((v) => !v);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(100, Math.min(8000, Math.round(Number(customW) || 1080)));
    const h = Math.max(100, Math.min(8000, Math.round(Number(customH) || 1080)));
    onAddFrame({
      title: customTitle.trim() || undefined,
      width: w,
      height: h,
      background: customBg || '#FFFFFF',
    });
    setAddMenuOpen(false);
  };

  return (
    <div
      ref={rootRef}
      id="floating-frames-bar"
      dir={isAr ? 'rtl' : 'ltr'}
      className="dc-frames-bar absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-[#2c2c2c]/95 border border-[#3e3e3e] rounded-xl px-1.5 py-1 shadow-xl backdrop-blur-md max-w-[calc(100%-16px)] whitespace-nowrap"
      role="region"
      aria-label={isAr ? 'إدارة التصاميم داخل مساحة الرسم' : 'Canvas frames manager'}
    >
      {/* Active Frame Selector Pill */}
      <div className="relative">
        <button
          type="button"
          data-testid="frames-switcher-btn"
          onClick={() => {
            setAddMenuOpen(false);
            setListMenuOpen((v) => !v);
          }}
          className="h-7 px-2 inline-flex items-center gap-1.5 rounded-lg text-[11px] font-semibold text-slate-200 hover:bg-[#383838] transition max-w-[155px] sm:max-w-[210px]"
          title={isAr ? 'التبديل بين التصاميم' : 'Switch between frames'}
          aria-expanded={listMenuOpen}
        >
          <Hash className="w-3.5 h-3.5 text-[#85ccac] shrink-0" />
          <span className="truncate">{activeFrame?.title || (isAr ? 'تصميم 1' : 'Frame 1')}</span>
          <span
            dir="ltr"
            data-testid="frames-count-badge"
            className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-[#24795e]/20 text-[#85ccac] shrink-0"
          >
            {activeIndex + 1}/{frames.length}
          </span>
          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
        </button>

        {listMenuOpen && (
          <div
            data-testid="frames-dropdown"
            className="dc-frames-popover absolute top-full mt-2 start-0 w-64 max-w-[88vw] max-h-72 overflow-y-auto rounded-xl bg-[#2c2c2c] border border-[#3e3e3e] shadow-2xl p-1.5 space-y-1 z-30"
          >
            <div className="flex items-center justify-between px-2 py-1 text-[10px] font-bold text-slate-400">
              <span>{isAr ? `التصاميم في اللوحة (${frames.length})` : `Frames on board (${frames.length})`}</span>
              <button
                type="button"
                onClick={() => setListMenuOpen(false)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="p-0.5 hover:text-white rounded"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            {frames.map((frame) => {
              const active = frame.id === activeFrameId;
              return (
                <div
                  key={frame.id}
                  className={`flex items-center gap-1 rounded-lg p-1 border transition ${
                    active
                      ? 'bg-[#24795e]/20 border-[#438c6f] text-white'
                      : 'border-transparent hover:bg-[#383838] text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFrame(frame.id, true);
                      setListMenuOpen(false);
                    }}
                    className="flex-1 min-w-0 flex items-center gap-1.5 text-start px-1 py-0.5 text-xs"
                  >
                    <Hash className={`w-3 h-3 shrink-0 ${active ? 'text-[#85ccac]' : 'text-slate-500'}`} />
                    <span className="truncate font-semibold">{frame.title}</span>
                    <span dir="ltr" className="text-[9px] font-mono text-slate-400 shrink-0 ms-auto">
                      {Math.round(frame.width)}×{Math.round(frame.height)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateFrame(frame.id)}
                    title={isAr ? 'تكرار التصميم' : 'Duplicate frame'}
                    aria-label={`${isAr ? 'تكرار' : 'Duplicate'} ${frame.title}`}
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700/70"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={frames.length <= 1}
                    onClick={() => onDeleteFrame(frame.id)}
                    title={isAr ? 'حذف التصميم' : 'Delete frame'}
                    aria-label={`${isAr ? 'حذف' : 'Delete'} ${frame.title}`}
                    className="p-1 rounded text-rose-400 hover:text-white hover:bg-rose-600/70 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="w-px h-4 bg-slate-700/80 shrink-0" />

      {/* Add Frame Button + Popover */}
      <div className="relative">
        <button
          type="button"
          data-testid="add-frame-btn"
          onClick={handleOpenAdd}
          className="h-7 px-2.5 inline-flex items-center gap-1 rounded-lg bg-[#24795e] hover:bg-[#1d634b] text-white text-[11px] font-bold transition shadow-sm"
          title={isAr ? 'إضافة تصميم جديد في مساحة الرسم' : 'Add new frame to canvas'}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isAr ? 'إضافة تصميم' : 'Add Frame'}</span>
        </button>

        {addMenuOpen && (
          <div
            data-testid="add-frame-popover"
            className="dc-frames-popover absolute top-full mt-2 start-0 sm:start-auto sm:end-0 w-80 max-w-[92vw] max-h-[75dvh] overflow-y-auto rounded-2xl bg-[#2c2c2c] border border-[#3e3e3e] shadow-2xl p-3 space-y-3 z-30"
          >
            <div className="flex items-center justify-between border-b border-[#3e3e3e] pb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Hash className="w-3.5 h-3.5 text-[#85ccac]" />
                <span>{isAr ? 'إضافة تصميم إلى مساحة الرسم' : 'Add Frame to Canvas'}</span>
              </div>
              <button
                type="button"
                onClick={() => setAddMenuOpen(false)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="p-1 text-slate-400 hover:text-white rounded-md hover:bg-slate-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick actions: Same size / Duplicate / From Template */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="add-same-size-frame-btn"
                onClick={() => {
                  onAddFrame({
                    width: Math.round(activeFrame?.width || 1080),
                    height: Math.round(activeFrame?.height || 1080),
                    background: '#FFFFFF',
                  });
                  setAddMenuOpen(false);
                }}
                className="p-2 rounded-xl border border-[#3e3e3e] bg-[#383838] hover:border-[#438c6f] text-start transition"
              >
                <div className="text-[11px] font-bold text-white">
                  {isAr ? 'نفس المقاس الحالي' : 'Same Size Frame'}
                </div>
                <div dir="ltr" className="text-[10px] font-mono text-[#85ccac]">
                  {Math.round(activeFrame?.width || 1080)} × {Math.round(activeFrame?.height || 1080)} px
                </div>
              </button>

              <button
                type="button"
                data-testid="duplicate-active-frame-btn"
                onClick={() => {
                  if (activeFrame) onDuplicateFrame(activeFrame.id);
                  setAddMenuOpen(false);
                }}
                className="p-2 rounded-xl border border-[#3e3e3e] bg-[#383838] hover:border-[#438c6f] text-start transition"
              >
                <div className="text-[11px] font-bold text-white">
                  {isAr ? 'تكرار التصميم الحالي' : 'Duplicate Current'}
                </div>
                <div className="text-[10px] text-slate-400">
                  {isAr ? 'بجميع عناصره' : 'With all objects'}
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setAddMenuOpen(false);
                onOpenTemplatesToAdd();
              }}
              className="w-full p-2 rounded-xl border border-dashed border-[#438c6f]/60 bg-[#24795e]/15 hover:bg-[#24795e]/30 text-[#85ccac] text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة تصميم من القوالب الجاهزة' : 'Add Frame from Templates'}</span>
            </button>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-slate-400">
                {isAr ? 'مقاسات سريعة' : 'Quick Sizes'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_FRAME_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onAddFrame({
                        title: isAr ? preset.titleAr : preset.titleEn,
                        width: preset.width,
                        height: preset.height,
                        background: '#FFFFFF',
                      });
                      setAddMenuOpen(false);
                    }}
                    className="px-2 py-1.5 rounded-lg border border-[#3e3e3e] bg-[#383838]/80 hover:border-[#438c6f] text-start transition"
                  >
                    <div className="text-[10px] font-bold text-slate-100 truncate">
                      {isAr ? preset.titleAr : preset.titleEn}
                    </div>
                    <div dir="ltr" className="text-[9px] font-mono text-slate-400">
                      {preset.width} × {preset.height}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Size Form */}
            <form onSubmit={handleCreateCustom} className="space-y-2 pt-2 border-t border-[#3e3e3e]">
              <div className="text-[10px] font-bold text-slate-400">
                {isAr ? 'مقاس مخصص' : 'Custom Size'}
              </div>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={isAr ? 'اسم التصميم (اختياري)' : 'Frame title (optional)'}
                aria-label={isAr ? 'اسم التصميم الجديد' : 'New frame title'}
                className="w-full rounded-lg border border-[#3e3e3e] bg-[#383838] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#438c6f]"
              />
              <div className="grid grid-cols-3 gap-1.5 items-end">
                <div>
                  <label className="block text-[9px] text-slate-400 mb-0.5">{isAr ? 'العرض' : 'Width'}</label>
                  <input
                    type="number"
                    min="100"
                    max="8000"
                    aria-label={isAr ? 'عرض التصميم الجديد' : 'New frame width'}
                    value={customW}
                    onChange={(e) => setCustomW(e.target.value)}
                    className="w-full rounded-lg border border-[#3e3e3e] bg-[#383838] px-2 py-1 text-xs text-white font-mono focus:outline-none focus:border-[#438c6f]"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-slate-400 mb-0.5">{isAr ? 'الارتفاع' : 'Height'}</label>
                  <input
                    type="number"
                    min="100"
                    max="8000"
                    aria-label={isAr ? 'ارتفاع التصميم الجديد' : 'New frame height'}
                    value={customH}
                    onChange={(e) => setCustomH(e.target.value)}
                    className="w-full rounded-lg border border-[#3e3e3e] bg-[#383838] px-2 py-1 text-xs text-white font-mono focus:outline-none focus:border-[#438c6f]"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-slate-400 mb-0.5">{isAr ? 'الخلفية' : 'Background'}</label>
                  <input
                    type="color"
                    aria-label={isAr ? 'لون خلفية التصميم الجديد' : 'New frame background'}
                    value={customBg}
                    onChange={(e) => setCustomBg(e.target.value)}
                    className="w-full h-7 rounded-lg border border-[#3e3e3e] bg-[#383838] cursor-pointer p-0.5"
                  />
                </div>
              </div>
              <button
                type="submit"
                data-testid="create-custom-frame-submit"
                className="w-full py-1.5 rounded-xl bg-[#24795e] hover:bg-[#1d634b] text-white text-xs font-bold transition"
              >
                {isAr ? 'إنشاء وإضافة للوحة' : 'Create & Add Frame'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Duplicate Active Frame */}
      <button
        type="button"
        onClick={() => activeFrame && onDuplicateFrame(activeFrame.id)}
        className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
        title={isAr ? 'تكرار التصميم الحالي' : 'Duplicate current frame'}
        aria-label={isAr ? 'تكرار التصميم الحالي' : 'Duplicate current frame'}
      >
        <Copy className="w-3.5 h-3.5" />
      </button>

      {/* Delete Active Frame */}
      <button
        type="button"
        data-testid="delete-frame-btn"
        disabled={frames.length <= 1}
        onClick={() => activeFrame && onDeleteFrame(activeFrame.id)}
        className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-rose-400 hover:text-white hover:bg-rose-600/80 transition disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
        title={isAr ? 'حذف التصميم الحالي' : 'Delete current frame'}
        aria-label={isAr ? 'حذف التصميم الحالي' : 'Delete current frame'}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {frames.length > 1 && (
        <>
          <div className="w-px h-4 bg-slate-700/80 shrink-0 hidden sm:block" />
          <button
            type="button"
            data-testid="focus-active-frame-btn"
            onClick={() => activeFrame && onFocusFrame(activeFrame.id)}
            className="h-7 px-2 hidden sm:inline-flex items-center gap-1 rounded-lg text-[10px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
            title={isAr ? 'التركيز على التصميم الحالي' : 'Zoom to active frame'}
            aria-label={isAr ? 'التركيز على التصميم الحالي' : 'Zoom to active frame'}
          >
            <Focus className="w-3 h-3" />
            <span className="hidden lg:inline">{isAr ? 'تركيز' : 'Focus'}</span>
          </button>

          <button
            type="button"
            data-testid="fit-all-frames-btn"
            onClick={onFitAllFrames}
            className="h-7 px-2 inline-flex items-center gap-1 rounded-lg text-[10px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
            title={isAr ? 'عرض جميع التصاميم معاً' : 'Fit all frames in view'}
            aria-label={isAr ? 'عرض جميع التصاميم معاً' : 'Fit all frames in view'}
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden md:inline">{isAr ? 'عرض الكل' : 'Fit all'}</span>
          </button>

          <button
            type="button"
            data-testid="tidy-frames-btn"
            onClick={onTidyFrames}
            className="h-7 px-2 hidden sm:inline-flex items-center gap-1 rounded-lg text-[10px] font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
            title={isAr ? 'ترتيب التصاميم تلقائياً' : 'Tidy up frames'}
            aria-label={isAr ? 'ترتيب التصاميم تلقائياً' : 'Tidy up frames'}
          >
            <LayoutGrid className="w-3 h-3" />
            <span className="hidden lg:inline">{isAr ? 'ترتيب' : 'Tidy up'}</span>
          </button>
        </>
      )}
    </div>
  );
};
