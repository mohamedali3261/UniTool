import { fabric } from 'fabric';

const COMMON_STYLE_KEYS = [
  'fill', 'stroke', 'strokeWidth', 'strokeDashArray', 'strokeDashOffset',
  'strokeLineCap', 'strokeLineJoin', 'strokeMiterLimit', 'strokeUniform',
  'opacity', 'shadow', 'backgroundColor', 'globalCompositeOperation', 'paintFirst',
] as const;
const TEXT_STYLE_KEYS = [
  'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'textAlign', 'lineHeight',
  'charSpacing', 'underline', 'overline', 'linethrough', 'textBackgroundColor',
] as const;
const IMAGE_STYLE_KEYS = [
  'clipCornerTL', 'clipCornerTR', 'clipCornerBR', 'clipCornerBL',
  'fadeTop', 'fadeBottom', 'fadeLeft', 'fadeRight', 'fadeRadial',
  'brightness', 'contrast', 'grayscale', 'sepia', 'blur',
] as const;

type SnapshotValue =
  | { kind: 'gradient'; value: any }
  | { kind: 'pattern'; source: CanvasImageSource; repeat: string; offsetX: number; offsetY: number; patternTransform?: number[] }
  | { kind: 'shadow'; value: any }
  | { kind: 'filters'; value: any[] }
  | { kind: 'plain'; value: any };

export interface ObjectStyleClipboard {
  version: 1;
  sourceType: string;
  values: Record<string, SnapshotValue>;
  childStyles?: ObjectStyleClipboard[];
}

const isText = (object: any) => object && ['textbox', 'i-text', 'text'].includes(object.type);
const isImage = (object: any) => object?.type === 'image';
const childrenOf = (object: any): any[] => object?.getObjects?.() || object?._objects || [];

function snapshotValue(key: string, value: any): SnapshotValue {
  if (key === 'shadow') {
    return { kind: 'shadow', value: value?.toObject?.() ?? value ?? null };
  }
  if (key === 'filters') {
    return {
      kind: 'filters',
      value: (Array.isArray(value) ? value : []).filter(Boolean).map((filter) =>
        typeof filter.toObject === 'function' ? filter.toObject() : { ...filter },
      ),
    };
  }
  if (value && typeof value === 'object' && Array.isArray(value.colorStops) && typeof value.toObject === 'function') {
    return { kind: 'gradient', value: value.toObject() };
  }
  if (value && typeof value === 'object' && value.source) {
    return {
      kind: 'pattern',
      source: value.source,
      repeat: value.repeat || 'repeat',
      offsetX: Number(value.offsetX) || 0,
      offsetY: Number(value.offsetY) || 0,
      patternTransform: Array.isArray(value.patternTransform) ? [...value.patternTransform] : undefined,
    };
  }
  if (Array.isArray(value)) return { kind: 'plain', value: [...value] };
  return { kind: 'plain', value };
}

function restoreValue(_key: string, snapshot: SnapshotValue): any {
  switch (snapshot.kind) {
    case 'gradient':
      return new fabric.Gradient(snapshot.value);
    case 'pattern':
      return new fabric.Pattern({
        source: snapshot.source,
        repeat: snapshot.repeat,
        offsetX: snapshot.offsetX,
        offsetY: snapshot.offsetY,
        patternTransform: snapshot.patternTransform,
      } as any);
    case 'shadow':
      return snapshot.value ? new fabric.Shadow(snapshot.value) : null;
    case 'filters': {
      const registry = fabric.Image.filters as any;
      return snapshot.value.flatMap((filter) => {
        const Constructor = registry?.[filter?.type];
        if (!Constructor) return [];
        try { return [new Constructor(filter)]; } catch { return []; }
      });
    }
    case 'plain':
      return Array.isArray(snapshot.value) ? [...snapshot.value] : snapshot.value;
    default:
      return undefined;
  }
}

export function copyObjectStyle(object: any): ObjectStyleClipboard {
  if (!object || typeof object !== 'object') throw Error('Select an object first');
  const values: Record<string, SnapshotValue> = {};
  const keys = [
    ...COMMON_STYLE_KEYS,
    ...(isText(object) ? TEXT_STYLE_KEYS : []),
    ...(isImage(object) ? IMAGE_STYLE_KEYS : []),
    ...(isImage(object) ? ['filters'] as const : []),
  ];
  for (const key of keys) {
    if (key in object) values[key] = snapshotValue(key, (object as any)[key]);
  }
  const childStyles = object.type === 'group'
    ? childrenOf(object).map(copyObjectStyle)
    : undefined;
  return { version: 1, sourceType: String(object.type || 'object'), values, ...(childStyles ? { childStyles } : {}) };
}

function applyValues(object: any, clipboard: ObjectStyleClipboard): boolean {
  const patch: Record<string, any> = {};
  for (const key of COMMON_STYLE_KEYS) {
    const snapshot = clipboard.values[key];
    if (snapshot && key in object) patch[key] = restoreValue(key, snapshot);
  }
  if (isText(object)) {
    for (const key of TEXT_STYLE_KEYS) {
      const snapshot = clipboard.values[key];
      if (snapshot) patch[key] = restoreValue(key, snapshot);
    }
    // Text content is preserved, but stale per-character overrides are removed
    // so the pasted typography is visually consistent across the target string.
    patch.styles = {};
  }
  if (isImage(object)) {
    for (const key of IMAGE_STYLE_KEYS) {
      const snapshot = clipboard.values[key];
      if (snapshot) patch[key] = restoreValue(key, snapshot);
    }
    const filters = clipboard.values.filters;
    if (filters) patch.filters = restoreValue('filters', filters);
  }
  if (!Object.keys(patch).length) return false;
  object.set(patch);
  if (isText(object)) object.initDimensions?.();
  if (isImage(object)) object.applyFilters?.();
  object.setCoords?.();
  object.dirty = true;
  return true;
}

function applyToOne(object: any, clipboard: ObjectStyleClipboard): boolean {
  if (!object || object.locked || object.lockMovementX || object.lockMovementY) return false;
  const children = childrenOf(object);
  if (object.type === 'activeSelection') {
    let changed = false;
    const broadcastStyle = clipboard.childStyles?.[0] || clipboard;
    for (const child of children) changed = applyToOne(child, broadcastStyle) || changed;
    if (changed) object.setCoords?.();
    return changed;
  }
  if (object.type === 'group' && children.length) {
    if (clipboard.childStyles) {
      if (clipboard.childStyles.length !== children.length) return false;
      let changed = applyValues(object, clipboard);
      children.forEach((child, index) => { changed = applyToOne(child, clipboard.childStyles![index]) || changed; });
      if (changed) {
        object.addWithUpdate?.();
        object.setCoords?.();
        object.dirty = true;
      }
      return changed;
    }
    let changed = false;
    for (const child of children) changed = applyToOne(child, clipboard) || changed;
    if (changed) {
      object.addWithUpdate?.();
      object.setCoords?.();
      object.dirty = true;
    }
    return changed;
  }
  if (clipboard.childStyles?.length) return applyToOne(object, clipboard.childStyles[0]);
  return applyValues(object, clipboard);
}

/** Applies visual style only; content, position, size, rotation and lock state are never copied. */
export function pasteObjectStyle(target: any, clipboard: ObjectStyleClipboard): boolean {
  if (!clipboard || clipboard.version !== 1 || !clipboard.values) return false;
  return applyToOne(target, clipboard);
}
