import { selection, type Rect } from "./arrange";

export type AutoLayoutDirection = "horizontal" | "vertical" | "grid";
export type ConstraintAnchor = "left" | "right" | "center" | "stretch";
export type VerticalConstraintAnchor = "top" | "bottom" | "center" | "stretch";

export interface ResponsiveConstraint {
  version: 1;
  x: ConstraintAnchor;
  y: VerticalConstraintAnchor;
  canvasWidth: number;
  canvasHeight: number;
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  scaleX: number;
  scaleY: number;
}

const boundsOf = (object: any): Rect => {
  if (typeof object.getBoundingRect === "function") return object.getBoundingRect(true, true);
  const width = Number(object.width) * (Number(object.scaleX) || 1);
  const height = Number(object.height) * (Number(object.scaleY) || 1);
  return { left: Number(object.left) || 0, top: Number(object.top) || 0, width, height };
};

function validateLayout(gap: number, columns: number) {
  if (!Number.isFinite(gap) || gap < 0 || gap > 5000) throw Error("Gap must be between 0 and 5000 pixels");
  if (!Number.isInteger(columns) || columns < 1 || columns > 20) throw Error("Grid columns must be between 1 and 20");
}

export function autoLayoutSelection(
  canvas: any,
  options: { direction: AutoLayoutDirection; gap: number; columns?: number },
): number {
  const columns = options.columns ?? 2;
  validateLayout(options.gap, columns);
  const objects = selection(canvas, 2);
  const records = objects.map((object: any, index: number) => ({ object, index, bounds: boundsOf(object) }));
  const ordered = [...records].sort((a, b) => {
    if (options.direction === "horizontal") return a.bounds.left - b.bounds.left || a.bounds.top - b.bounds.top || a.index - b.index;
    if (options.direction === "vertical") return a.bounds.top - b.bounds.top || a.bounds.left - b.bounds.left || a.index - b.index;
    const rowTolerance = Math.max(1, Math.min(...records.map((item) => item.bounds.height)) * 0.5);
    return Math.abs(a.bounds.top - b.bounds.top) > rowTolerance
      ? a.bounds.top - b.bounds.top
      : a.bounds.left - b.bounds.left || a.index - b.index;
  });

  if (options.direction === "horizontal") {
    const top = Math.min(...records.map((item) => item.bounds.top));
    let cursor = Math.min(...records.map((item) => item.bounds.left));
    const rowHeight = Math.max(...records.map((item) => item.bounds.height));
    for (const item of ordered) {
      const current = boundsOf(item.object);
      item.object.set({
        left: (item.object.left || 0) + cursor - current.left,
        top: (item.object.top || 0) + top + (rowHeight - current.height) / 2 - current.top,
      });
      item.object.setCoords?.();
      cursor += item.bounds.width + options.gap;
    }
  } else if (options.direction === "vertical") {
    const left = Math.min(...records.map((item) => item.bounds.left));
    let cursor = Math.min(...records.map((item) => item.bounds.top));
    const columnWidth = Math.max(...records.map((item) => item.bounds.width));
    for (const item of ordered) {
      const current = boundsOf(item.object);
      item.object.set({
        left: (item.object.left || 0) + left + (columnWidth - current.width) / 2 - current.left,
        top: (item.object.top || 0) + cursor - current.top,
      });
      item.object.setCoords?.();
      cursor += item.bounds.height + options.gap;
    }
  } else {
    const count = Math.ceil(ordered.length / columns);
    const rowHeights = Array.from({ length: count }, (_, row) =>
      Math.max(...ordered.slice(row * columns, (row + 1) * columns).map((item) => item.bounds.height)),
    );
    const columnWidths = Array.from({ length: columns }, (_, column) =>
      Math.max(0, ...ordered.filter((_, index) => index % columns === column).map((item) => item.bounds.width)),
    );
    const rowTops: number[] = [];
    const columnLefts: number[] = [];
    rowTops[0] = Math.min(...records.map((item) => item.bounds.top));
    columnLefts[0] = Math.min(...records.map((item) => item.bounds.left));
    for (let row = 1; row < count; row++) rowTops[row] = rowTops[row - 1] + rowHeights[row - 1] + options.gap;
    for (let column = 1; column < columns; column++) columnLefts[column] = columnLefts[column - 1] + columnWidths[column - 1] + options.gap;
    ordered.forEach((item, index) => {
      const row = Math.floor(index / columns), column = index % columns;
      const current = boundsOf(item.object);
      item.object.set({
        left: (item.object.left || 0) + columnLefts[column] + (columnWidths[column] - current.width) / 2 - current.left,
        top: (item.object.top || 0) + rowTops[row] + (rowHeights[row] - current.height) / 2 - current.top,
      });
      item.object.setCoords?.();
    });
  }
  canvas.requestRenderAll?.();
  return objects.length;
}

export function setResponsiveConstraints(
  objects: any[],
  canvasWidth: number,
  canvasHeight: number,
  x: ConstraintAnchor,
  y: VerticalConstraintAnchor,
): number {
  if (!Number.isFinite(canvasWidth) || !Number.isFinite(canvasHeight) || canvasWidth <= 0 || canvasHeight <= 0 || canvasWidth > 20_000 || canvasHeight > 20_000) {
    throw Error("Canvas dimensions are invalid");
  }
  if (!["left", "right", "center", "stretch"].includes(x) || !["top", "bottom", "center", "stretch"].includes(y)) {
    throw Error("Constraint anchors are invalid");
  }
  if (!objects.length) throw Error("Select at least one object");
  let applied = 0;
  for (const object of objects) {
    // Existing constraints can be replaced; locked artwork remains protected.
    if (!object || object.locked || object.lockMovementX || object.lockMovementY) continue;
    const bounds = boundsOf(object);
    if (![bounds.left, bounds.top, bounds.width, bounds.height].every(Number.isFinite) || bounds.width <= 0 || bounds.height <= 0) continue;
    const constraint: ResponsiveConstraint = {
      version: 1,
      x,
      y,
      canvasWidth,
      canvasHeight,
      left: bounds.left,
      top: bounds.top,
      width: bounds.width,
      height: bounds.height,
      right: Math.max(0, canvasWidth - bounds.left - bounds.width),
      bottom: Math.max(0, canvasHeight - bounds.top - bounds.height),
      scaleX: Number(object.scaleX) || 1,
      scaleY: Number(object.scaleY) || 1,
    };
    object.set?.({ responsiveConstraints: constraint });
    if (!object.set) object.responsiveConstraints = constraint;
    applied += 1;
  }
  if (!applied) throw Error("Select at least one unlocked object");
  return applied;
}

export function clearResponsiveConstraints(objects: any[]): number {
  let cleared = 0;
  for (const object of objects) {
    if (!object?.responsiveConstraints) continue;
    delete object.responsiveConstraints;
    object.dirty = true;
    cleared += 1;
  }
  return cleared;
}

function isResponsiveConstraint(value: any): value is ResponsiveConstraint {
  return !!value && value.version === 1 &&
    ["left", "right", "center", "stretch"].includes(value.x) &&
    ["top", "bottom", "center", "stretch"].includes(value.y) &&
    [value.canvasWidth, value.canvasHeight, value.left, value.top, value.width, value.height, value.right, value.bottom, value.scaleX, value.scaleY]
      .every((number) => Number.isFinite(number)) &&
    value.canvasWidth > 0 && value.canvasWidth <= 20_000 &&
    value.canvasHeight > 0 && value.canvasHeight <= 20_000 &&
    value.width > 0 && value.height > 0 && value.right >= 0 && value.bottom >= 0 &&
    value.scaleX > 0 && value.scaleY > 0 && value.scaleX <= 10_000 && value.scaleY <= 10_000;
}

export function applyResponsiveConstraints(objects: any[], width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || width > 20_000 || height > 20_000) return 0;
  let updated = 0;
  const visit = (object: any) => {
    if (!object) return;
    const constraint = object.responsiveConstraints;
    if (isResponsiveConstraint(constraint)) {
      const nextScaleX = constraint.x === "stretch"
        ? constraint.scaleX * Math.max(1, width - constraint.left - constraint.right) / constraint.width
        : constraint.scaleX;
      const nextScaleY = constraint.y === "stretch"
        ? constraint.scaleY * Math.max(1, height - constraint.top - constraint.bottom) / constraint.height
        : constraint.scaleY;
      object.set?.({ scaleX: nextScaleX, scaleY: nextScaleY });
      object.setCoords?.();
      const current = boundsOf(object);
      const targetLeft = constraint.x === "right"
        ? width - constraint.right - current.width
        : constraint.x === "center"
          ? constraint.left + (width - constraint.canvasWidth) / 2
          : constraint.left;
      const targetTop = constraint.y === "bottom"
        ? height - constraint.bottom - current.height
        : constraint.y === "center"
          ? constraint.top + (height - constraint.canvasHeight) / 2
          : constraint.top;
      object.set?.({
        left: (object.left || 0) + targetLeft - current.left,
        top: (object.top || 0) + targetTop - current.top,
      });
      object.setCoords?.();
      object.dirty = true;
      updated += 1;
      return;
    }
    const children = object.type === "group" ? object.getObjects?.() || object._objects || [] : [];
    children.forEach(visit);
  };
  objects.forEach(visit);
  return updated;
}

export function responsiveConstraintsFor(object: any): ResponsiveConstraint | null {
  const value = object?.responsiveConstraints;
  return isResponsiveConstraint(value) ? value : null;
}
