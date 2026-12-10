import {ElementStyleExtras} from './ElementStyleExtras';
import {elementKind} from '../../../utils/elementStyle';
import './properties-panel.css';
import React from 'react';
import { ActiveObjectProperties } from '../../../types';
import { TextProperties } from './TextProperties';
import { ShapeProperties } from './ShapeProperties';
import { ImageProperties } from './ImageProperties';
import { AlignProperties } from './AlignProperties';
import { CanvasProperties } from './CanvasProperties';
import type { CartonSize } from '../../../packaging/geometry';
import type { PackagingUnit } from '../../../packaging/units';
import { X, ChevronLeft, Type, Image as ImageIcon, Shapes, Layers, Palette } from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';
import type { DistributionAxis } from '../../../advanced/core/arrange';

interface PropertiesPanelProps {
  selectedObjectCount: number;
  onDistribute: (axis: DistributionAxis, spacing?: number) => void;
  onStartCrop: () => void;
  activeProperties: ActiveObjectProperties | null;
  canvasWidth: number;
  canvasHeight: number;
  isPackaging?: boolean;
  packagingSize?: CartonSize | null;
  backgroundColor: string;
  onUpdateProperty: (key: string, value: any) => void;
  onAlign: (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
  onApplyImageFilter: (filterType: string, value?: any) => void;
  onResizeCanvas: (w: number, h: number) => void;
  onResizeCarton?: (next: CartonSize) => void;
  onOpenCartonResizeModal?: (unit: PackagingUnit) => void;
  onSetBackgroundColor: (color: string) => void;
  onSetBackgroundGradient: (stops: string[]) => void;
  onDeselect: () => void;
  onClosePanel?: () => void;
  onResetTextFormatting?: () => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedObjectCount, onDistribute,
  activeProperties, onStartCrop,
  canvasWidth,
  canvasHeight,
  isPackaging,
  packagingSize,
  backgroundColor,
  onUpdateProperty,
  onAlign,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onDuplicate,
  onDelete,
  onToggleLock,
  onApplyImageFilter,
  onResizeCanvas,
  onResizeCarton,
  onOpenCartonResizeModal,
  onSetBackgroundColor,
  onSetBackgroundGradient,
  onDeselect,
  onClosePanel, onResetTextFormatting
}) => {
  const { t, lang } = useDcLang();
  const isText =
    activeProperties?.type === 'textbox' ||
    activeProperties?.type === 'text' ||
    activeProperties?.type === 'i-text';
  const isImage = activeProperties?.type === 'image';
  const isShape =
    activeProperties?.type === 'rect' ||
    activeProperties?.type === 'circle' ||
    activeProperties?.type === 'triangle' ||
    activeProperties?.type === 'polygon' ||
    activeProperties?.type === 'line' ||
    activeProperties?.type === 'path' || activeProperties?.type === 'ellipse' || activeProperties?.type === 'polyline';
  const isGroupOrIcon = activeProperties?.type === 'group' || activeProperties?.type === 'activeSelection';

  const isLocked = !!(
    activeProperties?.lockMovementX ||
    activeProperties?.lockMovementY ||
    activeProperties?.lockRotation
  );

  // Type-aware header badge: neutral monochrome icon + site-emerald accent tag
  const heading = (() => {
    if (isText) return { Icon: Type, cls: 'bg-[#24795e]/18 text-[#85ccac]' };
    if (isImage) return { Icon: ImageIcon, cls: 'bg-[#24795e]/18 text-[#85ccac]' };
    if (isShape) return { Icon: Shapes, cls: 'bg-[#24795e]/18 text-[#85ccac]' };
    if (isGroupOrIcon) return { Icon: Layers, cls: 'bg-[#24795e]/18 text-[#85ccac]' };
    if (activeProperties) return { Icon: Shapes, cls: 'bg-[#24795e]/18 text-[#85ccac]' };
    return { Icon: Palette, cls: 'bg-[#24795e]/18 text-[#85ccac]' };
  })();

  return (
    <aside
      id="editor-properties-panel"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="w-full max-w-full min-w-0 md:w-[244px] dc-properties bg-[#2c2c2c] md:border-l border-[#3e3e3e] flex flex-col h-full shrink-0 select-none z-20"
    >
      {/* Panel Header (Figma UI3 Inspector Header) */}
      <div
        id="editor-properties-header"
        className="min-h-8 py-1 px-2.5 border-b border-[#3e3e3e] flex items-center justify-between bg-[#2c2c2c] shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10.5px] font-bold shrink-0 ${heading.cls}`}>
            {lang === 'ar' ? 'التصميم' : 'Design'}
          </span>
          <div className="min-w-0">
            <h3 className="text-[11px] font-semibold text-white leading-tight truncate flex items-center gap-1">
              <heading.Icon className="w-3 h-3 opacity-75 shrink-0" strokeWidth={1.5} />
              <span className="truncate">
                {activeProperties ? ({text:lang==='ar'?'نص':'Text',image:lang==='ar'?'صورة':'Image',line:lang==='ar'?'خط':'Line',group:lang==='ar'?'مجموعة':'Group',shape:lang==='ar'?'شكل':'Shape',object:lang==='ar'?'عنصر':'Object'}[elementKind(activeProperties.type)]) : (lang === 'ar' ? 'اللوحة' : 'Frame')}
              </span>
            </h3>
            <p dir="ltr" className="text-[9px] text-slate-400 font-mono leading-none truncate">
              {activeProperties ? t.propsElement : `${Math.round(canvasWidth)} × ${Math.round(canvasHeight)} px`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {activeProperties && (
            <button
              type="button"
              onClick={onDeselect}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-[#383838] transition"
              title={t.propsDeselect}
              aria-label={t.propsDeselect}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          )}
          {onClosePanel && (
            <button
              type="button"
              onClick={onClosePanel}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-[#383838] transition"
              title={t.propsCollapse}
              aria-label={t.propsCollapse}
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Panel Body */}
      <div className="properties-scroll dc-scrollbar-right flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2.5" dir="ltr">
        <div className="properties-scroll-content space-y-2.5" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <p className="sr-only">{activeProperties ? (lang === 'ar' ? 'عدّل مظهر العنصر هنا. تغييراتك قابلة للتراجع باستخدام Ctrl + Z.' : 'Style the selected object here. Undo changes with Ctrl + Z.') : (lang === 'ar' ? 'حدد عنصرًا لتعديل مظهره، أو اضبط مقاس اللوحة وخلفيتها أدناه.' : 'Select an object to style it, or adjust the canvas size and background below.')}</p>
        {activeProperties && <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-[var(--fg-border,#3e3e3e)]">
          <button type="button" onClick={onDuplicate} className="rounded-md border border-[#3e3e3e] bg-[#383838] px-2 py-1 text-[10.5px] font-medium text-white hover:border-[#438c6f] transition">{lang === 'ar' ? 'تكرار العنصر' : 'Duplicate object'}</button>
          <button type="button" aria-pressed={isLocked} onClick={onToggleLock} className="rounded-md border border-[#3e3e3e] bg-[#383838] px-2 py-1 text-[10.5px] font-medium text-white hover:border-[#438c6f] transition">{isLocked ? (lang === 'ar' ? 'إلغاء القفل' : 'Unlock object') : (lang === 'ar' ? 'قفل العنصر' : 'Lock object')}</button>
        </div>}
        {/* If an active object is selected */}
        {activeProperties ? (
          <>
            {/* 1. Context Specific Editor */}
            {isText && (
              <TextProperties
                properties={activeProperties}
                onUpdate={onUpdateProperty}
                onResetFormatting={onResetTextFormatting}
              />
            )}

            {isShape && (
              <ShapeProperties
                properties={activeProperties}
                onUpdate={onUpdateProperty}
              />
            )}

            {isImage && <section className="dc-element-extras" aria-label={lang === 'ar' ? 'قص الصورة' : 'Crop image'}>
              <h4>{lang === 'ar' ? 'قص الصورة' : 'Crop image'}</h4>
              <button type="button" className="dc-start-crop" disabled={isLocked} onClick={onStartCrop}>{lang === 'ar' ? 'قص الصورة' : 'Crop image'}</button>
            </section>}
            {isImage && (
              <ImageProperties
                properties={activeProperties}
                onUpdate={onUpdateProperty}
                onApplyFilter={onApplyImageFilter}
              />
            )}

            <ElementStyleExtras properties={activeProperties} onUpdate={onUpdateProperty}/>

            {/* 2. Global Alignment & Ordering Tools */}
            <AlignProperties
              selectedObjectCount={selectedObjectCount}
              onDistribute={onDistribute}
              onAlign={onAlign}
              onBringForward={onBringForward}
              onSendBackward={onSendBackward}
              onBringToFront={onBringToFront}
              onSendToBack={onSendToBack}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
              onToggleLock={onToggleLock}
              isLocked={isLocked}
            />
          </>
        ) : (
          /* 3. Global Canvas Properties (Size & Background) */
          <CanvasProperties
            width={canvasWidth}
            height={canvasHeight}
            isPackaging={isPackaging}
            packagingSize={packagingSize}
            backgroundColor={backgroundColor}
            onResizeCanvas={onResizeCanvas}
            onResizeCarton={onResizeCarton}
            onOpenCartonResizeModal={onOpenCartonResizeModal}
            onSetBackgroundColor={onSetBackgroundColor}
            onSetBackgroundGradient={onSetBackgroundGradient}
          />
        )}
        </div>
      </div>
    </aside>
  );
};
