/** Coordinate maths for the outline stage: em units ⇄ screen pixels. */
import { useCallback, useMemo } from 'react';

export interface StageViewport {
  width: number;
  height: number;
  zoom: number;
  pan: { x: number; y: number };
  upm: number;
  padding: number;
  /** Visible glyph bounds; when present, the stage centres this box. */
  focus?: { x1: number; y1: number; x2: number; y2: number } | null;
}

export interface Mapper {
  toScreen: (x: number, y: number) => { x: number; y: number };
  toFont: (x: number, y: number) => { x: number; y: number };
  scale: number;
  originX: number;
  originY: number;
}

/** Fit-the-em scale; an optional focus box controls the translation centre. */
export function viewMapper({ width, height, zoom, pan, upm, padding, focus }: StageViewport): Mapper {
  const usableWidth = Math.max(80, width - padding * 2);
  const usableHeight = Math.max(80, height - padding * 2);
  const base = Math.min(usableWidth / upm, usableHeight / upm);
  const scale = base * zoom;
  const hasFocus = Boolean(
    focus &&
      [focus.x1, focus.y1, focus.x2, focus.y2].every(Number.isFinite) &&
      (focus.x2 !== focus.x1 || focus.y2 !== focus.y1),
  );
  const centerX = hasFocus && focus ? (focus.x1 + focus.x2) / 2 : upm / 2;
  const centerY = hasFocus && focus ? (focus.y1 + focus.y2) / 2 : upm / 2;
  const originX = width / 2 + pan.x - centerX * scale;
  const originY = height / 2 + pan.y + centerY * scale;
  return {
    scale,
    originX,
    originY,
    toScreen: (x, y) => ({ x: originX + x * scale, y: originY - y * scale }),
    toFont: (x, y) => ({ x: (x - originX) / scale, y: (originY - y) / scale }),
  };
}

export function useStageMapper(viewport: StageViewport) {
  const focus = viewport.focus;
  return useMemo(() => viewMapper(viewport), [
    viewport.width,
    viewport.height,
    viewport.zoom,
    viewport.pan.x,
    viewport.pan.y,
    viewport.upm,
    viewport.padding,
    focus?.x1,
    focus?.y1,
    focus?.x2,
    focus?.y2,
  ]);
}

/** Wheel zoom that keeps the point under the cursor fixed. */
export function zoomAround(
  viewport: StageViewport,
  nextZoom: number,
  pointer: { x: number; y: number },
) {
  const before = viewMapper(viewport);
  const fontPoint = before.toFont(pointer.x, pointer.y);
  const after = viewMapper({ ...viewport, zoom: nextZoom });
  const target = after.toScreen(fontPoint.x, fontPoint.y);
  return {
    zoom: nextZoom,
    pan: {
      x: viewport.pan.x + (pointer.x - target.x),
      y: viewport.pan.y + (pointer.y - target.y),
    },
  };
}

export function useScreenToFont(viewport: StageViewport) {
  const mapper = useStageMapper(viewport);
  return useCallback((x: number, y: number) => mapper.toFont(x, y), [mapper]);
}
