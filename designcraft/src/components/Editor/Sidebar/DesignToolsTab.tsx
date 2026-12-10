import { useState } from 'react';
import { fabric } from 'fabric';
import { useDcLang } from '../../../hooks/useDcLang';
import { selection, union } from '../../../advanced/core/arrange';
import {
  autoLayoutSelection,
  clearResponsiveConstraints,
  setResponsiveConstraints,
  type AutoLayoutDirection,
  type ConstraintAnchor,
  type VerticalConstraintAnchor,
} from '../../../advanced/core/layout';
import {
  createReusableComponent,
  loadComponentLibrary,
  MAX_COMPONENTS,
  persistComponentLibrary,
  type ReusableComponent,
} from '../../../advanced/core/componentLibrary';
import { loadBrand } from '../../../advanced/core/brand';
import { applyDesignPalette, replaceDesignColors } from '../../../utils/replaceDesignColors';

interface DesignToolsTabProps {
  canvas: fabric.Canvas | null;
  canvasWidth: number;
  canvasHeight: number;
  hasStyleClipboard: boolean;
  onCopyStyle: () => void;
  onPasteStyle: () => void;
  onChanged: () => void;
}

const inputClass = 'w-full rounded-lg border border-[#454545] bg-[#202020] px-2.5 py-2 text-xs text-white outline-none focus:border-[#438c6f]';
const buttonClass = 'rounded-lg border border-[#454545] bg-[#383838] px-2.5 py-2 text-xs font-semibold text-white transition hover:border-[#438c6f] hover:bg-[#424242] disabled:cursor-not-allowed disabled:opacity-40';

function objectBounds(objects: any[]) {
  return union(objects.map((object) => object.getBoundingRect(true, true)));
}

function countLeafObjects(object: any): number {
  const children = object?.type === 'group' || object?.type === 'activeSelection'
    ? object.getObjects?.() || object._objects || []
    : [];
  return children.length ? children.reduce((count: number, child: any) => count + countLeafObjects(child), 0) : 1;
}

function newObjectId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `layer-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function DesignToolsTab({
  canvas,
  canvasWidth,
  canvasHeight,
  hasStyleClipboard,
  onCopyStyle,
  onPasteStyle,
  onChanged,
}: DesignToolsTabProps) {
  const { lang } = useDcLang();
  const ar = lang === 'ar';
  const [direction, setDirection] = useState<AutoLayoutDirection>('horizontal');
  const [gap, setGap] = useState('24');
  const [columns, setColumns] = useState('3');
  const [anchorX, setAnchorX] = useState<ConstraintAnchor>('left');
  const [anchorY, setAnchorY] = useState<VerticalConstraintAnchor>('top');
  const [sourceColor, setSourceColor] = useState('#24795e');
  const [targetColor, setTargetColor] = useState('#f59e0b');
  const [palette, setPalette] = useState<string[]>(() => loadBrand().colors.slice(0, 8));
  const [componentName, setComponentName] = useState('');
  const [components, setComponents] = useState<ReusableComponent[]>(() => loadComponentLibrary());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const selectedCount = canvas?.getActiveObjects().length || 0;
  const paletteValid = palette.length >= 2 && palette.length <= 8;
  const activeConstraints = (canvas?.getActiveObjects() || []).filter((object: any) => object.responsiveConstraints).length;

  const announce = (text: string) => setMessage(text);
  const execute = async (operation: () => void | Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await operation();
    } catch (error) {
      setMessage((ar ? 'تعذرت العملية: ' : 'Could not complete: ') + (error instanceof Error ? error.message : String(error)));
    } finally {
      setBusy(false);
    }
  };
  const commit = (text: string) => {
    canvas?.requestRenderAll();
    onChanged();
    announce(text);
  };

  const handleAutoLayout = () => execute(() => {
    if (!canvas) throw Error('Canvas is unavailable');
    const count = autoLayoutSelection(canvas, {
      direction,
      gap: Number(gap),
      columns: Number(columns),
    });
    commit(ar ? `تم ترتيب ${count} عناصر تلقائيًا.` : `Auto-layout applied to ${count} objects.`);
  });

  const handleSetConstraints = () => execute(() => {
    if (!canvas) throw Error('Canvas is unavailable');
    const objects = selection(canvas, 1);
    const count = setResponsiveConstraints(objects, canvasWidth, canvasHeight, anchorX, anchorY);
    commit(ar ? `تم حفظ القيود للعناصر المحددة (${count}). ستتكيّف عند تغيير مقاس اللوحة.` : `Responsive constraints saved for ${count} object(s). They adapt when the canvas is resized.`);
  });

  const handleClearConstraints = () => execute(() => {
    if (!canvas) throw Error('Canvas is unavailable');
    const count = clearResponsiveConstraints(canvas.getActiveObjects());
    if (!count) throw Error(ar ? 'لا توجد قيود في التحديد الحالي.' : 'No responsive constraints on the current selection.');
    commit(ar ? `تمت إزالة القيود عن ${count} عناصر.` : `Removed constraints from ${count} object(s).`);
  });

  const handleReplaceColor = () => execute(() => {
    if (!canvas) throw Error('Canvas is unavailable');
    const result = replaceDesignColors(canvas.getObjects(), { source: sourceColor, target: targetColor }, canvas.backgroundColor);
    if (result.invalid) throw Error(ar ? 'أدخل لونين صالحين.' : 'Enter two valid colors.');
    if (result.background !== undefined) canvas.setBackgroundColor(result.background as any, () => canvas.renderAll());
    if (!result.changed) {
      announce(ar ? 'لم يُعثر على اللون الأصلي في التصميم.' : 'The source color was not found in the design.');
      return;
    }
    commit(ar ? `تم استبدال اللون في ${result.changed} مواضع.` : `Replaced the color in ${result.changed} places.`);
  });

  const handleApplyPalette = () => execute(() => {
    if (!canvas) throw Error('Canvas is unavailable');
    const result = applyDesignPalette(canvas.getObjects(), palette, canvas.backgroundColor);
    if (result.invalid) throw Error(ar ? 'تحتاج اللوحة لونين صالحين على الأقل.' : 'A palette needs at least two valid colors.');
    if (result.background !== undefined) canvas.setBackgroundColor(result.background as any, () => canvas.renderAll());
    if (!result.changed) {
      announce(ar ? 'لا توجد ألوان قابلة للتطبيق.' : 'There are no colors to remap.');
      return;
    }
    commit(ar ? `طُبقت اللوحة على ${result.changed} مواضع في التصميم.` : `Applied the palette to ${result.changed} color stops and fills.`);
  });

  const updatePalette = (index: number, color: string) => setPalette((current) => current.map((value, i) => i === index ? color : value));

  const handleSaveComponent = () => execute(() => {
    if (!canvas) throw Error('Canvas is unavailable');
    if (components.length >= MAX_COMPONENTS) throw Error(ar ? `المكتبة ممتلئة (${MAX_COMPONENTS} مكونًا).` : `Library limit reached (${MAX_COMPONENTS} components).`);
    const objects = selection(canvas, 1);
    const active = canvas.getActiveObject() as any;
    const bounds = objectBounds(objects);
    let componentObjects = objects;
    if (active?.type === 'activeSelection') {
      const grouped = active.toObject([
        'id', 'name', 'locked', 'lockMovementX', 'lockMovementY', 'lockScalingX', 'lockScalingY', 'lockRotation',
        'clipCornerTL', 'clipCornerTR', 'clipCornerBR', 'clipCornerBL', 'cropTop', 'cropBottom', 'cropLeft', 'cropRight',
        'fadeTop', 'fadeBottom', 'fadeLeft', 'fadeRight', 'fadeRadial', '_originalSrc', 'responsiveConstraints',
      ]);
      grouped.type = 'group';
      grouped.subTargetCheck = true;
      componentObjects = [grouped];
    }
    const objectCount = objects.reduce((count, object) => count + countLeafObjects(object), 0);
    const component = createReusableComponent(componentName, componentObjects, bounds, Date.now(), undefined, objectCount);
    const next = [component, ...components];
    persistComponentLibrary(next);
    setComponents(next);
    setComponentName('');
    announce(ar ? `حُفظ «${component.name}» في مكتبة المكونات.` : `Saved “${component.name}” to the component library.`);
  });

  const handleInsertComponent = (component: ReusableComponent) => execute(async () => {
    if (!canvas) throw Error('Canvas is unavailable');
    const targetLeft = (canvasWidth - component.width) / 2;
    const targetTop = (canvasHeight - component.height) / 2;
    const payload = component.objects.map((object) => ({
      ...JSON.parse(JSON.stringify(object)),
      left: (Number(object.left) || 0) + targetLeft,
      top: (Number(object.top) || 0) + targetTop,
      id: newObjectId(),
      responsiveConstraints: undefined,
      locked: false,
      lockMovementX: false,
      lockMovementY: false,
      lockScalingX: false,
      lockScalingY: false,
      lockRotation: false,
      selectable: true,
      evented: true,
    }));
    const objects = await new Promise<any[]>((resolve, reject) => {
      fabric.util.enlivenObjects(payload, (enlivened: any[]) => {
        if (!enlivened?.length) reject(Error('COMPONENT_LOAD_FAILED'));
        else resolve(enlivened);
      });
    });
    canvas.discardActiveObject();
    canvas.add(...objects);
    const active = objects.length === 1 ? objects[0] : new fabric.ActiveSelection(objects, { canvas });
    canvas.setActiveObject(active);
    canvas.requestRenderAll();
    onChanged();
    announce(ar ? `أُضيف «${component.name}» إلى منتصف اللوحة.` : `Inserted “${component.name}” at the center of the canvas.`);
  });

  const handleRemoveComponent = (component: ReusableComponent) => execute(() => {
    const next = components.filter((item) => item.id !== component.id);
    persistComponentLibrary(next);
    setComponents(next);
    announce(ar ? `أُزيل «${component.name}» من المكتبة.` : `Removed “${component.name}” from the library.`);
  });

  return (
    <div className="space-y-4 text-white" dir={ar ? 'rtl' : 'ltr'} data-testid="design-tools-tab">
      <section className="space-y-2 rounded-xl border border-[#3e3e3e] bg-[#252525] p-3" aria-labelledby="dc-style-tools-title">
        <h3 id="dc-style-tools-title" className="text-xs font-bold">{ar ? 'نسخ ولصق المظهر' : 'Copy & paste appearance'}</h3>
        <p className="text-[10px] leading-relaxed text-slate-400">{ar ? 'ينقل الألوان والحدود والظلال والخطوط والفلاتر، دون تغيير المحتوى أو المقاس أو الموقع. يعمل مع الأشكال والصور والنصوص والمجموعات.' : 'Copies colors, strokes, shadows, typography and image filters—not content, size or position. Works with shapes, photos, text and groups.'}</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={buttonClass} disabled={!selectedCount || busy} onClick={() => { onCopyStyle(); announce(ar ? 'تم نسخ مظهر العنصر المحدد.' : 'Selected appearance copied.'); }} data-testid="copy-object-style">{ar ? 'نسخ المظهر' : 'Copy appearance'}</button>
          <button type="button" className={buttonClass} disabled={!selectedCount || !hasStyleClipboard || busy} onClick={() => { onPasteStyle(); announce(ar ? 'تم تطبيق المظهر على التحديد.' : 'Appearance applied to the selection.'); }} data-testid="paste-object-style">{ar ? 'لصق المظهر' : 'Paste appearance'}</button>
        </div>
        <p className="text-[9px] text-slate-500">{ar ? 'اختصار: Ctrl/⌘ + Shift + C ثم Ctrl/⌘ + Shift + V' : 'Shortcut: Ctrl/⌘ + Shift + C, then Ctrl/⌘ + Shift + V'}</p>
      </section>

      <section className="space-y-2 rounded-xl border border-[#3e3e3e] bg-[#252525] p-3" aria-labelledby="dc-colors-title">
        <h3 id="dc-colors-title" className="text-xs font-bold">{ar ? 'ألوان التصميم بالكامل' : 'Design-wide colors'}</h3>
        <p className="text-[10px] leading-relaxed text-slate-400">{ar ? 'استبدل لونًا محددًا أو أعد توزيع لوحة الألوان على التعبئات والتدرجات والنصوص والظلال والخلفية.' : 'Replace one color or remap the palette across fills, gradients, text, shadows and the canvas background.'}</p>
        <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <label className="space-y-1 text-[9px] text-slate-400">{ar ? 'اللون الأصلي' : 'Find color'}<input aria-label={ar ? 'اللون الأصلي' : 'Find color'} type="color" value={sourceColor} onChange={(event) => setSourceColor(event.target.value)} className="h-9 w-full cursor-pointer rounded border border-[#454545] bg-[#202020] p-1" /></label>
          <label className="space-y-1 text-[9px] text-slate-400">{ar ? 'اللون البديل' : 'Replace with'}<input aria-label={ar ? 'اللون البديل' : 'Replace with'} type="color" value={targetColor} onChange={(event) => setTargetColor(event.target.value)} className="h-9 w-full cursor-pointer rounded border border-[#454545] bg-[#202020] p-1" /></label>
          <button type="button" className={buttonClass} disabled={!canvas || busy} onClick={handleReplaceColor} data-testid="replace-design-color">{ar ? 'استبدال' : 'Replace'}</button>
        </div>
        <div className="space-y-2 border-t border-[#3e3e3e] pt-2">
          <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-semibold">{ar ? 'لوحة الألوان' : 'Color palette'}</span><span className="text-[9px] text-slate-500">{palette.length}/8</span></div>
          <div className="grid grid-cols-4 gap-2">
            {palette.map((color, index) => <div key={index} className="flex min-w-0 items-center gap-1 rounded-md border border-[#3e3e3e] bg-[#202020] p-1"><input aria-label={`${ar ? 'لون اللوحة' : 'Palette color'} ${index + 1}`} type="color" value={color} onChange={(event) => updatePalette(index, event.target.value)} className="h-7 min-w-0 flex-1 cursor-pointer rounded bg-transparent" /><button type="button" aria-label={`${ar ? 'حذف اللون' : 'Remove color'} ${index + 1}`} onClick={() => setPalette((current) => current.filter((_, i) => i !== index))} disabled={palette.length <= 2 || busy} className="px-1 text-xs text-slate-400 hover:text-red-300 disabled:opacity-30">×</button></div>)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={buttonClass} disabled={!paletteValid || busy} onClick={handleApplyPalette} data-testid="apply-design-palette">{ar ? 'تطبيق اللوحة' : 'Apply palette'}</button>
            <button type="button" className={buttonClass} disabled={palette.length >= 8 || busy} onClick={() => setPalette((current) => [...current, '#24795e'])}>{ar ? 'إضافة لون' : 'Add color'}</button>
          </div>
        </div>
      </section>

      <section className="space-y-2 rounded-xl border border-[#3e3e3e] bg-[#252525] p-3" aria-labelledby="dc-auto-layout-title">
        <h3 id="dc-auto-layout-title" className="text-xs font-bold">{ar ? 'تخطيط تلقائي وقيود الاستجابة' : 'Auto layout & responsive constraints'}</h3>
        <label className="space-y-1 text-[10px] text-slate-400">{ar ? 'نمط التخطيط' : 'Layout direction'}
          <select value={direction} onChange={(event) => setDirection(event.target.value as AutoLayoutDirection)} className={inputClass}>
            <option value="horizontal">{ar ? 'صف أفقي' : 'Horizontal row'}</option><option value="vertical">{ar ? 'عمود رأسي' : 'Vertical column'}</option><option value="grid">{ar ? 'شبكة' : 'Grid'}</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-[10px] text-slate-400">{ar ? 'المسافة (px)' : 'Gap (px)'}<input aria-label={ar ? 'المسافة (px)' : 'Gap (px)'} type="number" min="0" max="5000" value={gap} onChange={(event) => setGap(event.target.value)} className={inputClass} /></label>
          {direction === 'grid' && <label className="space-y-1 text-[10px] text-slate-400">{ar ? 'أعمدة الشبكة' : 'Grid columns'}<input aria-label={ar ? 'أعمدة الشبكة' : 'Grid columns'} type="number" min="1" max="20" value={columns} onChange={(event) => setColumns(event.target.value)} className={inputClass} /></label>}
        </div>
        <button type="button" className={`${buttonClass} w-full`} disabled={selectedCount < 2 || busy} onClick={handleAutoLayout} data-testid="auto-layout-selection">{ar ? 'ترتيب التحديد تلقائيًا' : 'Auto-layout selection'}</button>
        <p className="border-t border-[#3e3e3e] pt-2 text-[10px] text-slate-400">{ar ? 'احفظ نقاط الارتكاز للعناصر ثم غيّر مقاس اللوحة؛ ستتحرك أو تتمدد بحسب القيود. القيود محفوظة داخل ملف المشروع.' : 'Save each object’s anchors, then resize the canvas. Objects reposition or stretch to match; constraints travel with the project file.'}</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-[10px] text-slate-400">{ar ? 'أفقي' : 'Horizontal'}<select value={anchorX} onChange={(event) => setAnchorX(event.target.value as ConstraintAnchor)} className={inputClass}><option value="left">{ar ? 'يسار' : 'Left'}</option><option value="right">{ar ? 'يمين' : 'Right'}</option><option value="center">{ar ? 'وسط' : 'Center'}</option><option value="stretch">{ar ? 'تمدد' : 'Stretch'}</option></select></label>
          <label className="space-y-1 text-[10px] text-slate-400">{ar ? 'رأسي' : 'Vertical'}<select value={anchorY} onChange={(event) => setAnchorY(event.target.value as VerticalConstraintAnchor)} className={inputClass}><option value="top">{ar ? 'أعلى' : 'Top'}</option><option value="bottom">{ar ? 'أسفل' : 'Bottom'}</option><option value="center">{ar ? 'وسط' : 'Center'}</option><option value="stretch">{ar ? 'تمدد' : 'Stretch'}</option></select></label>
        </div>
        <div className="grid grid-cols-2 gap-2"><button type="button" className={buttonClass} disabled={!selectedCount || busy} onClick={handleSetConstraints} data-testid="set-responsive-constraints">{ar ? 'حفظ القيود' : 'Set constraints'}</button><button type="button" className={buttonClass} disabled={!activeConstraints || busy} onClick={handleClearConstraints}>{ar ? 'مسح القيود' : 'Clear constraints'}</button></div>
      </section>

      <section className="space-y-2 rounded-xl border border-[#3e3e3e] bg-[#252525] p-3" aria-labelledby="dc-components-title">
        <h3 id="dc-components-title" className="text-xs font-bold">{ar ? 'مكتبة المكونات القابلة لإعادة الاستخدام' : 'Reusable component library'}</h3>
        <p className="text-[10px] leading-relaxed text-slate-400">{ar ? 'احفظ شكلًا أو مجموعة عناصر في هذا المتصفح، ثم أدرج نسخة جديدة في منتصف أي لوحة.' : 'Save an object or multi-object selection in this browser, then insert a fresh copy on any artboard.'}</p>
        <div className="space-y-2"><input aria-label={ar ? 'اسم المكون' : 'Component name'} maxLength={80} value={componentName} onChange={(event) => setComponentName(event.target.value)} placeholder={ar ? 'اسم المكون' : 'Component name'} className={inputClass} /><button type="button" className={`${buttonClass} w-full`} disabled={!canvas || !selectedCount || !componentName.trim() || busy || components.length >= MAX_COMPONENTS} onClick={handleSaveComponent} data-testid="save-reusable-component">{ar ? `حفظ التحديد كمكون (${components.length}/${MAX_COMPONENTS})` : `Save selection as component (${components.length}/${MAX_COMPONENTS})`}</button></div>
        {components.length === 0 ? <p className="rounded-lg border border-dashed border-[#454545] p-3 text-center text-[10px] text-slate-500">{ar ? 'لا توجد مكونات محفوظة بعد.' : 'No saved components yet.'}</p> : <ul className="space-y-1.5" aria-label={ar ? 'المكونات المحفوظة' : 'Saved components'}>{components.map((component) => <li key={component.id} className="flex items-center gap-2 rounded-lg border border-[#3e3e3e] bg-[#202020] p-2"><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-semibold" title={component.name}>{component.name}</div><div className="text-[9px] text-slate-500">{component.objectCount} {ar ? 'عنصر ·' : 'objects ·'} {Math.round(component.width)} × {Math.round(component.height)} px</div></div><button type="button" className="rounded-md bg-[#24795e] px-2 py-1.5 text-[10px] font-semibold text-white hover:bg-[#1d634b] disabled:opacity-40" disabled={!canvas || busy} onClick={() => handleInsertComponent(component)} data-testid={`insert-component-${component.id}`}>{ar ? 'إدراج' : 'Insert'}</button><button type="button" className="rounded-md px-1.5 py-1 text-sm text-slate-500 hover:text-red-300" disabled={busy} aria-label={`${ar ? 'حذف' : 'Delete'} ${component.name}`} onClick={() => handleRemoveComponent(component)}>×</button></li>)}</ul>}
      </section>
      {message && <p role="status" className="rounded-lg border border-[#438c6f]/40 bg-[#24795e]/10 p-2.5 text-[10px] leading-relaxed text-[#b6e5d2]">{message}</p>}
    </div>
  );
}
