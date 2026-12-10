export const COMPONENT_LIBRARY_KEY = "designcraft_components_v1";
export const MAX_COMPONENTS = 30;
export const MAX_COMPONENT_STORAGE_BYTES = 3_500_000;

export interface ReusableComponent {
  id: string;
  name: string;
  createdAt: number;
  width: number;
  height: number;
  objectCount: number;
  objects: any[];
}

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function storageOrDefault(storage?: StorageLike): StorageLike {
  if (storage) return storage;
  if (typeof localStorage === "undefined") throw Error("Component storage is unavailable");
  return localStorage;
}

function jsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}

function safeResource(value: string): boolean {
  return /^https?:\/\//i.test(value) || /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(value);
}

function validateResources(value: any, depth = 0, seen = new Set<any>()): boolean {
  if (depth > 30) return false;
  if (typeof value === 'string') return true;
  if (!value || typeof value !== 'object') return true;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) return value.every((entry) => validateResources(entry, depth + 1, seen));
  if (value.type === 'image' && (typeof value.src !== 'string' || !safeResource(value.src))) return false;
  for (const [key, child] of Object.entries(value)) {
    if (["__proto__", "prototype", "constructor"].includes(key)) return false;
    if (["src", "source", "_originalSrc"].includes(key) && typeof child === 'string' && child && !safeResource(child)) return false;
    if (!validateResources(child, depth + 1, seen)) return false;
  }
  return true;
}

export function validateReusableComponent(value: unknown): ReusableComponent {
  if (!value || typeof value !== "object") throw Error("Invalid component");
  const component = value as ReusableComponent;
  if (
    typeof component.id !== "string" || !component.id || component.id.length > 120 ||
    typeof component.name !== "string" || !component.name.trim() || component.name.length > 80 ||
    !Number.isFinite(component.createdAt) ||
    !Number.isFinite(component.width) || component.width <= 0 || component.width > 100_000 ||
    !Number.isFinite(component.height) || component.height <= 0 || component.height > 100_000 ||
    (component.objectCount !== undefined && (!Number.isInteger(component.objectCount) || component.objectCount < 1 || component.objectCount > 100)) ||
    !Array.isArray(component.objects) || component.objects.length < 1 || component.objects.length > 100 ||
    component.objects.some((object) => !object || typeof object !== "object" || typeof object.type !== "string" || !validateResources(object))
  ) throw Error("Invalid component");
  if (jsonBytes(component) > MAX_COMPONENT_STORAGE_BYTES) throw Error("Component is too large to store");
  return {
    id: component.id,
    name: component.name.trim(),
    createdAt: component.createdAt,
    width: component.width,
    height: component.height,
    objectCount: component.objectCount ?? component.objects.length,
    objects: JSON.parse(JSON.stringify(component.objects)),
  };
}

export function loadComponentLibrary(storage?: StorageLike): ReusableComponent[] {
  try {
    const raw = storageOrDefault(storage).getItem(COMPONENT_LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > MAX_COMPONENTS) return [];
    return parsed.map(validateReusableComponent);
  } catch {
    return [];
  }
}

export function persistComponentLibrary(components: ReusableComponent[], storage?: StorageLike): void {
  if (!Array.isArray(components) || components.length > MAX_COMPONENTS) throw Error(`Library limit is ${MAX_COMPONENTS} components`);
  const validated = components.map(validateReusableComponent);
  const data = JSON.stringify(validated);
  if (new TextEncoder().encode(data).byteLength > MAX_COMPONENT_STORAGE_BYTES) {
    throw Error("Component library storage limit reached; remove large components first");
  }
  storageOrDefault(storage).setItem(COMPONENT_LIBRARY_KEY, data);
}

export function createReusableComponent(
  name: string,
  objects: any[],
  bounds: { left: number; top: number; width: number; height: number },
  now = Date.now(),
  id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `component-${now}-${Math.random().toString(36).slice(2, 9)}`,
  objectCount = objects.length,
): ReusableComponent {
  if (!name.trim()) throw Error("Component name is required");
  if (!objects.length || objects.length > 100) throw Error("Select between 1 and 100 objects");
  if (!Number.isFinite(bounds.width) || !Number.isFinite(bounds.height) || bounds.width <= 0 || bounds.height <= 0) {
    throw Error("Component dimensions are invalid");
  }
  const component = validateReusableComponent({
    id,
    name: name.trim(),
    createdAt: now,
    width: bounds.width,
    height: bounds.height,
    objectCount,
    objects: objects.map((object) => {
      const json = typeof object.toObject === "function" ? object.toObject([
        "id", "name", "locked", "lockMovementX", "lockMovementY", "lockScalingX", "lockScalingY", "lockRotation",
        "clipCornerTL", "clipCornerTR", "clipCornerBR", "clipCornerBL", "cropTop", "cropBottom", "cropLeft", "cropRight",
        "fadeTop", "fadeBottom", "fadeLeft", "fadeRight", "fadeRadial", "_originalSrc", "responsiveConstraints",
      ]) : JSON.parse(JSON.stringify(object));
      return {
        ...json,
        left: (Number(json.left) || 0) - bounds.left,
        top: (Number(json.top) || 0) - bounds.top,
      };
    }),
  });
  return component;
}
