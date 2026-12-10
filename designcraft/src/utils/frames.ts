import type { CanvasPage, ProjectItem } from '../types';
import type { DesignTemplate, TemplateObjectDef } from '../data/templates/types';
import { fitTextBoxWidthToContent } from './textBoxBounds';

export const FRAME_DEFAULT_GAP = 140;
export const MAX_PROJECT_FRAMES = 50;

export interface BoardBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface FramePresetQuick {
  id: string;
  titleAr: string;
  titleEn: string;
  width: number;
  height: number;
}

export const QUICK_FRAME_PRESETS: FramePresetQuick[] = [
  { id: 'ig-post', titleAr: 'بوست إنستغرام', titleEn: 'Instagram Post', width: 1080, height: 1080 },
  { id: 'ig-story', titleAr: 'ستوري / ريلز', titleEn: 'Story / Reels', width: 1080, height: 1920 },
  { id: 'fb-post', titleAr: 'بوست فيسبوك', titleEn: 'Facebook Post', width: 1200, height: 630 },
  { id: 'yt-thumb', titleAr: 'غلاف يوتيوب', titleEn: 'YouTube Thumbnail', width: 1280, height: 720 },
  { id: 'slide-hd', titleAr: 'عرض شرائح HD', titleEn: 'Presentation 16:9', width: 1920, height: 1080 },
  { id: 'a4-print', titleAr: 'صفحة A4', titleEn: 'A4 Portrait', width: 1240, height: 1754 },
  { id: 'biz-card', titleAr: 'كارت شخصي', titleEn: 'Business Card', width: 1063, height: 591 },
];

export function nextFrameId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `frame-${crypto.randomUUID()}`;
    }
  } catch { /* fallback */ }
  return `frame-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function nextFrameTitle(frames: CanvasPage[], isAr: boolean, base?: string): string {
  if (base && base.trim()) {
    const clean = base.trim().slice(0, 100);
    if (!frames.some((f) => f.title === clean)) return clean;
  }
  const prefix = isAr ? 'تصميم' : 'Frame';
  let idx = frames.length + 1;
  while (frames.some((f) => f.title === `${prefix} ${idx}`)) idx += 1;
  return `${prefix} ${idx}`;
}

export function createInitialFrames(project: ProjectItem): CanvasPage[] {
  if (!project.packaging && Array.isArray(project.pages) && project.pages.length > 0) {
    let cursorX = 0;
    return project.pages.slice(0, MAX_PROJECT_FRAMES).map((page, index) => {
      const width = Number.isFinite(page.width) && page.width > 0 ? page.width : project.width;
      const height = Number.isFinite(page.height) && page.height > 0 ? page.height : project.height;
      const x = Number.isFinite(page.x) ? page.x : cursorX;
      const y = Number.isFinite(page.y) ? page.y : 0;
      cursorX = Math.max(cursorX, x + width + FRAME_DEFAULT_GAP);
      const fallbackData = index === 0 ? project.canvasData : { background: '#FFFFFF', objects: [] };
      return {
        id: typeof page.id === 'string' && page.id ? page.id : `frame-${index + 1}`,
        title: typeof page.title === 'string' && page.title.trim() ? page.title : `${project.title || 'Frame'} ${index + 1}`,
        width,
        height,
        x,
        y,
        canvasData: page.canvasData && typeof page.canvasData === 'object'
          ? page.canvasData
          : fallbackData,
        thumbnail: page.thumbnail,
        googlePlayAssetType: page.googlePlayAssetType,
      };
    });
  }

  return [
    {
      id: 'frame-1',
      title: project.title || 'Frame 1',
      width: project.width,
      height: project.height,
      x: 0,
      y: 0,
      canvasData: project.canvasData && typeof project.canvasData === 'object'
        ? project.canvasData
        : { background: '#FFFFFF', objects: [] },
      thumbnail: project.thumbnail,
    },
  ];
}

function overlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  pad = 16
): boolean {
  return !(
    ax + aw + pad <= bx ||
    bx + bw + pad <= ax ||
    ay + ah + pad <= by ||
    by + bh + pad <= ay
  );
}

export function suggestNextFramePosition(
  frames: CanvasPage[],
  width: number,
  height: number,
  afterFrameId?: string | null,
  gap = FRAME_DEFAULT_GAP
): { x: number; y: number } {
  if (frames.length === 0) return { x: 0, y: 0 };

  const anchor = (afterFrameId && frames.find((f) => f.id === afterFrameId)) || frames[frames.length - 1];
  const minX = Math.min(...frames.map((f) => f.x));
  const rowWrapLimit = Math.max(4600, anchor.width * 3 + gap * 4);

  // Try to place immediately to the right of the anchor (or the rightmost frame in that row)
  const sameRow = frames.filter((f) => Math.abs(f.y - anchor.y) < Math.max(f.height, anchor.height) * 0.65);
  const rightmostInRow = sameRow.reduce(
    (best, cur) => (cur.x + cur.width > best.x + best.width ? cur : best),
    anchor
  );
  const candidateX = Math.round(rightmostInRow.x + rightmostInRow.width + gap);
  const candidateY = Math.round(anchor.y);

  const hitsAny = (x: number, y: number) =>
    frames.some((f) => overlaps(x, y, width, height, f.x, f.y, f.width, f.height));

  if (candidateX + width - minX <= rowWrapLimit && !hitsAny(candidateX, candidateY)) {
    return { x: candidateX, y: candidateY };
  }

  // Otherwise start a clean row below everything currently on the board
  const maxBottom = Math.max(...frames.map((f) => f.y + f.height));
  let rowY = Math.round(maxBottom + gap);
  let rowX = Math.round(minX);
  let safety = 0;
  while (hitsAny(rowX, rowY) && safety < 100) {
    rowX += Math.round(width + gap);
    safety += 1;
  }
  return { x: rowX, y: rowY };
}

export function tidyFramesLayout(frames: CanvasPage[], gap = FRAME_DEFAULT_GAP): CanvasPage[] {
  if (frames.length <= 1) {
    return frames.map((f) => ({ ...f, x: 0, y: 0 }));
  }
  const avgWidth = frames.reduce((sum, f) => sum + f.width, 0) / frames.length;
  const maxRowWidth = Math.max(3600, Math.round(avgWidth * 3.5 + gap * 3));
  let x = 0;
  let y = 0;
  let rowMaxH = 0;

  return frames.map((frame, index) => {
    if (index > 0 && x + frame.width > maxRowWidth) {
      x = 0;
      y += Math.round(rowMaxH + gap);
      rowMaxH = 0;
    }
    const next: CanvasPage = { ...frame, x: Math.round(x), y: Math.round(y) };
    x += frame.width + gap;
    rowMaxH = Math.max(rowMaxH, frame.height);
    return next;
  });
}

export function computeBoardBounds(frames: CanvasPage[]): BoardBounds {
  if (frames.length === 0) {
    return { minX: 0, minY: 0, maxX: 1080, maxY: 1080, width: 1080, height: 1080 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const f of frames) {
    if (f.x < minX) minX = f.x;
    if (f.y < minY) minY = f.y;
    if (f.x + f.width > maxX) maxX = f.x + f.width;
    if (f.y + f.height > maxY) maxY = f.y + f.height;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

export function snapFramePosition(
  movingId: string,
  candidateX: number,
  candidateY: number,
  width: number,
  height: number,
  frames: CanvasPage[],
  tolerance: number
): { x: number; y: number; guideX: number | null; guideY: number | null } {
  let bestDx = tolerance;
  let bestDy = tolerance;
  let snapDx = 0;
  let snapDy = 0;
  let guideX: number | null = null;
  let guideY: number | null = null;

  const targetXs = [candidateX, candidateX + width / 2, candidateX + width];
  const targetYs = [candidateY, candidateY + height / 2, candidateY + height];

  for (const other of frames) {
    if (other.id === movingId) continue;
    const otherXs = [other.x, other.x + other.width / 2, other.x + other.width];
    const otherYs = [other.y, other.y + other.height / 2, other.y + other.height];

    for (const ox of otherXs) {
      for (const tx of targetXs) {
        const diff = ox - tx;
        if (Math.abs(diff) <= bestDx) {
          bestDx = Math.abs(diff);
          snapDx = diff;
          guideX = ox;
        }
      }
    }
    for (const oy of otherYs) {
      for (const ty of targetYs) {
        const diff = oy - ty;
        if (Math.abs(diff) <= bestDy) {
          bestDy = Math.abs(diff);
          snapDy = diff;
          guideY = oy;
        }
      }
    }
  }

  return {
    x: Math.round(candidateX + snapDx),
    y: Math.round(candidateY + snapDy),
    guideX,
    guideY,
  };
}

export function findDropTargetFrame(
  frames: CanvasPage[],
  sourceFrameId: string,
  worldX: number,
  worldY: number
): CanvasPage | null {
  for (let i = frames.length - 1; i >= 0; i--) {
    const f = frames[i];
    if (f.id === sourceFrameId) continue;
    if (worldX >= f.x && worldX <= f.x + f.width && worldY >= f.y && worldY <= f.y + f.height) {
      return f;
    }
  }
  return null;
}

export function buildTemplateCanvasData(
  tpl: DesignTemplate,
  targetWidth?: number,
  targetHeight?: number
): { width: number; height: number; canvasData: any } {
  const cW = targetWidth && targetWidth > 0 ? targetWidth : tpl.baseW;
  const cH = targetHeight && targetHeight > 0 ? targetHeight : tpl.baseH;
  const scale = Math.min(cW / tpl.baseW, cH / tpl.baseH);

  const makeFill = (o: TemplateObjectDef, w: number, h: number) => {
    if (!o.fill2) return o.fill || '#24795E';
    return {
      type: 'linear',
      gradientUnits: 'pixels',
      coords: { x1: 0, y1: 0, x2: w, y2: h },
      colorStops: [
        { offset: 0, color: o.fill || '#24795E' },
        { offset: 1, color: o.fill2 },
      ],
    };
  };

  const makeShadow = (o: TemplateObjectDef) => {
    if (!o.shadow) return undefined;
    return {
      color: o.shadow.color,
      blur: (o.shadow.blur ?? 0.02) * tpl.baseW * scale,
      offsetX: (o.shadow.offsetX ?? 0) * tpl.baseW * scale,
      offsetY: (o.shadow.offsetY ?? 0) * tpl.baseW * scale,
    };
  };

  const objects = tpl.objects.map((o, idx) => {
    const left = o.x * cW;
    const top = o.y * cH;
    const id = `layer-tpl-${idx}-${Math.random().toString(36).slice(2, 7)}`;

    if (o.type === 'circle') {
      const radius = Math.max(4, ((o.size ?? 0.1) * tpl.baseW * scale) / 2);
      return {
        type: 'circle',
        id,
        left,
        top,
        originX: 'center',
        originY: 'center',
        radius,
        fill: makeFill(o, radius * 2, radius * 2),
        opacity: o.opacity ?? 1,
        shadow: makeShadow(o),
        strokeWidth: 0,
      };
    }

    if (o.type === 'rect') {
      const rectW = Math.max(4, (o.w ?? 0.3) * cW);
      const rectH = Math.max(3, (o.h ?? 0.05) * cH);
      return {
        type: 'rect',
        id,
        left,
        top,
        originX: 'center',
        originY: 'center',
        width: rectW,
        height: rectH,
        fill: makeFill(o, rectW, rectH),
        rx: (o.rx ?? 0) * cW,
        ry: (o.rx ?? 0) * cW,
        opacity: o.opacity ?? 1,
        angle: o.rotation ?? 0,
        shadow: makeShadow(o),
        strokeWidth: 0,
      };
    }

    const fontSize = Math.max(10, (o.size ?? 0.06) * tpl.baseW * scale);
    const textWidth = Math.min(cW * 0.92, fontSize * 14);
    const maxTextWidth = o.w ? Math.min(cW * 0.96, o.w * cW) : textWidth;
    const text = o.text || ' ';
    const fontFamily = o.fontFamily || 'Cairo';
    const fontWeight = o.fontWeight ?? 700;
    const boxWidth = fitTextBoxWidthToContent({
      text,
      fontFamily,
      fontWeight,
      fontSize,
      maxWidth: maxTextWidth,
    });
    return {
      type: 'textbox',
      id,
      text,
      left,
      top,
      originX: 'center',
      originY: 'center',
      fontFamily,
      fontSize,
      fontWeight,
      fill: makeFill(o, boxWidth, fontSize * 1.35),
      textAlign: 'center',
      lineHeight: 1.3,
      width: boxWidth,
      styles: {},
      angle: o.rotation ?? 0,
      splitByGrapheme: false,
      shadow: makeShadow(o),
      strokeWidth: 0,
    };
  });

  const background = tpl.bg2
    ? {
        type: 'linear',
        gradientUnits: 'pixels',
        coords: { x1: 0, y1: 0, x2: cW, y2: cH },
        colorStops: [
          { offset: 0, color: tpl.bg },
          { offset: 1, color: tpl.bg2 },
        ],
      }
    : tpl.bg;

  return {
    width: cW,
    height: cH,
    canvasData: {
      background,
      objects,
    },
  };
}

export function syncFramesToProject(
  project: ProjectItem,
  frames: CanvasPage[],
  activeFrameId: string
): ProjectItem {
  if (project.packaging || frames.length === 0) return project;
  const active = frames.find((f) => f.id === activeFrameId) || frames[0];
  const singleDefault =
    frames.length === 1 &&
    !project.pages?.length &&
    frames[0].x === 0 &&
    frames[0].y === 0 &&
    frames[0].title === project.title &&
    !frames[0].googlePlayAssetType;

  return {
    ...project,
    width: active.width,
    height: active.height,
    canvasData: active.canvasData,
    thumbnail: active.thumbnail ?? project.thumbnail,
    pages: singleDefault ? undefined : frames,
  };
}
