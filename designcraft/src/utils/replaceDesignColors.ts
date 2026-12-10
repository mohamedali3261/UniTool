import { fabric } from 'fabric';

export type DesignPalette = { source: string; target: string };
type BackgroundResult = { value: any; changed: number };

type ColorResult = {
  changed: number;
  invalid: boolean;
  background?: any;
};

function normalizeColor(color: string): string {
  const value = color.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(value)) return `#${[...value.slice(1)].map((part) => part + part).join('')}`;
  return value;
}

function isColorValue(value: unknown): value is string {
  return typeof value === 'string' && (value.startsWith('#') || /^(rgb|hsl)a?\(/i.test(value));
}

function replaceInValue(value: any, pairs: Map<string, string>, seen = new Set<any>()): { value: any; changed: number } {
  if (isColorValue(value)) {
    const replacement = pairs.get(normalizeColor(value));
    return replacement ? { value: replacement, changed: 1 } : { value, changed: 0 };
  }
  if (!value || typeof value !== 'object' || seen.has(value)) return { value, changed: 0 };
  seen.add(value);
  if (Array.isArray(value.colorStops) && typeof value.toObject === 'function') {
    const serialized = value.toObject();
    const result = replaceInValue(serialized, pairs);
    return result.changed ? { value: new fabric.Gradient(result.value), changed: result.changed } : { value, changed: 0 };
  }
  // Patterns may contain canvas/image sources with cycles and are imagery, not flat colors.
  if ('source' in value && 'repeat' in value) {
    return { value, changed: 0 };
  }
  if (typeof value.toObject === 'function') {
    const serialized = value.toObject();
    const result = replaceInValue(serialized, pairs);
    if (!result.changed) return { value, changed: 0 };
    try {
      if (value.color && result.value.color) value.color = result.value.color;
      return { value, changed: result.changed };
    } catch {
      return { value: result.value, changed: result.changed };
    }
  }
  if (Array.isArray(value)) {
    let changed = 0;
    const next = value.map((item) => {
      const result = replaceInValue(item, pairs, seen);
      changed += result.changed;
      return result.value;
    });
    return { value: next, changed };
  }
  const output = { ...value };
  let changed = 0;
  for (const [key, current] of Object.entries(value)) {
    const result = replaceInValue(current, pairs, seen);
    if (result.changed) {
      output[key] = result.value;
      changed += result.changed;
    }
  }
  return { value: changed ? output : value, changed };
}

function visitObject(object: any, pairs: Map<string, string>, seen: Set<any>): number {
  if (!object || seen.has(object)) return 0;
  seen.add(object);
  let changed = 0;
  const children = object.type === 'activeSelection' || object.type === 'group'
    ? object.getObjects?.() || object._objects || []
    : [];
  for (const child of children) changed += visitObject(child, pairs, seen);

  for (const key of ['fill', 'stroke', 'backgroundColor', 'textBackgroundColor', 'shadow', 'styles']) {
    if (!(key in object)) continue;
    const result = replaceInValue(object[key], pairs);
    if (!result.changed) continue;
    object.set?.(key, result.value);
    if (!object.set) object[key] = result.value;
    changed += result.changed;
  }
  if (changed) {
    object.dirty = true;
    object.setCoords?.();
    if (object.type === 'image') object.applyFilters?.();
  }
  return changed;
}

function replaceBackground(background: any, pairs: Map<string, string>): BackgroundResult {
  const result = replaceInValue(background, pairs);
  return { value: result.value, changed: result.changed };
}

function collectColors(value: any, output: Set<string>, seen: Set<any>) {
  if (isColorValue(value)) {
    output.add(normalizeColor(value));
    return;
  }
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value.colorStops) && typeof value.toObject === 'function') {
    collectColors(value.toObject(), output, seen);
    return;
  }
  if ('source' in value && 'repeat' in value) return;
  if (typeof value.toObject === 'function') {
    collectColors(value.toObject(), output, seen);
    return;
  }
  if (Array.isArray(value)) value.forEach((entry) => collectColors(entry, output, seen));
  else Object.values(value).forEach((entry) => collectColors(entry, output, seen));
}

function collectObjectColors(object: any, output: Set<string>, seen: Set<any>) {
  if (!object || seen.has(object)) return;
  seen.add(object);
  const children = object.type === 'activeSelection' || object.type === 'group'
    ? object.getObjects?.() || object._objects || [] : [];
  children.forEach((child: any) => collectObjectColors(child, output, seen));
  for (const key of ['fill', 'stroke', 'backgroundColor', 'textBackgroundColor', 'shadow', 'styles']) {
    if (key in object) collectColors(object[key], output, new Set());
  }
}

function applyPairs(objects: any[], pairs: Map<string, string>, background?: any): ColorResult {
  const seen = new Set<any>();
  const objectCount = objects.reduce((count, object) => count + visitObject(object, pairs, seen), 0);
  let backgroundValue: any;
  let backgroundCount = 0;
  if (background !== undefined) {
    const result = replaceBackground(background, pairs);
    backgroundValue = result.value;
    backgroundCount = result.changed;
  }
  return {
    changed: objectCount + backgroundCount,
    invalid: false,
    ...(backgroundCount ? { background: backgroundValue } : {}),
  };
}

export function replaceDesignColors(
  objects: any[],
  pair: DesignPalette,
  background?: any,
): ColorResult {
  const source = normalizeColor(pair.source);
  const target = pair.target.trim();
  if (!isColorValue(source) || !isColorValue(target)) return { changed: 0, invalid: true };
  if (source === normalizeColor(target)) return { changed: 0, invalid: false };
  return applyPairs(objects, new Map([[source, target]]), background);
}

export function applyDesignPalette(objects: any[], palette: string[], background?: any): ColorResult {
  const colors = palette.map((color) => color.trim()).filter(isColorValue);
  if (colors.length < 2 || colors.length > 8) return { changed: 0, invalid: true };
  const colorsInUse = new Set<string>();
  const seen = new Set<any>();
  objects.forEach((object) => collectObjectColors(object, colorsInUse, seen));
  if (background !== undefined) collectColors(background, colorsInUse, new Set());
  const pairs = new Map<string, string>();
  let targetIndex = 0;
  for (const current of colorsInUse) {
    pairs.set(current, colors[targetIndex % colors.length]);
    targetIndex += 1;
  }
  return applyPairs(objects, pairs, background);
}
