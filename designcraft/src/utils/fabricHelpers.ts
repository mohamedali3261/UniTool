import { normalizeCrop } from './imageCrop';
import { downloadFile } from './download';
import { deviceRasterBudget, rasterWithinBudget } from './rasterBudget';
import { fabric } from 'fabric';
import { SVG_ICON_STRINGS, getFallbackSvgForIcon } from './svgIcons';
import { ProjectItem } from '../types';
import { fitTextBoxWidthToContent } from './textBoxBounds';

let styleHandlersInstalled = false;
let clearContextGuardInstalled = false;

/** Fabric 5 async object-enliven/font callbacks can render a canvas after dispose. */
function installClearContextGuard() {
  if (clearContextGuardInstalled) return;
  clearContextGuardInstalled = true;
  const proto = fabric.StaticCanvas.prototype as any;
  const originalClear = proto.clearContext;
  proto.clearContext = function (ctx: CanvasRenderingContext2D | null) {
    if (!ctx) return this;
    return originalClear.call(this, ctx);
  };
  const originalRender = proto.renderAll;
  proto.renderAll = function () {
    if (!this.contextContainer) return this;
    return originalRender.call(this);
  };
  const originalRenderCanvas = proto.renderCanvas;
  proto.renderCanvas = function (ctx: CanvasRenderingContext2D | null, objects: any[]) {
    if (!ctx) return this;
    return originalRenderCanvas.call(this, ctx, objects);
  };
}


export const BASE_SELECTION_CORNER_SIZE = 11;
export const BASE_SELECTION_TOUCH_CORNER_SIZE = 24;
export const BASE_SELECTION_BORDER_SCALE = 1.75;
export const BASE_SELECTION_MTR_OFFSET_Y = -28;
export const SELECTION_ACCENT_COLOR = '#24795E';
export const SELECTION_BORDER_COLOR = '#2D8A6B';

/**
 * Keep Fabric selection outlines, corner handles, touch hitboxes, and rotation
 * stem visually constant in CSS pixels even when the canvas backstore is scaled
 * above CSS dimensions (enableRetinaScaling = false with high-res renderZoom).
 */
export function applyObjectSelectionMetrics(obj: fabric.Object | null | undefined, uiScale: number) {
  if (!obj) return;
  const s = Math.max(1, Number.isFinite(uiScale) ? uiScale : 1);
  obj.cornerColor = SELECTION_ACCENT_COLOR;
  obj.cornerStrokeColor = '#FFFFFF';
  obj.borderColor = SELECTION_BORDER_COLOR;
  obj.cornerStyle = 'circle';
  obj.transparentCorners = false;
  obj.padding = 0;
  obj.cornerSize = Math.round(BASE_SELECTION_CORNER_SIZE * s);
  obj.touchCornerSize = Math.round(BASE_SELECTION_TOUCH_CORNER_SIZE * s);
  obj.borderScaleFactor = +(BASE_SELECTION_BORDER_SCALE * s).toFixed(2);
  obj.borderDashArray = [+(4.5 * s).toFixed(1), +(3.5 * s).toFixed(1)];
  if ((obj as any).controls?.mtr) {
    (obj as any).controls.mtr.offsetY = -Math.round(Math.abs(BASE_SELECTION_MTR_OFFSET_Y) * s);
  }
  if (typeof obj.setCoords === 'function') {
    obj.setCoords();
  }
}

export function applySelectionControlMetrics(canvas: fabric.Canvas | null | undefined, uiScale: number) {
  const s = Math.max(1, Number.isFinite(uiScale) ? uiScale : 1);
  fabric.Object.prototype.transparentCorners = false;
  fabric.Object.prototype.cornerColor = SELECTION_ACCENT_COLOR;
  fabric.Object.prototype.cornerStrokeColor = '#FFFFFF';
  fabric.Object.prototype.borderColor = SELECTION_BORDER_COLOR;
  fabric.Object.prototype.cornerStyle = 'circle';
  fabric.Object.prototype.padding = 0;
  fabric.Object.prototype.cornerSize = Math.round(BASE_SELECTION_CORNER_SIZE * s);
  fabric.Object.prototype.touchCornerSize = Math.round(BASE_SELECTION_TOUCH_CORNER_SIZE * s);
  fabric.Object.prototype.borderScaleFactor = +(BASE_SELECTION_BORDER_SCALE * s).toFixed(2);
  fabric.Object.prototype.borderDashArray = [+(4.5 * s).toFixed(1), +(3.5 * s).toFixed(1)];
  if ((fabric.Object.prototype as any).controls?.mtr) {
    (fabric.Object.prototype as any).controls.mtr.offsetY = -Math.round(Math.abs(BASE_SELECTION_MTR_OFFSET_Y) * s);
  }
  if (!canvas) return;
  (canvas as any).__selectionUiScale = s;
  canvas.selectionColor = 'rgba(36, 121, 94, 0.14)';
  canvas.selectionBorderColor = SELECTION_ACCENT_COLOR;
  canvas.selectionLineWidth = +(1.5 * s).toFixed(2);
  canvas.targetFindTolerance = Math.round(4 * s);
  const objects = typeof canvas.getObjects === 'function' ? canvas.getObjects() : [];
  for (const obj of objects) {
    applyObjectSelectionMetrics(obj, s);
  }
  const active = typeof canvas.getActiveObject === 'function' ? canvas.getActiveObject() : null;
  if (active) {
    applyObjectSelectionMetrics(active, s);
  }
}

// Configure Fabric default control styling and safe text style handlers
export const initFabricDefaults = () => {
  installClearContextGuard();
  const isNarrow = typeof window !== 'undefined' && window.innerWidth < 768;
  (fabric as any).perfLimitSizeTotal = isNarrow ? 4194304 : 16777216;
  (fabric as any).maxCacheSideLimit = 4096;
  fabric.Object.prototype.hasBorders = true;
  fabric.Object.prototype.hasControls = true;
  applySelectionControlMetrics(null, 1);

  // Safe prototype default for styles
  if (fabric.Text) {
    (fabric.Text.prototype as any).styles = {};
  }
  if (fabric.IText) {
    (fabric.IText.prototype as any).styles = {};
  }
  if (fabric.Textbox) {
    (fabric.Textbox.prototype as any).styles = {};
  }

  // Canvas mounts call this too; never build a growing chain of wrappers.
  if (styleHandlersInstalled) return;
  styleHandlersInstalled = true;

  // Patch fabric.util.stylesToArray to prevent TypeError: undefined is not an object (evaluating 'styles[i]')
  if (fabric.util && typeof (fabric.util as any).stylesToArray === 'function') {
    const originalStylesToArray = (fabric.util as any).stylesToArray;
    (fabric.util as any).stylesToArray = function(styles: any, text: any) {
      if (!styles || typeof styles !== 'object') {
        return [];
      }
      if (!text || typeof text !== 'string') {
        return [];
      }
      try {
        return originalStylesToArray.call(this, styles, text);
      } catch (err) {
        return [];
      }
    };
  }

  // Patch fabric.util.stylesFromArray
  if (fabric.util && typeof (fabric.util as any).stylesFromArray === 'function') {
    const originalStylesFromArray = (fabric.util as any).stylesFromArray;
    (fabric.util as any).stylesFromArray = function(styles: any, text: any) {
      if (!styles) {
        return {};
      }
      if (!Array.isArray(styles)) {
        return typeof styles === 'object' ? styles : {};
      }
      if (!text || typeof text !== 'string') {
        return {};
      }
      try {
        return originalStylesFromArray.call(this, styles, text);
      } catch (err) {
        return {};
      }
    };
  }
};

// Initialize immediately on module load
initFabricDefaults();

// Helper to determine good contrast color based on canvas background
const getDefaultContrastingColor = (_canvas: fabric.Canvas) => '#000000';

// The canvas is sized to designSize × zoom, so canvas.getWidth()/getCenter()
// return VIEWPORT units. Fabric object coordinates live in DESIGN space, so
// creators, insertion and alignment must convert through the zoom first.
export const getDesignMetrics = (canvas: fabric.Canvas) => {
  const zoom = canvas.getZoom() || 1;
  const width = canvas.getWidth() / zoom;
  const height = canvas.getHeight() / zoom;
  return { zoom, width, height, centerLeft: width / 2, centerTop: height / 2 };
};

// Shape Creators
export const addRectangleToCanvas = (
  canvas: fabric.Canvas,
  options: { rounded?: boolean; fill?: string; stroke?: string; strokeWidth?: number; rx?: number; width?: number; height?: number } | string = {}
) => {
  const { width: cWidth, height: cHeight, centerLeft, centerTop } = getDesignMetrics(canvas);

  const fill = typeof options === 'string' ? options : options.fill || '#24795E';
  const rx =
    typeof options === 'object' && options.rx !== undefined
      ? options.rx
      : typeof options === 'object' && options.rounded
      ? 24
      : 0;
  const stroke = typeof options === 'object' && options.stroke !== undefined ? options.stroke : '#438C6F';
  const strokeWidth = typeof options === 'object' && options.strokeWidth !== undefined ? options.strokeWidth : 2;

  const defaultWidth = Math.min(Math.round(cWidth * 0.4), 320);
  const defaultHeight = Math.min(Math.round(cHeight * 0.3), 220);
  const requestedWidth = typeof options === 'object' && Number.isFinite(options.width) && (options.width || 0) > 0 ? options.width! : defaultWidth;
  const requestedHeight = typeof options === 'object' && Number.isFinite(options.height) && (options.height || 0) > 0 ? options.height! : defaultHeight;
  const w = Math.max(1, Math.min(Math.round(requestedWidth), 320, Math.round(cWidth * 0.9)));
  const h = Math.max(1, Math.min(Math.round(requestedHeight), 220, Math.round(cHeight * 0.9)));

  const rect = new fabric.Rect({
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    width: w,
    height: h,
    fill,
    stroke,
    strokeWidth,
    rx,
    ry: rx,
    shadow: new fabric.Shadow({
      color: 'rgba(0, 0, 0, 0.15)',
      blur: 12,
      offsetX: 0,
      offsetY: 4
    })
  });

  canvas.add(rect);
  canvas.setActiveObject(rect);
  canvas.requestRenderAll();
  return rect;
};

export const addCircleToCanvas = (canvas: fabric.Canvas, options: { fill?: string; stroke?: string; strokeWidth?: number; radius?: number } | string = {}) => {
  const { width: cWidth, centerLeft, centerTop } = getDesignMetrics(canvas);
  const fill = typeof options === 'string' ? options : options.fill || '#24795E';
  const stroke = typeof options === 'object' && options.stroke !== undefined ? options.stroke : '#438C6F';
  const strokeWidth = typeof options === 'object' && options.strokeWidth !== undefined ? options.strokeWidth : 2;
  const defaultRadius = Math.min(Math.round(cWidth * 0.18), 120);
  const radius = typeof options === 'object' && Number.isFinite(options.radius) && (options.radius || 0) > 0
    ? Math.min(options.radius!, Math.round(cWidth * 0.45))
    : defaultRadius;

  const circle = new fabric.Circle({
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    radius,
    fill,
    stroke,
    strokeWidth,
    shadow: new fabric.Shadow({
      color: 'rgba(0, 0, 0, 0.15)',
      blur: 10,
      offsetX: 0,
      offsetY: 4
    })
  });

  canvas.add(circle);
  canvas.setActiveObject(circle);
  canvas.requestRenderAll();
  return circle;
};

export const addTriangleToCanvas = (canvas: fabric.Canvas, options: { fill?: string; stroke?: string; strokeWidth?: number; width?: number; height?: number } | string = {}) => {
  const { width: cWidth, centerLeft, centerTop } = getDesignMetrics(canvas);
  const fill = typeof options === 'string' ? options : options.fill || '#24795E';
  const stroke = typeof options === 'object' && options.stroke !== undefined ? options.stroke : '#85CCAC';
  const strokeWidth = typeof options === 'object' && options.strokeWidth !== undefined ? options.strokeWidth : 2;
  const defaultWidth = Math.min(Math.round(cWidth * 0.3), 200);
  const w = typeof options === 'object' && Number.isFinite(options.width) && (options.width || 0) > 0
    ? Math.min(Math.round(options.width!), 320, Math.round(cWidth * 0.9))
    : defaultWidth;
  const h = typeof options === 'object' && Number.isFinite(options.height) && (options.height || 0) > 0
    ? Math.min(Math.round(options.height!), 320)
    : Math.round(w * 0.9);

  const triangle = new fabric.Triangle({
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    width: w,
    height: h,
    fill,
    stroke,
    strokeWidth
  });

  canvas.add(triangle);
  canvas.setActiveObject(triangle);
  canvas.requestRenderAll();
  return triangle;
};

export const addStarToCanvas = (canvas: fabric.Canvas, options: { fill?: string; stroke?: string; strokeWidth?: number; width?: number; height?: number } | string = {}) => {
  const { centerLeft, centerTop } = getDesignMetrics(canvas);
  const fill = typeof options === 'string' ? options : options.fill || '#F59E0B';
  const stroke = typeof options === 'object' && options.stroke !== undefined ? options.stroke : '#FCD34D';
  const strokeWidth = typeof options === 'object' && options.strokeWidth !== undefined ? options.strokeWidth : 2;
  const width = typeof options === 'object' && Number.isFinite(options.width) && (options.width || 0) > 0 ? options.width! : 200;
  const height = typeof options === 'object' && Number.isFinite(options.height) && (options.height || 0) > 0 ? options.height! : 200;
  const points = [
    { x: 100, y: 10 },
    { x: 125, y: 70 },
    { x: 190, y: 75 },
    { x: 140, y: 120 },
    { x: 155, y: 185 },
    { x: 100, y: 150 },
    { x: 45, y: 185 },
    { x: 60, y: 120 },
    { x: 10, y: 75 },
    { x: 75, y: 70 }
  ];

  const star = new fabric.Polygon(points, {
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    fill,
    stroke,
    strokeWidth,
    scaleX: width / 200,
    scaleY: height / 200
  });

  canvas.add(star);
  canvas.setActiveObject(star);
  canvas.requestRenderAll();
  return star;
};

export const addLineToCanvas = (canvas: fabric.Canvas, stroke: string = '#24795E') => {
  const { width: cWidth, centerLeft, centerTop } = getDesignMetrics(canvas);
  const lineLen = Math.min(Math.round(cWidth * 0.4), 260);

  const line = new fabric.Line([centerLeft - lineLen / 2, centerTop, centerLeft + lineLen / 2, centerTop], {
    stroke: typeof stroke === 'string' ? stroke : '#24795E',
    strokeWidth: 4,
    strokeLineCap: 'round',
    originX: 'center',
    originY: 'center'
  });

  canvas.add(line);
  canvas.setActiveObject(line);
  canvas.requestRenderAll();
  return line;
};

export const addArrowToCanvas = (canvas: fabric.Canvas, stroke: string = '#24795E') => {
  const { centerLeft, centerTop } = getDesignMetrics(canvas);
  const path = new fabric.Path('M 0 10 L 140 10 M 120 0 L 140 10 L 120 20', {
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    stroke: typeof stroke === 'string' ? stroke : '#24795E',
    strokeWidth: 5,
    fill: '',
    strokeLineCap: 'round',
    strokeLineJoin: 'round',
    scaleX: 1.5,
    scaleY: 1.5
  });

  canvas.add(path);
  canvas.setActiveObject(path);
  canvas.requestRenderAll();
  return path;
};

export const addBadgeToCanvas = (canvas: fabric.Canvas, options: { fill?: string; stroke?: string; strokeWidth?: number } | string = {}) => {
  const { centerLeft, centerTop } = getDesignMetrics(canvas);
  const fill = typeof options === 'string' ? options : options.fill || '#E11D48';
  const stroke = typeof options === 'object' && options.stroke !== undefined ? options.stroke : '#FDA4AF';
  const strokeWidth = typeof options === 'object' && options.strokeWidth !== undefined ? options.strokeWidth : 2;
  // 12-point badge / starburst
  const points = [];
  const spikes = 12;
  const outerRadius = 80;
  const innerRadius = 65;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / spikes;
    points.push({
      x: Math.cos(angle) * r + 100,
      y: Math.sin(angle) * r + 100
    });
  }

  const badge = new fabric.Polygon(points, {
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    fill,
    stroke,
    strokeWidth
  });

  canvas.add(badge);
  canvas.setActiveObject(badge);
  canvas.requestRenderAll();
  return badge;
};

export const addHeartToCanvas = (canvas: fabric.Canvas, options: { fill?: string } | string = {}) => {
  const { centerLeft, centerTop } = getDesignMetrics(canvas);
  const fill = typeof options === 'string' ? options : options.fill || '#EC4899';
  const heart = new fabric.Path(
    'M 272 400 C 272 400 136 260 136 170 C 136 110 180 64 240 64 C 272 64 300 80 320 104 C 340 80 368 64 400 64 C 460 64 504 110 504 170 C 504 260 368 400 368 400 Z',
    {
      left: centerLeft,
      top: centerTop,
      originX: 'center',
      originY: 'center',
      fill,
      stroke: '#F472B6',
      strokeWidth: 2,
      scaleX: 0.45,
      scaleY: 0.45
    }
  );

  canvas.add(heart);
  canvas.setActiveObject(heart);
  canvas.requestRenderAll();
  return heart;
};

// Text Creator - Supports both (canvas, text, options) AND (canvas, options)
export const addTextToCanvas = (
  canvas: fabric.Canvas,
  textOrOptions:
    | string
    | {
        text?: string;
        fontFamily?: string;
        fontSize?: number;
        fontWeight?: string | number;
        fill?: string;
        fontStyle?: '' | 'normal' | 'italic' | 'oblique';
        backgroundColor?: string;
        shadow?: string;
      } = 'اكتب نصك هنا',
  secondaryOptions: {
    fontFamily?: string;
    fontSize?: number;
    fontWeight?: string | number;
    fill?: string;
    fontStyle?: '' | 'normal' | 'italic' | 'oblique';
    backgroundColor?: string;
    shadow?: string;
  } = {}
) => {
  const { width: cWidth, centerLeft, centerTop } = getDesignMetrics(canvas);

  let textString = 'اكتب نصك هنا';
  let opts: any = {};

  if (typeof textOrOptions === 'string') {
    textString = textOrOptions;
    opts = secondaryOptions || {};
  } else if (typeof textOrOptions === 'object' && textOrOptions !== null) {
    textString = textOrOptions.text ?? 'اكتب نصك هنا';
    opts = textOrOptions;
  }

  // Automatic contrast fallback if fill not explicitly provided or white text on white canvas
  let textColor = opts.fill;
  if (!textColor) {
    textColor = getDefaultContrastingColor(canvas);
  } else if (
    textColor.toLowerCase() === '#ffffff' &&
    (canvas.backgroundColor === '#FFFFFF' || canvas.backgroundColor === 'white' || !canvas.backgroundColor)
  ) {
    textColor = '#000000';
  }

  const fontSize = opts.fontSize || Math.min(Math.round(cWidth * 0.05), 48);
  const fontFamily = opts.fontFamily || 'Cairo';
  const fontWeight = opts.fontWeight ?? 400;
  const fontStyle = opts.fontStyle || 'normal';
  const maxTextWidth = Math.min(cWidth * 0.8, 600);
  const textboxWidth = fitTextBoxWidthToContent({
    text: textString,
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    maxWidth: maxTextWidth,
  });

  const textbox = new fabric.Textbox(textString, {
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    fontFamily,
    fontSize,
    fontWeight,
    fill: textColor,
    textAlign: 'center',
    lineHeight: 1.2,
    styles: {},
    fontStyle,
    underline: false, overline: false, linethrough: false, stroke: null, strokeWidth: 0, shadow: null, charSpacing: 0,
    textBackgroundColor: opts.backgroundColor || '',
    splitByGrapheme: false,
    width: textboxWidth
  });

  if (opts.shadow) {
    const shadow = parseCssShadow(opts.shadow);
    if (shadow) textbox.set('shadow', shadow);
  }

  canvas.add(textbox);
  canvas.setActiveObject(textbox);
  canvas.requestRenderAll();
  return textbox;
};

// Parse preset shadows written as "rgba(...) Xpx Ypx blurpx" into a Fabric shadow.
// Fabric's .set('shadow', string) is not supported, so presets used to fall back
// to a fixed blue glow — this keeps each preset's real shadow color/offset.
const parseCssShadow = (css: string): fabric.Shadow | null => {
  const color = css.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/)?.[0];
  const lengths = css.match(/-?\d+(?:\.\d+)?px/g);
  if (!lengths || lengths.length < 3) return null;

  const [offsetX, offsetY, blur] = lengths.map((n) => parseFloat(n));
  return new fabric.Shadow({
    color: color || 'rgba(0, 0, 0, 0.4)',
    offsetX,
    offsetY,
    blur
  });
};

// Icon Creator
export const addIconToCanvas = (
  canvas: fabric.Canvas,
  iconName: string,
  color: string = '#24795E'
) => {
  if (!canvas || !iconName) return;
  const svgStr = SVG_ICON_STRINGS[iconName] || getFallbackSvgForIcon(iconName, color);
  if (!svgStr) return;

  const { width: cWidth, centerLeft, centerTop } = getDesignMetrics(canvas);
  const targetScale = Math.max(0.5, Math.min(cWidth / 500, 2.5));

  try {
    fabric.loadSVGFromString(svgStr, (objects, options) => {
      if (!objects || !Array.isArray(objects) || objects.length === 0) return;

      try {
        const loadedObject = (fabric.util as any).groupSVGElements(objects, options);
        if (!loadedObject) return;

        (loadedObject as any).set({
          left: centerLeft,
          top: centerTop,
          originX: 'center',
          originY: 'center',
          scaleX: targetScale,
          scaleY: targetScale
        });

        // Update color for paths inside group safely
        if ('getObjects' in loadedObject && typeof (loadedObject as any).getObjects === 'function') {
          const children = (loadedObject as any).getObjects();
          if (Array.isArray(children)) {
            children.forEach((child: any) => {
              if (child && child.set) {
                if (child.stroke && child.stroke !== 'none') {
                  child.set('stroke', color);
                }
                if (child.fill && child.fill !== 'none' && child.fill !== '') {
                  child.set('fill', color);
                }
              }
            });
          }
        } else if ((loadedObject as any).set) {
          if ((loadedObject as any).stroke) (loadedObject as any).set({ stroke: color });
        }

        canvas.add(loadedObject);
        canvas.setActiveObject(loadedObject);
        canvas.requestRenderAll();
      } catch (err) {
        console.error('Error grouping SVG icon elements:', err);
      }
    });
  } catch (err) {
    console.error('Error loading SVG icon string:', err);
  }
};

// Image Adder with automatic scaling & robust CORS fallback
export const addImageToCanvas = (
  canvas: fabric.Canvas,
  url: string,
  options: { maxWidth?: number; maxHeight?: number } = {}
) => {
  if (!canvas || !url) return;

  const imgElement = new Image();
  // Only set crossOrigin for external http/https URLs to prevent WebKit/Safari SyntaxError/CORS issues on data/blob URLs
  if (url.startsWith('http://') || url.startsWith('https://')) {
    imgElement.crossOrigin = 'anonymous';
  }

  imgElement.onload = () => {
    if (!canvas.contextContainer) return;
    try {
      const {
        width: canvasWidth,
        height: canvasHeight,
        centerLeft,
        centerTop
      } = getDesignMetrics(canvas);

      const maxWidth = options.maxWidth || canvasWidth * 0.7;
      const maxHeight = options.maxHeight || canvasHeight * 0.7;

      let scale = 1;
      const imgWidth = imgElement.naturalWidth || imgElement.width || 400;
      const imgHeight = imgElement.naturalHeight || imgElement.height || 400;

      if (imgWidth > maxWidth || imgHeight > maxHeight) {
        scale = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);
      }
      if (isNaN(scale) || scale <= 0) scale = 1;

      const fabricImage = new fabric.Image(imgElement, {
        left: centerLeft,
        top: centerTop,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
        cornerColor: SELECTION_ACCENT_COLOR,
        borderColor: SELECTION_BORDER_COLOR,
        shadow: new fabric.Shadow({
          color: 'rgba(0,0,0,0.2)',
          blur: 14,
          offsetX: 0,
          offsetY: 4
        })
      });
      (fabricImage as any)._originalSrc = url;

      canvas.add(fabricImage);
      canvas.setActiveObject(fabricImage);
      canvas.requestRenderAll();
    } catch (err) {
      console.error('Error adding image to canvas:', err);
    }
  };

  imgElement.onerror = (err) => {
    console.warn('Image load error, rendering fallback placeholder:', err);
    try {
      const { centerLeft, centerTop } = getDesignMetrics(canvas);
      const rect = new fabric.Rect({
        left: centerLeft,
        top: centerTop,
        originX: 'center',
        originY: 'center',
        width: 260,
        height: 180,
        fill: '#E2E8F0',
        stroke: '#94A3B8',
        strokeWidth: 2,
        rx: 12,
        ry: 12
      });
      const label = new fabric.Text('صورة توضيحية', {
        left: centerLeft,
        top: centerTop,
        originX: 'center',
        originY: 'center',
        fontSize: 18,
        fill: '#475569',
        fontFamily: 'Cairo'
      });
      const group = new fabric.Group([rect, label], {
        left: centerLeft,
        top: centerTop,
        originX: 'center',
        originY: 'center'
      });
      canvas.add(group);
      canvas.setActiveObject(group);
      canvas.requestRenderAll();
    } catch (e) {
      console.error('Error adding image fallback:', e);
    }
  };

  imgElement.src = url;
};

// Layer Ordering
export const bringForward = (canvas: fabric.Canvas) => {
  const active = canvas.getActiveObject();
  if (active) {
    canvas.bringForward(active);
    canvas.requestRenderAll();
  }
};

export const sendBackwards = (canvas: fabric.Canvas) => {
  const active = canvas.getActiveObject();
  if (active) {
    canvas.sendBackwards(active);
    canvas.requestRenderAll();
  }
};

export const bringToFront = (canvas: fabric.Canvas) => {
  const active = canvas.getActiveObject();
  if (active) {
    canvas.bringToFront(active);
    canvas.requestRenderAll();
  }
};

export const sendToBack = (canvas: fabric.Canvas) => {
  const active = canvas.getActiveObject();
  if (active) {
    canvas.sendToBack(active);
    canvas.requestRenderAll();
  }
};

// Alignment Helpers
export const alignObject = (
  canvas: fabric.Canvas,
  alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
) => {
  const active = canvas.getActiveObject();
  if (!active) return;

  const { width: designWidth, height: designHeight } = getDesignMetrics(canvas);
  const bound = active.getBoundingRect(true, true);

  switch (alignment) {
    case 'left':
      active.set('left', (active.left || 0) - bound.left + 20);
      break;
    case 'center':
      active.set('left', (active.left || 0) + designWidth / 2 - (bound.left + bound.width / 2));
      break;
    case 'right':
      active.set('left', (active.left || 0) + designWidth - (bound.left + bound.width) - 20);
      break;
    case 'top':
      active.set('top', (active.top || 0) - bound.top + 20);
      break;
    case 'middle':
      active.set('top', (active.top || 0) + designHeight / 2 - (bound.top + bound.height / 2));
      break;
    case 'bottom':
      active.set('top', (active.top || 0) + designHeight - (bound.top + bound.height) - 20);
      break;
  }
  active.setCoords();
  canvas.requestRenderAll();
};

// Duplicate Active Object
export const duplicateActiveObject = (canvas: fabric.Canvas) => {
  const active = canvas.getActiveObject();
  if (!active) return;

  active.clone((cloned: fabric.Object) => {
    if (!canvas.contextContainer) return;
    canvas.discardActiveObject();
    cloned.set({
      left: (cloned.left || 0) + 30,
      top: (cloned.top || 0) + 30,
      evented: true
    });
    if (cloned.type === 'activeSelection') {
      (cloned as any).canvas = canvas;
      (cloned as any).forEachObject((obj: fabric.Object) => {
        canvas.add(obj);
      });
      cloned.setCoords();
    } else {
      canvas.add(cloned);
    }
    canvas.setActiveObject(cloned);
    canvas.requestRenderAll();
  });
};

// Delete Active Object
export const deleteActiveObject = (canvas: fabric.Canvas) => {
  const active = canvas.getActiveObject();
  if (!active) return;

  const canRemove = (object: any) => !object.locked && !object.lockMovementX && !object.lockMovementY && !String(object.id || '').startsWith('packaging-');
  if (active.type === 'activeSelection') {
    (active as any).forEachObject((obj: fabric.Object) => {
      if (canRemove(obj)) canvas.remove(obj);
    });
    canvas.discardActiveObject();
  } else {
    if (!canRemove(active)) return;
    canvas.remove(active);
  }
  canvas.requestRenderAll();
};

// Apply custom selective corner clipping and edge masking to an Image
export const applyImageClipPathAndEdges = (
  img: fabric.Image | fabric.Object,
  options: {
    clipCornerTL?: number;
    clipCornerTR?: number;
    clipCornerBR?: number;
    clipCornerBL?: number;
    cropTop?: number;
    cropBottom?: number;
    cropLeft?: number;
    cropRight?: number;
  } = {}
) => {
  if (!img) return;
  const origW = img.width || 400;
  const origH = img.height || 400;

  if (!origW || !origH || isNaN(origW) || isNaN(origH) || origW <= 0 || origH <= 0) {
    (img as any).set('clipPath', undefined);
    return;
  }

  const minX = -origW / 2;
  const maxX = origW / 2;
  const minY = -origH / 2;
  const maxY = origH / 2;

  const crop = normalizeCrop(origW, origH, {
    cropTop: options.cropTop ?? (img as any).cropTop,
    cropBottom: options.cropBottom ?? (img as any).cropBottom,
    cropLeft: options.cropLeft ?? (img as any).cropLeft,
    cropRight: options.cropRight ?? (img as any).cropRight,
  });
  const { cropTop: insetTop, cropBottom: insetBottom, cropLeft: insetLeft, cropRight: insetRight } = crop;

  const left = minX + insetLeft;
  const right = maxX - insetRight;
  const top = minY + insetTop;
  const bottom = maxY - insetBottom;
  const boxW = Math.max(2, right - left);
  const boxH = Math.max(2, bottom - top);
  const maxRadius = Math.min(boxW / 2, boxH / 2);

  const rawTL = options.clipCornerTL ?? (img as any).clipCornerTL ?? 0;
  const rawTR = options.clipCornerTR ?? (img as any).clipCornerTR ?? 0;
  const rawBR = options.clipCornerBR ?? (img as any).clipCornerBR ?? 0;
  const rawBL = options.clipCornerBL ?? (img as any).clipCornerBL ?? 0;

  const rTL = Math.max(0, Math.min(maxRadius, rawTL));
  const rTR = Math.max(0, Math.min(maxRadius, rawTR));
  const rBR = Math.max(0, Math.min(maxRadius, rawBR));
  const rBL = Math.max(0, Math.min(maxRadius, rawBL));

  // Store properties on the object for serialization & UI state
  (img as any).clipCornerTL = rTL;
  (img as any).clipCornerTR = rTR;
  (img as any).clipCornerBR = rBR;
  (img as any).clipCornerBL = rBL;
  (img as any).cropTop = insetTop;
  (img as any).cropBottom = insetBottom;
  (img as any).cropLeft = insetLeft;
  (img as any).cropRight = insetRight;

  if (insetTop === 0 && insetBottom === 0 && insetLeft === 0 && insetRight === 0 && rTL === 0 && rTR === 0 && rBR === 0 && rBL === 0) {
    (img as any).set('clipPath', undefined);
    return;
  }

  // Construct smooth SVG path for selective corner rounding and edge trimming
  const pathString = [
    'M', left + rTL, top,
    'L', right - rTR, top,
    'Q', right, top, right, top + rTR,
    'L', right, bottom - rBR,
    'Q', right, bottom, right - rBR, bottom,
    'L', left + rBL, bottom,
    'Q', left, bottom, left, bottom - rBL,
    'L', left, top + rTL,
    'Q', left, top, left + rTL, top,
    'Z'
  ].join(' ');

  if (!pathString || pathString.includes('NaN') || pathString.includes('undefined')) {
    (img as any).set('clipPath', undefined);
    return;
  }

  try {
    const clipPath = new fabric.Path(pathString, {
      originX: 'center',
      originY: 'center',
      left: (left + right) / 2,
      top: (top + bottom) / 2,
      fill: '#000000',
      strokeWidth: 0
    });
    (img as any).set('clipPath', clipPath);
  } catch (err) {
    console.error('Error creating fabric.Path for clipPath:', err);
    (img as any).set('clipPath', undefined);
  }
};

// Apply soft edge feathering / gradient transparent fade to any edge of an Image
export const applyImageEdgeFade = (
  img: fabric.Image | fabric.Object,
  options: {
    fadeTop?: number;
    fadeBottom?: number;
    fadeLeft?: number;
    fadeRight?: number;
    fadeRadial?: number;
  } | (() => void) = {},
  callback?: () => void
) => {
  if (!img) return;
  const opts = typeof options === 'function' ? {} : options;
  const cb = typeof options === 'function' ? options : callback;

  const fabricImg = img as fabric.Image;
  let originalSrc = (fabricImg as any)._originalSrc;
  if (!originalSrc) {
    originalSrc = fabricImg.getSrc ? fabricImg.getSrc() : (fabricImg.getElement() as HTMLImageElement)?.src;
    (fabricImg as any)._originalSrc = originalSrc;
  }

  (fabricImg as any).fadeTop = opts.fadeTop ?? (fabricImg as any).fadeTop ?? 0;
  (fabricImg as any).fadeBottom = opts.fadeBottom ?? (fabricImg as any).fadeBottom ?? 0;
  (fabricImg as any).fadeLeft = opts.fadeLeft ?? (fabricImg as any).fadeLeft ?? 0;
  (fabricImg as any).fadeRight = opts.fadeRight ?? (fabricImg as any).fadeRight ?? 0;
  (fabricImg as any).fadeRadial = opts.fadeRadial ?? (fabricImg as any).fadeRadial ?? 0;

  const fTop = (fabricImg as any).fadeTop;
  const fBottom = (fabricImg as any).fadeBottom;
  const fLeft = (fabricImg as any).fadeLeft;
  const fRight = (fabricImg as any).fadeRight;
  const fRadial = (fabricImg as any).fadeRadial;

  if (fTop === 0 && fBottom === 0 && fLeft === 0 && fRight === 0 && fRadial === 0) {
    if (originalSrc && fabricImg.getSrc && fabricImg.getSrc() !== originalSrc) {
      try {
        fabricImg.setSrc(originalSrc, () => {
          fabricImg.canvas?.renderAll();
          cb?.();
        });
      } catch (err) {
        console.error('Error resetting image src:', err);
      }
    }
    return;
  }

  const baseImg = new Image();
  if (originalSrc && (originalSrc.startsWith('http://') || originalSrc.startsWith('https://'))) {
    baseImg.crossOrigin = 'anonymous';
  }

  baseImg.onload = () => {
    try {
      const W = baseImg.naturalWidth || baseImg.width || 800;
      const H = baseImg.naturalHeight || baseImg.height || 600;

      if (!W || !H || isNaN(W) || isNaN(H) || W <= 0 || H <= 0) return;

      const mainCanvas = document.createElement('canvas');
      mainCanvas.width = W;
      mainCanvas.height = H;
      const ctx = mainCanvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(baseImg, 0, 0, W, H);

      // Create alpha mask canvas
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = W;
      maskCanvas.height = H;
      const mCtx = maskCanvas.getContext('2d');
      if (!mCtx) return;

      // Start with solid opaque white mask
      mCtx.fillStyle = '#FFFFFF';
      mCtx.fillRect(0, 0, W, H);

      // Top fade:
      if (fTop > 0) {
        const fadeH = Math.max(2, Math.round((fTop / 100) * (H * 0.48)));
        mCtx.globalCompositeOperation = 'destination-out';
        const grad = mCtx.createLinearGradient(0, 0, 0, fadeH);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.7, 'rgba(0,0,0,0.5)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mCtx.fillStyle = grad;
        mCtx.fillRect(0, 0, W, fadeH);
      }

      // Bottom fade:
      if (fBottom > 0) {
        const fadeH = Math.max(2, Math.round((fBottom / 100) * (H * 0.48)));
        mCtx.globalCompositeOperation = 'destination-out';
        const grad = mCtx.createLinearGradient(0, H, 0, H - fadeH);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.7, 'rgba(0,0,0,0.5)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mCtx.fillStyle = grad;
        mCtx.fillRect(0, H - fadeH, W, fadeH);
      }

      // Left fade:
      if (fLeft > 0) {
        const fadeW = Math.max(2, Math.round((fLeft / 100) * (W * 0.48)));
        mCtx.globalCompositeOperation = 'destination-out';
        const grad = mCtx.createLinearGradient(0, 0, fadeW, 0);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.7, 'rgba(0,0,0,0.5)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mCtx.fillStyle = grad;
        mCtx.fillRect(0, 0, fadeW, H);
      }

      // Right fade:
      if (fRight > 0) {
        const fadeW = Math.max(2, Math.round((fRight / 100) * (W * 0.48)));
        mCtx.globalCompositeOperation = 'destination-out';
        const grad = mCtx.createLinearGradient(W, 0, W - fadeW, 0);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.7, 'rgba(0,0,0,0.5)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mCtx.fillStyle = grad;
        mCtx.fillRect(W - fadeW, 0, fadeW, H);
      }

      // Radial vignette / soft feather
      if (fRadial > 0) {
        mCtx.globalCompositeOperation = 'destination-in';
        const maxR = Math.min(W, H) / 2;
        const innerR = maxR * Math.max(0.02, 1 - (fRadial / 100));
        const radGrad = mCtx.createRadialGradient(W / 2, H / 2, innerR, W / 2, H / 2, maxR);
        radGrad.addColorStop(0, 'rgba(255,255,255,1)');
        radGrad.addColorStop(0.8, 'rgba(255,255,255,0.4)');
        radGrad.addColorStop(1, 'rgba(255,255,255,0)');
        mCtx.fillStyle = radGrad;
        mCtx.fillRect(0, 0, W, H);
      }

      // Apply alpha mask
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(maskCanvas, 0, 0);

      const dataUrl = mainCanvas.toDataURL('image/png');
      if (fabricImg.setSrc) {
        fabricImg.setSrc(dataUrl, () => {
          fabricImg.canvas?.renderAll();
          cb?.();
        });
      }
    } catch (err) {
      console.error('Error in applyImageEdgeFade onload:', err);
    }
  };

  if (originalSrc) {
    baseImg.src = originalSrc;
  }
};

// The fabric canvas DOM/backstore is sized to designSize × on-screen zoom, and
// toDataURL() renders whatever the viewport currently shows. Exporting without
// compensating would therefore produce designSize × zoom pixels (e.g. a
// 1080px design exported at 346px when the canvas is fitted to a small screen).
// These helpers normalize the export so `multiplier` is always relative to the
// FULL design size, regardless of the current zoom or pan.
const resolveExportSize = (
  canvas: fabric.Canvas,
  designWidth?: number,
  designHeight?: number
) => {
  const zoom = canvas.getZoom() || 1;
  return {
    zoom,
    width: designWidth && designWidth > 0 ? designWidth : Math.round(canvas.getWidth() / zoom),
    height: designHeight && designHeight > 0 ? designHeight : Math.round(canvas.getHeight() / zoom)
  };
};

// Export Canvas as Image
export const exportCanvasImage = (
  canvas: fabric.Canvas,
  format: 'png' | 'jpeg' | 'webp',
  quality: number = 0.95,
  multiplier: number = 1,
  designWidth?: number,
  designHeight?: number
): string => {
  try {
    const { zoom, width, height } = resolveExportSize(canvas, designWidth, designHeight);
    if (!rasterWithinBudget(width, height, multiplier, deviceRasterBudget())) throw Error('RASTER_SIZE_LIMIT');
    const safeMultiplier = Math.max(0.01, multiplier);
    // toCanvasElement() scales the viewport by `multiplier`, so dividing by the
    // on-screen zoom renders objects at 1 design unit = safeMultiplier pixels.
    const exportScale = safeMultiplier / zoom;

    const vpt = (canvas.viewportTransform as number[]).slice();
    canvas.viewportTransform[4] = 0;
    canvas.viewportTransform[5] = 0;
    canvas.calcViewportBoundaries();

    try {
      return canvas.toDataURL({
        format: (format as any) === 'jpg' ? 'jpeg' : format,
        quality,
        multiplier: exportScale,
        width: width * zoom,
        height: height * zoom,
        enableRetinaScaling: false
      });
    } finally {
      (canvas as any).viewportTransform = vpt;
      canvas.calcViewportBoundaries();
    }
  } catch (err) {
    console.error('Error exporting canvas image:', err);
    return '';
  }
};

export async function exportCanvasBlob(canvas: fabric.Canvas, format: 'png' | 'jpeg' | 'webp', quality = .95, multiplier = 1, designWidth?: number, designHeight?: number): Promise<Blob> {
  const { zoom, width, height } = resolveExportSize(canvas, designWidth, designHeight);
  if (!rasterWithinBudget(width, height, multiplier, deviceRasterBudget())) throw Error('RASTER_SIZE_LIMIT');
  const scale = multiplier / zoom;
  const original = canvas.viewportTransform!.slice();
  let surface: HTMLCanvasElement;
  try {
    canvas.viewportTransform![4] = canvas.viewportTransform![5] = 0;
    canvas.calcViewportBoundaries();
    surface = canvas.toCanvasElement(scale, { width: width * zoom, height: height * zoom });
  } finally { canvas.viewportTransform = original; canvas.calcViewportBoundaries(); }
  try {
    return await new Promise<Blob>((resolve, reject) => surface.toBlob(blob => blob ? resolve(blob) : reject(Error('RASTER_ENCODING_FAILED')), 'image/' + format, quality));
  } finally { surface.width = surface.height = 1; }
}

// Export Canvas as Clean SVG
export const exportCanvasSvg = (
  canvas: fabric.Canvas,
  designWidth?: number,
  designHeight?: number
): string => {
  try {
    const { width, height } = resolveExportSize(canvas, designWidth, designHeight);
    // Fabric paints pattern/gradient background rects using canvas.width/height,
    // which are the zoomed viewport size. Swap in the design size so the
    // background covers the whole SVG, then restore.
    const prevWidth = canvas.width;
    const prevHeight = canvas.height;
    (canvas as any).width = width;
    (canvas as any).height = height;
    try {
      return canvas.toSVG({
        suppressPreamble: false,
        width,
        height,
        // Object coordinates live in design space, so the viewBox must cover the
        // full design rather than the smaller zoomed viewport.
        viewBox: { x: 0, y: 0, width, height }
      });
    } finally {
      (canvas as any).width = prevWidth;
      (canvas as any).height = prevHeight;
      canvas.calcViewportBoundaries();
    }
  } catch (err) {
    console.error('Error exporting canvas as SVG:', err);
    return '';
  }
};

// Export Canvas as PDF Document
export const exportCanvasPdf = async (canvas: fabric.Canvas, title = 'design', designWidth?: number, designHeight?: number): Promise<void> => {
  const { width, height } = resolveExportSize(canvas, designWidth, designHeight);
  const multiplier = Math.min(2, Math.sqrt(deviceRasterBudget() * .95 / (width * height)), 16384 / Math.max(width, height));
  const blob = await exportCanvasBlob(canvas, 'png', 1, multiplier, width, height);
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  const image = await pdf.embedPng(await blob.arrayBuffer());
  const page = pdf.addPage([width * .75, height * .75]);
  page.drawImage(image, { x: 0, y: 0, width: width * .75, height: height * .75 });
  downloadFile(new Blob([new Uint8Array(await pdf.save()).buffer], { type: 'application/pdf' }), `${title}.pdf`);
};

// Apply Modern Text Gradients
export const applyTextGradient = (
  textObj: fabric.Object | fabric.Textbox,
  stops: string[],
  direction: 'horizontal' | 'vertical' | 'diagonal' = 'horizontal'
) => {
  if (!textObj) return;
  const width = (textObj.width || 200) * (textObj.scaleX || 1);
  const height = (textObj.height || 100) * (textObj.scaleY || 1);

  let coords = { x1: 0, y1: 0, x2: width || 200, y2: 0 };
  if (direction === 'vertical') {
    coords = { x1: 0, y1: 0, x2: 0, y2: height || 100 };
  } else if (direction === 'diagonal') {
    coords = { x1: 0, y1: 0, x2: width || 200, y2: height || 100 };
  }

  const gradient = new fabric.Gradient({
    type: 'linear',
    gradientUnits: 'pixels',
    coords,
    colorStops: stops.map((c, idx) => ({
      offset: idx / Math.max(1, stops.length - 1),
      color: c
    }))
  });

  textObj.set({ fill: gradient as any });
  (textObj as any)._textGradient = stops;
};

// Apply Curved / Arc Path to Text
export const applyTextCurve = (
  textObj: fabric.Textbox | fabric.Text | fabric.Object,
  curveAmount: number
) => {
  if (!textObj) return;
  (textObj as any).curve = curveAmount;

  if (!curveAmount || Math.abs(curveAmount) < 2) {
    (textObj as any).set('path', undefined);
    return;
  }

  const width = textObj.width || 200;
  const h = (curveAmount / 100) * (width * 0.4);
  const pathStr = `M 0 ${h > 0 ? 0 : -h} Q ${width / 2} ${h > 0 ? h : 0} ${width} ${h > 0 ? 0 : -h}`;
  try {
    const path = new fabric.Path(pathStr, {
      fill: '',
      stroke: '',
      strokeWidth: 0,
      visible: false
    });
    (textObj as any).set('path', path);
  } catch (err) {
    console.warn('Error applying curve path:', err);
  }
};

// Project persistence lives in IndexedDB; keep these historical import paths stable.
export {
  getSavedProjects,
  saveProjectToStorage,
  deleteProjectFromStorage,
} from './projectStorage';

// Add a vector path from the catalog synchronously so the immediate history
// snapshot, layer list, and save all include the shape that was just inserted.
export const addSvgShapeToCanvas = (
  canvas: fabric.Canvas,
  svgPath: string,
  viewBox: string = '0 0 200 200',
  fillColor: string = '#24795E',
  strokeColor: string = '',
  strokeWidth: number = 0
): fabric.Path | null => {
  if (!canvas || !svgPath) return null;

  const cleanPath = svgPath.trim();
  if (!cleanPath || cleanPath.includes('NaN') || cleanPath.includes('undefined')) return null;

  const viewBoxValues = String(viewBox || '0 0 200 200').trim().split(/[\\s,]+/).map(Number);
  const [, , viewWidth, viewHeight] = viewBoxValues.length === 4 && viewBoxValues.every(Number.isFinite)
    ? viewBoxValues
    : [0, 0, 200, 200];
  if (viewWidth <= 0 || viewHeight <= 0) return null;

  const { width: canvasWidth, centerLeft, centerTop } = getDesignMetrics(canvas);
  const targetScale = Math.max(0.5, Math.min(canvasWidth / 500, 2.2));
  // Catalog paths use different viewBox sizes. Normalize them to the same
  // 200-unit preview/insertion basis before applying the canvas-aware scale.
  const viewScale = 200 / Math.max(viewWidth, viewHeight);
  const fill = fillColor === 'none' ? '' : (fillColor || '#24795E');
  const stroke = strokeColor === 'none' ? '' : (strokeColor || '');

  try {
    const path = new fabric.Path(cleanPath, {
      left: centerLeft,
      top: centerTop,
      originX: 'center',
      originY: 'center',
      fill,
      stroke,
      strokeWidth: Math.max(0, Number.isFinite(strokeWidth) ? strokeWidth : 0),
      scaleX: viewScale * targetScale,
      scaleY: viewScale * targetScale,
      objectCaching: true,
    });

    // Fabric normalizes path commands to their local bounds, then centers them
    // at the canvas origin supplied above.
    canvas.add(path);
    canvas.setActiveObject(path);
    canvas.requestRenderAll();
    return path;
  } catch (err) {
    console.error('Error loading vector shape path:', err);
    return null;
  }
};

// Set SVG seamless repeating pattern as canvas background (rasterized to 2x PNG
// so Fabric JSON, IndexedDB recovery, and portableProject export validate cleanly)
export const setCanvasPatternBackground = (
  canvas: fabric.Canvas,
  patternSourceUrl: string,
  onComplete?: () => void
) => {
  if (!canvas) return;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (!canvas.contextContainer) return;
    try {
      const baseW = Math.max(16, Math.min(256, img.naturalWidth || img.width || 64));
      const baseH = Math.max(16, Math.min(256, img.naturalHeight || img.height || 64));
      const tile = document.createElement('canvas');
      tile.width = baseW * 2;
      tile.height = baseH * 2;
      const ctx = tile.getContext('2d');
      let pngDataUrl = '';
      if (ctx) {
        ctx.drawImage(img, 0, 0, tile.width, tile.height);
        pngDataUrl = tile.toDataURL('image/png');
      }
      tile.width = tile.height = 1;

      const applySource = (sourceEl: HTMLImageElement, scale: number) => {
        if (!canvas.contextContainer) return;
        const pattern = new fabric.Pattern({
          source: sourceEl,
          repeat: 'repeat',
          patternTransform: scale !== 1 ? [scale, 0, 0, scale, 0, 0] : undefined,
        } as any);
        canvas.backgroundImage = undefined;
        canvas.setBackgroundColor(pattern as any, () => {
          canvas.requestRenderAll();
          if (onComplete) onComplete();
        });
      };

      if (pngDataUrl) {
        const pngImg = new Image();
        pngImg.onload = () => applySource(pngImg, 0.5);
        pngImg.onerror = () => applySource(img, 1);
        pngImg.src = pngDataUrl;
      } else {
        applySource(img, 1);
      }
    } catch (err) {
      console.error('Failed to set canvas pattern background:', err);
    }
  };
  img.onerror = (err) => {
    console.error('Failed to load pattern image:', err);
  };
  img.src = patternSourceUrl;
};

// Set HD Wallpaper Image as canvas background
export const setCanvasWallpaperBackground = (
  canvas: fabric.Canvas,
  imageUrl: string,
  onComplete?: () => void
) => {
  if (!canvas) return;

  try {
    fabric.Image.fromURL(
      imageUrl,
      (img) => {
        if (!img || !canvas.contextContainer) return;

        const { width: canvasW, height: canvasH } = getDesignMetrics(canvas);
        const imgW = img.width || 800;
        const imgH = img.height || 600;

        // Scale image to cover entire canvas
        const scale = Math.max(canvasW / imgW, canvasH / imgH);

        canvas.setBackgroundImage(
          img,
          () => {
            canvas.requestRenderAll();
            if (onComplete) onComplete();
          },
          {
            originX: 'center',
            originY: 'center',
            left: canvasW / 2,
            top: canvasH / 2,
            scaleX: scale,
            scaleY: scale,
            crossOrigin: 'anonymous'
          }
        );
      },
      { crossOrigin: 'anonymous' }
    );
  } catch (err) {
    console.error('Error applying wallpaper background image:', err);
  }
};

// Add a dark titanium phone mockup with a clean image drop-zone to the canvas.
export const addMobilePhoneMockupToCanvas = (
  canvas: fabric.Canvas,
  screenImageUrl?: string,
  placeholderText = 'Drop image'
) => {
  if (!canvas) return;

  const { width: designWidth, height: designHeight, centerLeft, centerTop } = getDesignMetrics(canvas);
  const baseWidth = 320;
  const baseHeight = 640;
  const scale = Math.max(0.1, Math.min(1, (designWidth * 0.82) / baseWidth, (designHeight * 0.82) / baseHeight));
  const phoneWidth = baseWidth * scale;
  const phoneHeight = baseHeight * scale;
  const screenWidth = phoneWidth * 0.93;
  const screenHeight = phoneHeight * 0.96;
  const screenRadiusX = screenWidth * 0.055;
  const screenRadiusY = screenHeight * 0.026;

  const chassis = new fabric.Rect({
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    width: phoneWidth,
    height: phoneHeight,
    fill: new fabric.Gradient({
      type: 'linear',
      gradientUnits: 'pixels',
      coords: {
        x1: phoneWidth * 0.85,
        y1: 0,
        x2: phoneWidth * 0.15,
        y2: phoneHeight,
      },
      colorStops: [
        { offset: 0, color: '#2a2a2e' },
        { offset: 1, color: '#18181b' },
      ],
    }),
    stroke: 'rgba(255, 255, 255, 0.08)',
    strokeWidth: Math.max(0.8, scale),
    rx: phoneWidth * 0.08,
    ry: phoneHeight * 0.04,
    shadow: new fabric.Shadow({
      color: 'rgba(0, 0, 0, 0.55)',
      blur: 28 * scale,
      offsetX: 0,
      offsetY: 8 * scale,
    }),
  });

  const screen = new fabric.Rect({
    left: centerLeft,
    top: centerTop,
    originX: 'center',
    originY: 'center',
    width: screenWidth,
    height: screenHeight,
    fill: '#111111',
    stroke: '#000000',
    strokeWidth: Math.max(1, scale),
    rx: screenRadiusX,
    ry: screenRadiusY,
    selectable: false,
    evented: false,
  });

  const camera = new fabric.Ellipse({
    left: centerLeft,
    top: centerTop - phoneHeight / 2 + phoneHeight * 0.015 + phoneHeight * 0.014 / 2,
    originX: 'center',
    originY: 'center',
    width: phoneWidth * 0.03,
    height: phoneHeight * 0.014,
    fill: '#0d0d0f',
    stroke: 'rgba(255, 255, 255, 0.06)',
    strokeWidth: Math.max(0.6, scale),
    selectable: false,
    evented: false,
  });

  const makeDropZone = (): fabric.Object[] => {
    const iconSize = screenWidth * 0.09;
    const gap = screenWidth * 0.025;
    const fontSize = screenWidth * 0.048;
    const label = new fabric.Text(placeholderText, {
      left: centerLeft,
      top: 0,
      originX: 'center',
      originY: 'top',
      fontFamily: 'Cairo',
      fontSize,
      fontWeight: 500,
      fill: 'rgba(255, 255, 255, 0.5)',
      charSpacing: -10,
      textAlign: 'center',
      selectable: false,
      evented: false,
    });
    const contentHeight = iconSize + gap + (label.height || fontSize * 1.3);
    const iconTop = centerTop - contentHeight / 2;
    label.set({ top: iconTop + iconSize + gap });

    const imageOutline = new fabric.Path(
      'M16.329 12.658l-4.273-5.812c-.4-.543-1.212-.543-1.611 0l-3.319 4.514-1.444-1.964c-.4-.544-1.212-.544-1.611 0l-2.398 3.262c-.486.66-.014 1.592.806 1.592H15.523c.82 0 1.291-.932.806-1.592Z',
      {
        left: centerLeft,
        top: iconTop + iconSize / 2,
        originX: 'center',
        originY: 'center',
        scaleX: iconSize / 18,
        scaleY: iconSize / 18,
        fill: 'rgba(0, 0, 0, 0)',
        stroke: 'rgba(255, 255, 255, 0.42)',
        strokeWidth: 1.5 * scale,
        strokeLineCap: 'round',
        strokeLineJoin: 'round',
        selectable: false,
        evented: false,
      },
    );
    const imageDot = new fabric.Circle({
      left: centerLeft - iconSize / 2 + iconSize * (5.5 / 18),
      top: iconTop + iconSize * (4 / 18),
      originX: 'center',
      originY: 'center',
      radius: iconSize * (1.75 / 18),
      fill: 'rgba(0, 0, 0, 0)',
      stroke: 'rgba(255, 255, 255, 0.42)',
      strokeWidth: 1.5 * scale,
      selectable: false,
      evented: false,
    });
    return [imageOutline, imageDot, label];
  };

  const addMockup = (screenContents: fabric.Object[]) => {
    const mockup = new fabric.Group([chassis, screen, ...screenContents, camera], {
      objectCaching: true,
      subTargetCheck: false,
    });
    canvas.add(mockup);
    canvas.setActiveObject(mockup);
    canvas.requestRenderAll();
    return mockup;
  };

  if (!screenImageUrl) {
    addMockup(makeDropZone());
    return;
  }

  const imageElement = new Image();
  if (screenImageUrl.startsWith('http://') || screenImageUrl.startsWith('https://')) {
    imageElement.crossOrigin = 'anonymous';
  }
  imageElement.onload = () => {
    try {
      if (!canvas.contextContainer) return;
      const screenImage = new fabric.Image(imageElement, {
        left: centerLeft,
        top: centerTop,
        originX: 'center',
        originY: 'center',
        cornerColor: SELECTION_ACCENT_COLOR,
        borderColor: SELECTION_BORDER_COLOR,
        selectable: false,
        evented: false,
      });
      const imageScale = Math.max(
        screenWidth / (screenImage.width || 1),
        screenHeight / (screenImage.height || 1),
      );
      screenImage.scale(imageScale);
      screenImage.clipPath = new fabric.Rect({
        width: screenWidth / imageScale,
        height: screenHeight / imageScale,
        rx: screenRadiusX / imageScale,
        ry: screenRadiusY / imageScale,
        originX: 'center',
        originY: 'center',
      });
      addMockup([screenImage]);
    } catch (err) {
      console.error('Failed to assemble phone mockup screen:', err);
      addMockup(makeDropZone());
    }
  };
  imageElement.onerror = () => addMockup(makeDropZone());
  imageElement.src = screenImageUrl;
};


