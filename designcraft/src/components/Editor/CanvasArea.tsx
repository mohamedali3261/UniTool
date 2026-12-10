import { CanvasImageCrop } from './CanvasImageCrop';
import type {CropInsets} from '../../utils/imageCrop';
import { formatCanvasDimension, fittedInitialZoom } from '../../utils/mobilePerformance';
import { shortcutKey } from '../../utils/keyboard';
import {applyTextFit} from '../../advanced/core/text';
import {installAlignmentGuides} from '../../utils/alignmentGuides';
import {resetEmptyText,normalTextFill} from '../../utils/textReset';
import React, { useEffect, useLayoutEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useDcLang } from '../../hooks/useDcLang';
import { fabric } from 'fabric';
import { ActiveObjectProperties, CanvasPage, SidebarTabType } from '../../types';
import {
  applyObjectSelectionMetrics,
  applySelectionControlMetrics,
  initFabricDefaults,
} from '../../utils/fabricHelpers';
import { fitTextboxObjectToContent } from '../../utils/textBoxBounds';
import { computeBoardBounds, snapFramePosition } from '../../utils/frames';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Copy,
  Trash2,
  Focus,
  MousePointer2,
  Hand,
  Hash,
  Square,
  Type,
  Image as ImageIcon,
  LayoutTemplate,
} from 'lucide-react';

export const MIN_CANVAS_ZOOM = 0.05;
export const MAX_CANVAS_ZOOM = 8;
export const CANVAS_ZOOM_STEP = 1.15;
const WHEEL_ZOOM_SENSITIVITY = 0.0014;

interface CanvasAreaProps {
  cropRequest: number;
  onApplyCrop: (crop: CropInsets) => void;
  width: number;
  height: number;
  backgroundColor: string;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  showGrid: boolean;
  isPanMode?: boolean;
  onPanModeChange?: (pan: boolean) => void;
  overlays?:React.ReactNode;
  topToolbar?: React.ReactNode;
  frames?: CanvasPage[];
  activeFrameId?: string;
  framePreviews?: Record<string, string>;
  dropHighlightFrameId?: string | null;
  isMultiFrameEnabled?: boolean;
  viewportCommand?: { id: number; type: 'fit-all' | 'focus-frame'; frameId?: string } | null;
  onSelectFrame?: (frameId: string, pointInFrame?: { x: number; y: number }) => void;
  onMoveFrame?: (frameId: string, x: number, y: number) => void;
  onRenameFrame?: (frameId: string, title: string) => void;
  onDuplicateFrame?: (frameId: string) => void;
  onDeleteFrame?: (frameId: string) => void;
  onFocusFrame?: (frameId: string) => void;
  onCanvasReady: (canvas: fabric.Canvas) => void;
  onSelectionChange: (props: ActiveObjectProperties | null) => void;
  onLayersUpdate: () => void;
  onRecordHistory: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onOpenProperties?: () => void;
  onContextMenu?: (e: MouseEvent) => void;
  onQuickAddText?: () => void;
  onQuickAddShape?: () => void;
  onQuickOpenTab?: (tab: SidebarTabType) => void;
  onQuickAddFrame?: () => void;
}

export const CanvasArea: React.FC<CanvasAreaProps> = ({
  cropRequest, onApplyCrop,
  width,
  height,
  backgroundColor,
  zoom,
  setZoom,
  showGrid,
  isPanMode, onPanModeChange,
  onCanvasReady,overlays,
  topToolbar,
  frames,
  activeFrameId,
  framePreviews,
  dropHighlightFrameId,
  isMultiFrameEnabled,
  viewportCommand,
  onSelectFrame,
  onMoveFrame,
  onRenameFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onFocusFrame,
  onSelectionChange,
  onLayersUpdate,
  onRecordHistory,
  onDuplicate,
  onDelete,
  onUndo,
  onRedo,
  onSave,
  onOpenProperties,
  onContextMenu,
  onQuickAddText,
  onQuickAddShape,
  onQuickOpenTab,
  onQuickAddFrame,
}) => {
  const { t, lang } = useDcLang();
  const isMultiFrame = !!(isMultiFrameEnabled && frames && frames.length >= 2);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const initialZoomPending = useRef<number | null>(null);

  const [hasSelection, setHasSelection] = useState(false);
  const [selectedType, setSelectedType] = useState<string>('');
  const [isLocked, setIsLocked] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [editingFrameId, setEditingFrameId] = useState<string | null>(null);
  const [editingFrameTitle, setEditingFrameTitle] = useState('');
  const [dragFrameState, setDragFrameState] = useState<{
    id: string;
    x: number;
    y: number;
    guideX: number | null;
    guideY: number | null;
  } | null>(null);
  const frameDragRef = useRef<{
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    width: number;
    height: number;
    moved: boolean;
    curX: number;
    curY: number;
  } | null>(null);
  const nudgedRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number }>({
    x: 0,
    y: 0,
    scrollLeft: 0,
    scrollTop: 0
  });

  // An unselected object must receive a completed click/tap before Fabric
  // may transform it on a subsequent gesture. First-drag always navigates.
  const pendingSelection = useRef<{ target: fabric.Object | null; x: number; y: number; moved: boolean } | null>(null);
  const pendingFrameSelect = useRef<{
    frameId: string;
    x: number;
    y: number;
    rect: DOMRect;
    moved: boolean;
  } | null>(null);
  const artboardFrameRef = useRef<HTMLDivElement | null>(null);
  const artboardWrapperRef = useRef<HTMLDivElement | null>(null);
  const zoomReadoutRef = useRef<HTMLSpanElement | null>(null);
  const committedZoomRef = useRef<number>(zoom);
  const appliedVisualZoomRef = useRef<number>(zoom);
  const liveZoomRef = useRef<number>(zoom);
  const interactiveZoomRafRef = useRef<number | null>(null);
  const zoomCommitTimerRef = useRef<number | null>(null);
  const pendingZoomPointerRef = useRef<{ x: number; y: number } | null>(null);
  const pendingCommitAnchorRef = useRef<{ left: number; top: number; scrollLeft: number; scrollTop: number } | null>(null);
  const isInteractingPanRef = useRef(false);
  const sizeRef = useRef<{ width: number; height: number }>({ width, height });
  sizeRef.current = { width, height };
  const isMultiFrameRef = useRef(isMultiFrame);
  isMultiFrameRef.current = isMultiFrame;
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const viewportFrame = useRef<number | null>(null);
  const pendingViewport = useRef<{ left: number; top: number; x: number; y: number } | null>(null);
  const pendingZoom = useRef<{ zoom: number; pointer?: { x: number; y: number } } | null>(null);

  const displayedFrames = useMemo(() => {
    const list = frames || [];
    if (!dragFrameState) return list;
    return list.map((f) => (f.id === dragFrameState.id ? { ...f, x: dragFrameState.x, y: dragFrameState.y } : f));
  }, [frames, dragFrameState]);

  const boardBounds = useMemo(() => computeBoardBounds(displayedFrames), [displayedFrames]);

  const applyFrameTransform = useCallback(() => {
    const frame = artboardFrameRef.current;
    if (!frame) return;
    const baseZ = Math.max(MIN_CANVAS_ZOOM, committedZoomRef.current || 1);
    const visualZ = Math.max(MIN_CANVAS_ZOOM, appliedVisualZoomRef.current || baseZ);
    const scale = visualZ / baseZ;
    const { x, y } = panOffsetRef.current;
    frame.style.transformOrigin = '0 0';
    frame.style.transform =
      Math.abs(scale - 1) < 1e-4
        ? `translate3d(${x}px, ${y}px, 0)`
        : `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

    // Keep the optional drafting grid in the same virtual world as the artboard.
    // The canvas itself stays a lightweight viewport; panning never reaches a
    // DOM edge or requires allocating a gigantic backing canvas.
    const container = containerRef.current;
    if (container) {
      const gridStep = Math.max(2, 20 * visualZ);
      container.style.backgroundSize = `${gridStep}px ${gridStep}px`;
      container.style.backgroundPosition = `${x % gridStep}px ${y % gridStep}px`;
    }
  }, []);

  const applyVisualZoomStep = useCallback((nextZ: number, pointer?: { x: number; y: number } | null) => {
    if (zoomReadoutRef.current) {
      zoomReadoutRef.current.textContent = `${Math.round(nextZ * 100)}%`;
    }
    const prevZ = appliedVisualZoomRef.current || committedZoomRef.current || 1;
    if (pointer && artboardFrameRef.current && Math.abs(nextZ - prevZ) > 1e-5) {
      const rect = artboardFrameRef.current.getBoundingClientRect();
      const ratioStep = nextZ / Math.max(0.01, prevZ);
      panOffsetRef.current = {
        x: panOffsetRef.current.x + (pointer.x - rect.left) * (1 - ratioStep),
        y: panOffsetRef.current.y + (pointer.y - rect.top) * (1 - ratioStep),
      };
    }
    appliedVisualZoomRef.current = nextZ;
    applyFrameTransform();
  }, [applyFrameTransform]);

  const commitInteractiveZoom = useCallback(() => {
    if (zoomCommitTimerRef.current !== null) {
      window.clearTimeout(zoomCommitTimerRef.current);
      zoomCommitTimerRef.current = null;
    }
    if (interactiveZoomRafRef.current !== null) {
      cancelAnimationFrame(interactiveZoomRafRef.current);
      interactiveZoomRafRef.current = null;
      const ptr = pendingZoomPointerRef.current;
      pendingZoomPointerRef.current = null;
      applyVisualZoomStep(liveZoomRef.current, ptr);
    }

    const committed = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, +liveZoomRef.current.toFixed(3)));
    const frame = artboardFrameRef.current;
    const anchorEl = isMultiFrameRef.current ? frame : (artboardWrapperRef.current || frame);
    const container = containerRef.current;

    if (anchorEl && container) {
      const rect = anchorEl.getBoundingClientRect();
      pendingCommitAnchorRef.current = {
        left: rect.left,
        top: rect.top,
        scrollLeft: container.scrollLeft,
        scrollTop: container.scrollTop,
      };
    }

    if (Math.abs(committed - committedZoomRef.current) < 1e-4) {
      if (Math.abs((appliedVisualZoomRef.current || committed) - committed) > 1e-4) {
        liveZoomRef.current = committed;
        appliedVisualZoomRef.current = committed;
        if (frame && anchorEl && container && pendingCommitAnchorRef.current) {
          const saved = pendingCommitAnchorRef.current;
          panOffsetRef.current = { x: 0, y: 0 };
          frame.style.transformOrigin = '0 0';
          frame.style.transform = 'translate3d(0px, 0px, 0)';
          const nat = anchorEl.getBoundingClientRect();
          const dx = saved.left - nat.left;
          const dy = saved.top - nat.top;
          const oldL = container.scrollLeft;
          const oldT = container.scrollTop;
          container.scrollLeft = oldL - dx;
          container.scrollTop = oldT - dy;
          const remX = dx - (oldL - container.scrollLeft);
          const remY = dy - (oldT - container.scrollTop);
          panOffsetRef.current = { x: remX, y: remY };
          applyFrameTransform();
        } else {
          panOffsetRef.current = { x: 0, y: 0 };
          applyFrameTransform();
        }
        pendingCommitAnchorRef.current = null;
      }
      return;
    }

    setZoom(committed);
  }, [applyFrameTransform, applyVisualZoomStep, setZoom]);

  const scheduleInteractiveZoom = useCallback(
    (nextZoom: number, pointer?: { x: number; y: number } | null) => {
      const clamped = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, +nextZoom.toFixed(3)));
      liveZoomRef.current = clamped;
      if (pointer) pendingZoomPointerRef.current = pointer;

      if (interactiveZoomRafRef.current === null) {
        interactiveZoomRafRef.current = requestAnimationFrame(() => {
          interactiveZoomRafRef.current = null;
          const ptr = pendingZoomPointerRef.current;
          pendingZoomPointerRef.current = null;
          applyVisualZoomStep(liveZoomRef.current, ptr);
        });
      }

      if (zoomCommitTimerRef.current !== null) {
        window.clearTimeout(zoomCommitTimerRef.current);
      }
      zoomCommitTimerRef.current = window.setTimeout(() => {
        if (isInteractingPanRef.current) {
          zoomCommitTimerRef.current = null;
          return;
        }
        commitInteractiveZoom();
      }, 95);
    },
    [applyVisualZoomStep, commitInteractiveZoom]
  );

  const getViewportCenter = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    return rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }, []);

  const zoomByStep = useCallback((direction: 1 | -1) => {
    const factor = direction > 0 ? CANVAS_ZOOM_STEP : 1 / CANVAS_ZOOM_STEP;
    scheduleInteractiveZoom(liveZoomRef.current * factor, getViewportCenter());
  }, [getViewportCenter, scheduleInteractiveZoom]);

  const zoomToActualSize = useCallback(() => {
    scheduleInteractiveZoom(1, getViewportCenter());
  }, [getViewportCenter, scheduleInteractiveZoom]);

  // Latest event wins: navigation never re-renders React or Fabric per move.
  const flushViewport = useCallback(() => {
    if (viewportFrame.current !== null) cancelAnimationFrame(viewportFrame.current);
    viewportFrame.current = null;
    const next = pendingViewport.current;
    pendingViewport.current = null;
    if (next && containerRef.current && artboardFrameRef.current) {
      containerRef.current.scrollLeft = next.left;
      containerRef.current.scrollTop = next.top;
      panOffsetRef.current = { x: next.x, y: next.y };
      applyFrameTransform();
    }
    if (pendingZoom.current !== null) {
      const { zoom: nextZoom, pointer } = pendingZoom.current;
      pendingZoom.current = null;
      scheduleInteractiveZoom(nextZoom, pointer);
    }
  }, [applyFrameTransform, scheduleInteractiveZoom]);
  useEffect(() => () => {
    if (viewportFrame.current !== null) cancelAnimationFrame(viewportFrame.current);
    if (interactiveZoomRafRef.current !== null) cancelAnimationFrame(interactiveZoomRafRef.current);
    if (zoomCommitTimerRef.current !== null) window.clearTimeout(zoomCommitTimerRef.current);
    pendingViewport.current = null;
    pendingZoom.current = null;
  }, []);
  const panOrigin = useRef({ x: 0, y: 0 });
  const beginViewportPan = () => {
    flushViewport();
    isInteractingPanRef.current = true;
    panOrigin.current = { ...panOffsetRef.current };
  };
  const moveViewport = useCallback((left: number, top: number, dx: number, dy: number) => {
    if (pendingSelection.current && Math.hypot(dx, dy) > 6) pendingSelection.current.moved = true;
    if (pendingFrameSelect.current && Math.hypot(dx, dy) > 6) pendingFrameSelect.current.moved = true;
    const container = containerRef.current;
    if (!container) return;

    // Use native scroll while there is room, then carry the unconsumed drag in
    // the GPU transform. This hand-off is continuous at every edge, so the
    // pasteboard behaves as an unbounded workspace rather than a finite sheet.
    const maxLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
    const nextLeft = Math.max(0, Math.min(maxLeft, left - dx));
    const nextTop = Math.max(0, Math.min(maxTop, top - dy));
    const origin = panOrigin.current;
    const next = {
      x: origin.x + dx + nextLeft - left,
      y: origin.y + dy + nextTop - top,
    };
    panOffsetRef.current = next;
    pendingViewport.current = { ...next, left: nextLeft, top: nextTop };
    if (viewportFrame.current === null) viewportFrame.current = requestAnimationFrame(flushViewport);
  }, [flushViewport]);

  // Pinch-to-zoom & Touch Pan refs
  const touchPanning = useRef(false);
  const initialPinchDistRef = useRef<number | null>(null);
  const initialZoomRef = useRef<number>(zoom);
  const touchPanStartRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number }>({
    x: 0,
    y: 0,
    scrollLeft: 0,
    scrollTop: 0
  });


  // 1. Initialize Fabric Canvas with High-DPI & No-Hanging Safeguards
  useEffect(() => {
    if (!canvasRef.current || fabricCanvasRef.current) return;

    initFabricDefaults();

    const availW = Math.max(40, (containerRef.current?.clientWidth || 400) - 40);
    const availH = Math.max(40, (containerRef.current?.clientHeight || 500) - 80);
    const initialZoom = isMultiFrame
      ? Math.max(0.08, Math.min(0.9, +(Math.min(availW / boardBounds.width, availH / boardBounds.height)).toFixed(2)))
      : fittedInitialZoom(width, height, availW, availH);
    initialZoomPending.current = initialZoom;
    committedZoomRef.current = initialZoom;
    appliedVisualZoomRef.current = initialZoom;
    liveZoomRef.current = initialZoom;
    const canvas = new fabric.Canvas(canvasRef.current, {
      width: Math.round(width * initialZoom),
      height: Math.round(height * initialZoom),
      backgroundColor: backgroundColor || '#FFFFFF',
      preserveObjectStacking: true,
      selection: true,
      selectionColor: 'rgba(36, 121, 94, 0.14)',
      selectionBorderColor: '#24795E',
      selectionLineWidth: 1.5,
      targetFindTolerance: 2,
      stopContextMenu: true,
      fireRightClick: true,
      enableRetinaScaling: true, // Crisp rendering on high-DPI/Retina screens without pixelation
      imageSmoothingEnabled: true,
      defaultCursor: 'var(--ut-cursor-default, default)',
      hoverCursor: 'var(--ut-cursor-move, move)',
      moveCursor: 'var(--ut-cursor-grabbing, grabbing)',
      freeDrawingCursor: 'var(--ut-cursor-crosshair, crosshair)',
      rotationCursor: 'var(--ut-cursor-grab, crosshair)',
      notAllowedCursor: 'var(--ut-cursor-not-allowed, not-allowed)',
    });

    let alive = true;
    canvas.setZoom(initialZoom);
    setZoom(initialZoom);
    fabricCanvasRef.current = canvas;
    const removeGuides=installAlignmentGuides(canvas);
    canvas.on('text:changed',(event:any)=>{applyTextFit(event.target);if(resetEmptyText(event.target,normalTextFill(canvas.backgroundColor))){canvas.requestRenderAll();onLayersUpdate();onRecordHistory();}});
    onCanvasReady(canvas);

    // Re-render once webfonts finish loading so canvas text uses real glyph metrics
    document.fonts?.ready.then(() => {
      if (alive) canvas.requestRenderAll();
    }).catch(() => { /* ignore */ });

    const updateSelection = () => {
      const active = canvas.getActiveObject();
      if (!active) {
        setHasSelection(false);
        setSelectedType('');
        setIsLocked(false);
        onSelectionChange(null);
        return;
      }

      applyObjectSelectionMetrics(active, (canvas as any).__selectionUiScale || 1);
      setHasSelection(true);
      const rawType = active.type || 'object';
      setSelectedType(rawType);
      setIsLocked(!!(active.lockMovementX || active.lockMovementY));

      const isText = rawType === 'textbox' || rawType === 'text' || rawType === 'i-text';
      const textObj = isText ? (active as fabric.Textbox) : null;
      const rectObj = rawType === 'rect' ? (active as fabric.Rect) : null;

      const props: ActiveObjectProperties = {
        type: rawType,
        src: rawType === 'image' ? (active as fabric.Image).getSrc() : undefined,
        imageWidth: rawType === 'image' ? active.width : undefined,
        imageHeight: rawType === 'image' ? active.height : undefined,
        flipX: !!active.flipX,
        flipY: !!active.flipY,
        left: Math.round(active.left || 0),
        top: Math.round(active.top || 0),
        width: Math.round((active.width || 0) * (active.scaleX || 1)),
        height: Math.round((active.height || 0) * (active.scaleY || 1)),
        scaleX: active.scaleX || 1,
        scaleY: active.scaleY || 1,
        angle: Math.round(active.angle || 0),
        opacity: active.opacity ?? 1,
        fill: (typeof active.fill === 'string' ? active.fill : '#0F172A') || '',
        stroke: (typeof active.stroke === 'string' ? active.stroke : '') || '',
        strokeWidth: active.strokeWidth || 0,
        strokeDashArray: active.strokeDashArray || undefined,
        strokeUniform: active.strokeUniform,
        strokeLineCap: active.strokeLineCap,
        globalCompositeOperation: active.globalCompositeOperation,
        lockMovementX: active.lockMovementX,
        lockMovementY: active.lockMovementY,
        lockRotation: active.lockRotation,
        lockScalingX: active.lockScalingX,
        lockScalingY: active.lockScalingY,
        text: textObj?.text ?? undefined,
        fontSize: textObj ? textObj.fontSize : undefined,
        fontFamily: textObj ? textObj.fontFamily : undefined,
        fontWeight: textObj ? textObj.fontWeight : undefined,
        fontStyle: textObj ? textObj.fontStyle : undefined,
        textAlign: textObj ? textObj.textAlign : undefined,
        lineHeight: textObj ? textObj.lineHeight : undefined,
        charSpacing: textObj ? textObj.charSpacing : undefined,
        underline: textObj ? textObj.underline : undefined,
        linethrough: textObj ? textObj.linethrough : undefined,
        textBackgroundColor: textObj ? textObj.textBackgroundColor : undefined,
        rx: rectObj ? rectObj.rx : undefined,
        ry: rectObj ? rectObj.ry : undefined,
        hasBorders: active.hasBorders !== false,
        hasControls: active.hasControls !== false,
        clipCornerTL: (active as any).clipCornerTL ?? 0,
        clipCornerTR: (active as any).clipCornerTR ?? 0,
        clipCornerBR: (active as any).clipCornerBR ?? 0,
        clipCornerBL: (active as any).clipCornerBL ?? 0,
        cropTop: (active as any).cropTop ?? 0,
        cropBottom: (active as any).cropBottom ?? 0,
        cropLeft: (active as any).cropLeft ?? 0,
        cropRight: (active as any).cropRight ?? 0,
        fadeTop: (active as any).fadeTop ?? 0,
        fadeBottom: (active as any).fadeBottom ?? 0,
        fadeLeft: (active as any).fadeLeft ?? 0,
        fadeRight: (active as any).fadeRight ?? 0,
        fadeRadial: (active as any).fadeRadial ?? 0
      };

      onSelectionChange(props);
    };

    canvas.on('text:changed', updateSelection);
    canvas.on('selection:created', updateSelection);
    canvas.on('selection:updated', updateSelection);
    canvas.on('selection:cleared', () => {
      setHasSelection(false);
      onSelectionChange(null);
    });
    canvas.on('object:modified', (event: any) => {
      const target = event?.target;
      const corner = event?.transform?.corner;
      const isSingleUnwrappedText =
        target?.type === 'textbox' &&
        !/[\r\n]/.test(String(target.text || '')) &&
        Array.isArray(target._textLines) &&
        target._textLines.length === 1;
      if (
        target?.type === 'textbox' &&
        (['tl', 'tr', 'bl', 'br'].includes(corner) || isSingleUnwrappedText) &&
        fitTextboxObjectToContent(target)
      ) {
        applyObjectSelectionMetrics(target, (canvas as any).__selectionUiScale || 1);
        canvas.requestRenderAll();
      }
      updateSelection();
      onLayersUpdate();
      onRecordHistory();
    });
    canvas.on('object:added', (event) => {
      if (event.target) {
        applyObjectSelectionMetrics(event.target, (canvas as any).__selectionUiScale || 1);
      }
      if (event.target?.type === 'image') event.target.perPixelTargetFind = true;
      if (!(canvas as any).__studioInitializing) onLayersUpdate();
    });
    canvas.on('object:removed', () => {
      if ((canvas as any).__studioInitializing) return;
      onLayersUpdate();
      onRecordHistory();
    });
    
    // Select object on right click so context menu operates on it
    canvas.on('mouse:down', (opt) => {
      if (opt.button === 3) {
        if (opt.target) {
          canvas.setActiveObject(opt.target);
          canvas.requestRenderAll();
        }
        if (onContextMenu) {
          onContextMenu(opt.e as MouseEvent);
        }
      }
    });

    return () => {
      alive = false;
      removeGuides();
      canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, []);

  const flushViewportRef = useRef(flushViewport);
  flushViewportRef.current = flushViewport;
  const commitInteractiveZoomRef = useRef(commitInteractiveZoom);
  commitInteractiveZoomRef.current = commitInteractiveZoom;

  // 2. Global Event Listener to PREVENT ANY DRAG HANGING when mouse leaves canvas or window
  useEffect(() => {
    const handleGlobalRelease = (e: MouseEvent | TouchEvent | PointerEvent) => {
      flushViewportRef.current();
      const wasPanning = isInteractingPanRef.current;
      isInteractingPanRef.current = false;
      setIsPanning(false);
      touchPanning.current = false;
      if (e.type === 'blur') setIsSpacePressed(false);
      if (
        wasPanning &&
        zoomCommitTimerRef.current === null &&
        Math.abs((appliedVisualZoomRef.current || committedZoomRef.current) - committedZoomRef.current) > 1e-4
      ) {
        zoomCommitTimerRef.current = window.setTimeout(() => commitInteractiveZoomRef.current(), 95);
      }
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;

      if (e.type === 'blur' || e.type === 'pointercancel' || e.type === 'touchcancel') {
        pendingSelection.current = null;
        pendingFrameSelect.current = null;
      }
      if (e.type === 'mouseup' || e.type === 'touchend') {
        const pendingF = pendingFrameSelect.current;
        pendingFrameSelect.current = null;
        const pending = pendingSelection.current;
        pendingSelection.current = null;
        const point = 'changedTouches' in e ? e.changedTouches[0] : e as MouseEvent;
        if (pendingF && point && !pendingF.moved && Math.hypot(point.clientX - pendingF.x, point.clientY - pendingF.y) <= 6) {
          const z = Math.max(0.05, appliedVisualZoomRef.current || committedZoomRef.current || 1);
          onSelectFrameRef.current?.(pendingF.frameId, {
            x: (point.clientX - pendingF.rect.left) / z,
            y: (point.clientY - pendingF.rect.top) / z,
          });
          return;
        }
        if (pending && point && !pending.moved && Math.hypot(point.clientX - pending.x, point.clientY - pending.y) <= 6) {
          if (pending.target && canvas.getObjects().includes(pending.target)) canvas.setActiveObject(pending.target);
          else if (!pending.target) canvas.discardActiveObject();
          canvas.requestRenderAll();
        }
      }

      // If Fabric was mid-drag or mid-transform when cursor exited canvas bounds, safely finish it
      if ((canvas as any)._currentTransform) {
        try {
          if (typeof (canvas as any)._onMouseUp === 'function') {
            (canvas as any)._onMouseUp(e);
          }
        } catch (err) {
          (canvas as any)._currentTransform = null;
        }
        canvas.renderAll();
      }
    };

    window.addEventListener('mouseup', handleGlobalRelease, { passive: true });
    window.addEventListener('touchend', handleGlobalRelease, { passive: true });
    window.addEventListener('touchcancel', handleGlobalRelease, { passive: true });
    window.addEventListener('pointerup', handleGlobalRelease, { passive: true });
    window.addEventListener('pointercancel', handleGlobalRelease, { passive: true });
    window.addEventListener('blur', handleGlobalRelease);

    return () => {
      window.removeEventListener('mouseup', handleGlobalRelease);
      window.removeEventListener('touchend', handleGlobalRelease);
      window.removeEventListener('touchcancel', handleGlobalRelease);
      window.removeEventListener('pointerup', handleGlobalRelease);
      window.removeEventListener('pointercancel', handleGlobalRelease);
      window.removeEventListener('blur', handleGlobalRelease);
    };
  }, []);

  // 3. Synchronize Canvas Dimensions and Fabric Zoom synchronously before paint (0 blank white frames)
  useLayoutEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (initialZoomPending.current !== null) {
      if (zoom !== initialZoomPending.current) return;
      initialZoomPending.current = null;
    }

    if (zoomCommitTimerRef.current !== null) {
      window.clearTimeout(zoomCommitTimerRef.current);
      zoomCommitTimerRef.current = null;
    }
    if (interactiveZoomRafRef.current !== null) {
      cancelAnimationFrame(interactiveZoomRafRef.current);
      interactiveZoomRafRef.current = null;
    }
    pendingZoomPointerRef.current = null;

    committedZoomRef.current = zoom;
    liveZoomRef.current = zoom;
    appliedVisualZoomRef.current = zoom;
    if (zoomReadoutRef.current) {
      zoomReadoutRef.current.textContent = `${Math.round(zoom * 100)}%`;
    }

    const MAX_BACKSTORE_EDGE = 3200;
    const cssW = Math.max(1, Math.round(width * zoom));
    const cssH = Math.max(1, Math.round(height * zoom));
    const maxDim = Math.max(1, width, height);
    const dpr = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 768;
    const crispFloorEdge = isNarrow ? 1400 : 2400;
    const desiredBackEdge = Math.min(
      MAX_BACKSTORE_EDGE,
      Math.max(Math.max(cssW, cssH) * dpr, Math.min(maxDim * 2, crispFloorEdge))
    );
    const renderZoom = desiredBackEdge / maxDim;
    const backW = Math.max(1, Math.round(width * renderZoom));
    const backH = Math.max(1, Math.round(height * renderZoom));
    (canvas as any).enableRetinaScaling = false;

    const lowerEl = canvas.lowerCanvasEl;
    const backstoreMatches =
      !!lowerEl &&
      lowerEl.width === backW &&
      lowerEl.height === backH &&
      (canvas as any).width === backW &&
      (canvas as any).height === backH;

    if (!backstoreMatches) {
      if (Math.abs(renderZoom - zoom) < 1e-4) {
        canvas.setDimensions({ width: backW, height: backH });
      } else {
        canvas.setDimensions({ width: backW, height: backH }, { backstoreOnly: true });
        canvas.setDimensions({ width: `${cssW}px`, height: `${cssH}px` }, { cssOnly: true });
      }
    } else {
      canvas.setDimensions({ width: `${cssW}px`, height: `${cssH}px` }, { cssOnly: true });
    }

    if (canvas.contextContainer) {
      canvas.contextContainer.imageSmoothingEnabled = true;
      canvas.contextContainer.imageSmoothingQuality = 'high';
    }
    if (canvas.contextTop) {
      canvas.contextTop.imageSmoothingEnabled = true;
      canvas.contextTop.imageSmoothingQuality = 'high';
    }

    if (artboardWrapperRef.current) {
      artboardWrapperRef.current.style.width = `${cssW}px`;
      artboardWrapperRef.current.style.height = `${cssH}px`;
    }
    (canvas as any).__displayZoom = zoom;
    const uiScale = Math.max(1, renderZoom / Math.max(0.05, zoom));
    canvas.setZoom(renderZoom);
    applySelectionControlMetrics(canvas, uiScale);

    const commitAnchor = pendingCommitAnchorRef.current;
    pendingCommitAnchorRef.current = null;
    if (commitAnchor && artboardFrameRef.current && containerRef.current) {
      const container = containerRef.current;
      const frame = artboardFrameRef.current;
      const anchorEl = isMultiFrameRef.current ? frame : (artboardWrapperRef.current || frame);
      const scrollIntact =
        Math.abs(container.scrollLeft - commitAnchor.scrollLeft) < 1.5 &&
        Math.abs(container.scrollTop - commitAnchor.scrollTop) < 1.5;

      panOffsetRef.current = { x: 0, y: 0 };
      frame.style.transformOrigin = '0 0';
      frame.style.transform = 'translate3d(0px, 0px, 0)';

      if (scrollIntact && anchorEl) {
        const nat = anchorEl.getBoundingClientRect();
        const dx = commitAnchor.left - nat.left;
        const dy = commitAnchor.top - nat.top;
        const oldL = container.scrollLeft;
        const oldT = container.scrollTop;
        container.scrollLeft = oldL - dx;
        container.scrollTop = oldT - dy;
        const appliedScrollDx = oldL - container.scrollLeft;
        const appliedScrollDy = oldT - container.scrollTop;
        const remX = dx - appliedScrollDx;
        const remY = dy - appliedScrollDy;
        panOffsetRef.current = { x: remX, y: remY };
        frame.style.transform = `translate3d(${remX}px, ${remY}px, 0)`;
      }
    } else {
      applyFrameTransform();
    }

    canvas.calcOffset();
    canvas.renderAll();
  }, [width, height, zoom, applyFrameTransform]);

  // 4. Update Canvas Background Color
  useLayoutEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    canvas.setBackgroundColor(backgroundColor || '#FFFFFF', () => {
      canvas.renderAll();
    });
  }, [backgroundColor]);

  const onSelectFrameRef = useRef(onSelectFrame);
  onSelectFrameRef.current = onSelectFrame;
  const onMoveFrameRef = useRef(onMoveFrame);
  onMoveFrameRef.current = onMoveFrame;
  const displayedFramesRef = useRef(displayedFrames);
  displayedFramesRef.current = displayedFrames;

  // 5. Smooth Pointer-Centered Mouse Wheel Zoom (60/120fps GPU transform + debounced crisp commit)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('button, input, textarea, select, #floating-object-hud, #floating-zoom-pill, #floating-figma-dock, #floating-frames-bar')) return;
      if (!e.deltaY) return;
      if (!artboardFrameRef.current || !fabricCanvasRef.current) return;
      e.preventDefault();
      const curZoom = liveZoomRef.current || committedZoomRef.current || 1;
      const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
      const clampedDelta = Math.max(-120, Math.min(120, delta));
      const factor = Math.exp(-clampedDelta * WHEEL_ZOOM_SENSITIVITY);
      const next = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, +(curZoom * factor).toFixed(3)));
      scheduleInteractiveZoom(next, { x: e.clientX, y: e.clientY });
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [scheduleInteractiveZoom]);

  // Keep Fabric pointer offsets synced whenever mobile docks or sidebars resize the canvas viewport
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      fabricCanvasRef.current?.calcOffset();
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [fabricCanvasRef]);

  // 6. Keyboard Shortcuts
  // Undo/redo/duplicate/delete live in EditorLayout's global handler — handling
  // them here as well made every Ctrl+Z undo two steps and Ctrl+D duplicate twice.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) {
        return;
      }

      if (e.isComposing) return;
      const key = shortcutKey(e);
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          zoomByStep(1);
        } else if (e.key === '-') {
          e.preventDefault();
          zoomByStep(-1);
        } else if (e.key === '0') {
          e.preventDefault();
          zoomToActualSize();
        }
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        if (key === 'h') onPanModeChange?.(true);
        if (key === 'v') onPanModeChange?.(false);
      }
      if (e.code === 'Space' && target.tagName !== 'BUTTON') {
        e.preventDefault();
        if (!isSpacePressed) setIsSpacePressed(true);
      }
      if ((e.ctrlKey || e.metaKey) && key === 's') {
        e.preventDefault();
        onSave();
      }
      if ((e.ctrlKey || e.metaKey) && key === 'a') {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        const objects = canvas.getObjects().filter((obj:any) => obj.visible !== false&&obj.selectable!==false&&!obj.locked);
        if (objects.length === 0) return;
        e.preventDefault();
        const selection = new fabric.ActiveSelection(objects, { canvas });
        canvas.setActiveObject(selection);
        canvas.requestRenderAll();
      }
      if (e.key.startsWith('Arrow') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const canvas = fabricCanvasRef.current;
        const active = canvas?.getActiveObject();
        if (!canvas || !active) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowLeft'&&!active.lockMovementX) active.left = (active.left || 0) - step;
        else if (e.key === 'ArrowRight'&&!active.lockMovementX) active.left = (active.left || 0) + step;
        else if (e.key === 'ArrowUp'&&!active.lockMovementY) active.top = (active.top || 0) - step;
        else if (e.key === 'ArrowDown'&&!active.lockMovementY) active.top = (active.top || 0) + step;
        active.setCoords();
        canvas.requestRenderAll();
        nudgedRef.current = true;
      }
      if (e.key === 'Escape') {
        const canvas = fabricCanvasRef.current;
        if (canvas && canvas.getActiveObject()) {
          canvas.discardActiveObject();
          canvas.requestRenderAll();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
      }
      if (e.key.startsWith('Arrow') && nudgedRef.current) {
        nudgedRef.current = false;
        onRecordHistory();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isSpacePressed, onSave, onRecordHistory, onPanModeChange, zoomByStep, zoomToActualSize]);

  // 7. Touch Pinch-to-Zoom & Touch Pan
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement).closest('button, input, textarea, select, [data-frame-header]')) return;
      if (e.touches.length === 2) {
        pendingSelection.current = null;
        pendingFrameSelect.current = null;
        e.preventDefault();
        e.stopPropagation();
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const dist = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY);
        beginViewportPan();
        initialPinchDistRef.current = dist;
        initialZoomRef.current = liveZoomRef.current || (fabricCanvasRef.current as any)?.__displayZoom || zoom;

        const midX = (touch1.clientX + touch2.clientX) / 2;
        const midY = (touch1.clientY + touch2.clientY) / 2;
        touchPanStartRef.current = {
          x: midX,
          y: midY,
          scrollLeft: container.scrollLeft,
          scrollTop: container.scrollTop
        };
      } else if (e.touches.length === 1) {
        const inactiveEl = (e.target as HTMLElement).closest('[data-inactive-frame-id]') as HTMLElement | null;
        if (inactiveEl && !isPanMode && !isSpacePressed) {
          pendingFrameSelect.current = {
            frameId: inactiveEl.dataset.inactiveFrameId!,
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
            rect: inactiveEl.getBoundingClientRect(),
            moved: false,
          };
        }
        const canvas = fabricCanvasRef.current;
        const target = inactiveEl ? null : canvas?.findTarget(e, false);
        if (!inactiveEl && !isPanMode && !isSpacePressed && target && target === canvas?.getActiveObject()) {
          if (zoomCommitTimerRef.current !== null || Math.abs((appliedVisualZoomRef.current || committedZoomRef.current) - committedZoomRef.current) > 1e-4) {
            commitInteractiveZoomRef.current();
          }
          return;
        }
        if (!inactiveEl && !isPanMode && !isSpacePressed) pendingSelection.current = { target: target || null, x: e.touches[0].clientX, y: e.touches[0].clientY, moved: false };
        e.preventDefault();
        e.stopPropagation();
        const touch = e.touches[0];
        beginViewportPan();
        touchPanStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          scrollLeft: container.scrollLeft,
          scrollTop: container.scrollTop
        };
        touchPanning.current = true;
        setIsPanning(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && initialPinchDistRef.current !== null) {
        e.preventDefault();
        e.stopPropagation();
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const dist = Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY);
        const scale = dist / initialPinchDistRef.current;
        const newZoom = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, +(initialZoomRef.current * scale).toFixed(3)));
        const midX = (touch1.clientX + touch2.clientX) / 2;
        const midY = (touch1.clientY + touch2.clientY) / 2;
        pendingZoom.current = { zoom: newZoom, pointer: { x: midX, y: midY } };

        const dx = midX - touchPanStartRef.current.x;
        const dy = midY - touchPanStartRef.current.y;
        moveViewport(touchPanStartRef.current.scrollLeft, touchPanStartRef.current.scrollTop, dx, dy);
      } else if (e.touches.length === 1 && touchPanning.current) {
        e.preventDefault();
        e.stopPropagation();
        const touch = e.touches[0];
        const dx = touch.clientX - touchPanStartRef.current.x;
        const dy = touch.clientY - touchPanStartRef.current.y;
        moveViewport(touchPanStartRef.current.scrollLeft, touchPanStartRef.current.scrollTop, dx, dy);
      }
    };

    const handleTouchEnd = () => {
      flushViewportRef.current();
      const wasPanning = isInteractingPanRef.current;
      isInteractingPanRef.current = false;
      initialPinchDistRef.current = null;
      touchPanning.current = false;
      setIsPanning(false);
      if (
        wasPanning &&
        zoomCommitTimerRef.current === null &&
        Math.abs((appliedVisualZoomRef.current || committedZoomRef.current) - committedZoomRef.current) > 1e-4
      ) {
        zoomCommitTimerRef.current = window.setTimeout(() => commitInteractiveZoomRef.current(), 95);
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: false, capture: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
    container.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart, true);
      container.removeEventListener('touchmove', handleTouchMove, true);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [isPanMode, isSpacePressed, setZoom]);

  // Panning must never hit-test or transform artwork underneath the hand.
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const pan = !!(isPanMode || isSpacePressed);
    canvas.skipTargetFind = pan;
    canvas.selection = !pan;
    canvas.defaultCursor = pan ? 'var(--ut-cursor-grab, grab)' : 'var(--ut-cursor-default, default)';
    canvas.hoverCursor = pan ? 'var(--ut-cursor-grab, grab)' : 'var(--ut-cursor-move, move)';
  }, [isPanMode, isSpacePressed]);

  // 8. Mouse Pan dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, input, select, textarea, [data-frame-header]')) return;
    const inactiveEl = (e.target as HTMLElement).closest('[data-inactive-frame-id]') as HTMLElement | null;
    if (inactiveEl && e.button === 0 && !isPanMode && !isSpacePressed) {
      pendingFrameSelect.current = {
        frameId: inactiveEl.dataset.inactiveFrameId!,
        x: e.clientX,
        y: e.clientY,
        rect: inactiveEl.getBoundingClientRect(),
        moved: false,
      };
      e.preventDefault();
      e.stopPropagation();
      setIsPanning(true);
      if (containerRef.current) {
        beginViewportPan();
        panStartRef.current = {
          x: e.clientX,
          y: e.clientY,
          scrollLeft: containerRef.current.scrollLeft,
          scrollTop: containerRef.current.scrollTop
        };
      }
      return;
    }

    const canvas = fabricCanvasRef.current;
    const target = canvas?.findTarget(e.nativeEvent, false);
    if (isPanMode || isSpacePressed || e.button === 1 || (e.button === 0 && (!target || target !== canvas?.getActiveObject()))) {
      e.preventDefault();
      e.stopPropagation();
      if (e.button === 0 && !isPanMode && !isSpacePressed) pendingSelection.current = { target: target || null, x: e.clientX, y: e.clientY, moved: false };
      setIsPanning(true);
      if (containerRef.current) {
        beginViewportPan();
        panStartRef.current = {
          x: e.clientX,
          y: e.clientY,
          scrollLeft: containerRef.current.scrollLeft,
          scrollTop: containerRef.current.scrollTop
        };
      }
    } else if (zoomCommitTimerRef.current !== null || Math.abs((appliedVisualZoomRef.current || committedZoomRef.current) - committedZoomRef.current) > 1e-4) {
      commitInteractiveZoomRef.current();
    }
  };

  const handleWindowMouseMove = useCallback((e: MouseEvent) => {
    if (!containerRef.current) return;
    e.preventDefault();
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    moveViewport(panStartRef.current.scrollLeft, panStartRef.current.scrollTop, dx, dy);
  }, [moveViewport]);

  // Keep panning responsive even when the pointer leaves the clipped viewport.
  // The global release handler ends the gesture, which lets this effect clean up.
  useEffect(() => {
    if (!isPanning) return;
    window.addEventListener('mousemove', handleWindowMouseMove, true);
    return () => window.removeEventListener('mousemove', handleWindowMouseMove, true);
  }, [isPanning, handleWindowMouseMove]);

  // Frame Header Dragging (move artboard anywhere on the infinite pasteboard)
  const startFrameHeaderDrag = (e: React.PointerEvent<HTMLDivElement>, frame: CanvasPage) => {
    if (e.button !== 0 || editingFrameId === frame.id) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.preventDefault();
    e.stopPropagation();
    if (zoomCommitTimerRef.current !== null || Math.abs((appliedVisualZoomRef.current || committedZoomRef.current) - committedZoomRef.current) > 1e-4) {
      commitInteractiveZoomRef.current();
    }
    const pointerId = e.pointerId;
    frameDragRef.current = {
      id: frame.id,
      pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: frame.x,
      origY: frame.y,
      width: frame.width,
      height: frame.height,
      moved: false,
      curX: frame.x,
      curY: frame.y,
    };

    const onMove = (ev: PointerEvent) => {
      const d = frameDragRef.current;
      if (!d || ev.pointerId !== d.pointerId) return;
      const dxPx = ev.clientX - d.startX;
      const dyPx = ev.clientY - d.startY;
      if (!d.moved && Math.hypot(dxPx, dyPx) <= 4) return;
      d.moved = true;
      const z = Math.max(0.05, liveZoomRef.current || 1);
      const rawX = Math.round(d.origX + dxPx / z);
      const rawY = Math.round(d.origY + dyPx / z);
      const snapped = ev.altKey
        ? { x: rawX, y: rawY, guideX: null, guideY: null }
        : snapFramePosition(d.id, rawX, rawY, d.width, d.height, displayedFramesRef.current, Math.max(8, 10 / z));
      d.curX = snapped.x;
      d.curY = snapped.y;
      setDragFrameState({ id: d.id, x: snapped.x, y: snapped.y, guideX: snapped.guideX, guideY: snapped.guideY });
    };

    const finishDrag = (ev: PointerEvent | FocusEvent) => {
      if ('pointerId' in ev && frameDragRef.current && ev.pointerId !== frameDragRef.current.pointerId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      window.removeEventListener('blur', finishDrag);
      const d = frameDragRef.current;
      frameDragRef.current = null;
      setDragFrameState(null);
      if (d) {
        if (d.moved && (d.curX !== d.origX || d.curY !== d.origY)) {
          onMoveFrameRef.current?.(d.id, d.curX, d.curY);
        } else if (!d.moved) {
          onSelectFrameRef.current?.(d.id);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    window.addEventListener('blur', finishDrag);
  };

  // Fit to screen helper (fits all frames in multi-frame mode, or active frame in single mode)
  const fitToScreen = useCallback(() => {
    if (!containerRef.current) return;
    if (zoomCommitTimerRef.current !== null) {
      window.clearTimeout(zoomCommitTimerRef.current);
      zoomCommitTimerRef.current = null;
    }
    if (interactiveZoomRafRef.current !== null) {
      cancelAnimationFrame(interactiveZoomRafRef.current);
      interactiveZoomRafRef.current = null;
    }
    pendingZoomPointerRef.current = null;
    pendingCommitAnchorRef.current = null;
    flushViewport();
    panOffsetRef.current = { x: 0, y: 0 };
    const cWidth = Math.max(40, containerRef.current.clientWidth - (isMultiFrame ? 110 : 40));
    const cHeight = Math.max(40, containerRef.current.clientHeight - (isMultiFrame ? 185 : 80));
    const targetW = isMultiFrame ? boardBounds.width : width;
    const targetH = isMultiFrame ? boardBounds.height : height;
    const scaleX = cWidth / Math.max(1, targetW);
    const scaleY = cHeight / Math.max(1, targetH);
    const autoZoom = Math.min(scaleX, scaleY, 0.92);
    const nextZ = Math.max(MIN_CANVAS_ZOOM, Math.min(+autoZoom.toFixed(2), 1));
    liveZoomRef.current = nextZ;
    appliedVisualZoomRef.current = nextZ;
    applyFrameTransform();
    setZoom(nextZ);
    containerRef.current.scrollLeft = 0;
    containerRef.current.scrollTop = 0;
  }, [width, height, isMultiFrame, boardBounds.width, boardBounds.height, setZoom, flushViewport, applyFrameTransform]);

  // Execute external viewport commands (Fit all frames / Focus specific frame)
  useEffect(() => {
    if (!viewportCommand || !containerRef.current) return;
    const container = containerRef.current;
    flushViewport();
    panOffsetRef.current = { x: 0, y: 0 };
    if (artboardFrameRef.current) artboardFrameRef.current.style.transform = 'translate3d(0, 0, 0)';
    const cWidth = Math.max(40, container.clientWidth - 110);
    const cHeight = Math.max(40, container.clientHeight - 185);

    if (viewportCommand.type === 'fit-all') {
      const b = computeBoardBounds(displayedFramesRef.current);
      const nextZ = Math.max(0.05, Math.min(0.92, +Math.min(cWidth / Math.max(1, b.width), cHeight / Math.max(1, b.height)).toFixed(2)));
      setZoom(nextZ);
      requestAnimationFrame(() => {
        container.scrollLeft = 0;
        container.scrollTop = 0;
      });
      return;
    }

    if (viewportCommand.type === 'focus-frame' && viewportCommand.frameId) {
      const targetFrame = displayedFramesRef.current.find((f) => f.id === viewportCommand.frameId);
      if (!targetFrame) return;
      const b = computeBoardBounds(displayedFramesRef.current);
      const nextZ = Math.max(0.1, Math.min(1, +Math.min(cWidth / Math.max(1, targetFrame.width), cHeight / Math.max(1, targetFrame.height)).toFixed(2)));
      setZoom(nextZ);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const padLeft = 48;
          const padTop = 96;
          const fx = padLeft + (targetFrame.x - b.minX) * nextZ;
          const fy = padTop + (targetFrame.y - b.minY) * nextZ;
          container.scrollLeft = Math.max(0, fx + (targetFrame.width * nextZ - container.clientWidth) / 2);
          container.scrollTop = Math.max(0, fy + (targetFrame.height * nextZ - container.clientHeight) / 2);
        });
      });
    }
  }, [viewportCommand, setZoom]);

  // Focus the selected image after inspector panels close, without moving artwork.
  useEffect(() => {
    let first=0, second=0;
    const focus = () => {
      cancelAnimationFrame(first); cancelAnimationFrame(second);
      const canvas=fabricCanvasRef.current, container=containerRef.current, active=canvas?.getActiveObject();
      if(!canvas || !container || active?.type!=='image') return;
      flushViewport(); panOffsetRef.current={x:0,y:0};
      if(artboardFrameRef.current)artboardFrameRef.current.style.transform='translate3d(0,0,0)';
      const box=active.getBoundingRect(true,true);
      const desiredZoom=Math.max(.1,Math.min(2.5,(container.clientWidth-64)/Math.max(1,box.width),(container.clientHeight-104)/Math.max(1,box.height)));
      setZoom(desiredZoom);
      let attempts=0;
      const waitForZoom=()=>{
        if(fabricCanvasRef.current!==canvas)return;
        const currentDisplayZoom = (canvas as any).__displayZoom ?? canvas.getZoom();
        if(Math.abs(currentDisplayZoom-desiredZoom)>.00001 && attempts++<30){first=requestAnimationFrame(waitForZoom);return;}
        second=requestAnimationFrame(()=>{
        if(fabricCanvasRef.current!==canvas || canvas.getActiveObject()!==active || !canvas.upperCanvasEl)return;
        const rect=canvas.upperCanvasEl.getBoundingClientRect(), outer=container.getBoundingClientRect();
        const sx=rect.width/Math.max(1,canvas.getWidth()), sy=rect.height/Math.max(1,canvas.getHeight());
        const centerRaw=fabric.util.transformPoint(active.getCenterPoint(),canvas.viewportTransform!);
        const center={x:centerRaw.x*sx,y:centerRaw.y*sy};
        const dx=outer.left+outer.width/2-rect.left-center.x,dy=outer.top+outer.height/2-rect.top-center.y;
        const oldX=container.scrollLeft,oldY=container.scrollTop;
        container.scrollLeft-=dx;container.scrollTop-=dy;
        const x=dx+container.scrollLeft-oldX,y=dy+container.scrollTop-oldY;
        panOffsetRef.current={x,y};
        if(artboardFrameRef.current)artboardFrameRef.current.style.transform=`translate3d(${x}px,${y}px,0)`;
        window.dispatchEvent(new Event('scroll'));
      });};
      first=requestAnimationFrame(waitForZoom);
    };
    window.addEventListener('designcraft:focus-crop-image',focus);
    return()=>{window.removeEventListener('designcraft:focus-crop-image',focus);cancelAnimationFrame(first);cancelAnimationFrame(second);};
  },[setZoom]);

  // Quick Action Handlers
  const handleQuickAlignCenter = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active) {
      // Center in DESIGN space (canvas.getCenter() returns zoomed viewport units)
      active.setPositionByOrigin(new fabric.Point(width / 2, height / 2), 'center', 'center');
      active.setCoords();
      canvas.renderAll();
      onRecordHistory();
    }
  };

  const handleQuickBringForward = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active) {
      canvas.bringForward(active);
      canvas.renderAll();
      onLayersUpdate();
      onRecordHistory();
    }
  };

  const handleQuickSendBackward = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active) {
      canvas.sendBackwards(active);
      canvas.renderAll();
      onLayersUpdate();
      onRecordHistory();
    }
  };

  const handleQuickToggleLock = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active) return;
    const next = !active.lockMovementX;
    active.set({
      locked: next,
      lockMovementX: next,
      lockMovementY: next,
      lockRotation: next,
      lockScalingX: next,
      lockScalingY: next
    });
    canvas.renderAll();
    setIsLocked(next);
    onLayersUpdate();
    onRecordHistory();
  };

  const minZoom = MIN_CANVAS_ZOOM;
  const activeFrameObj = isMultiFrame
    ? displayedFrames.find((f) => f.id === activeFrameId) || displayedFrames[0]
    : undefined;
  const stageW = isMultiFrame ? Math.max(1, Math.round(boardBounds.width * zoom)) : undefined;
  const stageH = isMultiFrame ? Math.max(1, Math.round(boardBounds.height * zoom)) : undefined;
  const activeFx = isMultiFrame && activeFrameObj ? Math.round((activeFrameObj.x - boardBounds.minX) * zoom) : 0;
  const activeFy = isMultiFrame && activeFrameObj ? Math.round((activeFrameObj.y - boardBounds.minY) * zoom) : 0;

  const commitFrameTitle = (frameId: string) => {
    const trimmed = editingFrameTitle.trim();
    if (trimmed) onRenameFrame?.(frameId, trimmed);
    setEditingFrameId(null);
  };

  const renderFrameHeader = (frame: CanvasPage, isActive: boolean, leftPx: number, topPx: number, widthPx: number) => {
    const isEditing = editingFrameId === frame.id;
    const headerH = isActive ? 20 : 18;
    const headerGap = 3;
    const collidesAbove = displayedFrames.some((other) => {
      if (other.id === frame.id) return false;
      const oLeft = Math.round((other.x - boardBounds.minX) * zoom);
      const oTop = Math.round((other.y - boardBounds.minY) * zoom);
      const oRight = oLeft + Math.max(1, Math.round(other.width * zoom));
      const oBottom = oTop + Math.max(1, Math.round(other.height * zoom));
      const hOverlap = oLeft < leftPx + widthPx && oRight > leftPx;
      const vOverlap = oBottom > topPx - headerH - headerGap - 2 && oTop < topPx;
      return hOverlap && vOverlap;
    });
    const insideTop = topPx + 4;
    const outsideTop = topPx - (headerH + headerGap);
    const maxW = collidesAbove ? Math.max(36, widthPx - 8) : Math.max(40, widthPx);
    const showDimsInline = widthPx >= 260;
    const showActiveActions = isActive && widthPx >= 95;

    return (
      <div
        key={`header-${frame.id}`}
        data-frame-header={frame.id}
        data-header-inside={collidesAbove ? 'true' : undefined}
        onPointerDown={(e) => startFrameHeaderDrag(e, frame)}
        style={{
          position: 'absolute',
          left: `${collidesAbove ? leftPx + 4 : leftPx}px`,
          top: `${collidesAbove ? insideTop : outsideTop}px`,
          maxWidth: `${maxW}px`,
        }}
        className={`dc-frame-header group flex items-center gap-1 rounded text-[10px] font-medium select-none z-20 cursor-grab active:cursor-grabbing overflow-hidden transition-colors ${
          collidesAbove
            ? 'h-[18px] px-1.5 backdrop-blur-md shadow-sm'
            : isActive
              ? 'h-5 px-1.5 shadow-sm'
              : 'h-[18px] px-1'
        } ${
          isActive
            ? 'is-active-frame-header text-[#85ccac] bg-[#172821]/90 border border-[#438c6f]/45'
            : collidesAbove
              ? 'text-slate-200 bg-[#262626]/85 border border-white/15'
              : 'text-slate-400 hover:text-slate-100 bg-transparent border border-transparent hover:bg-[#2a2a2a]/80'
        }`}
        title={`${frame.title} (${formatCanvasDimension(frame.width)}×${formatCanvasDimension(frame.height)}) — ${
          lang === 'ar' ? 'اسحب لتحريك اللوحة، انقر للتحديد، انقر مرتين لإعادة التسمية' : 'Drag to move frame, click to select, double-click to rename'
        }`}
      >
        <span className="font-mono text-[9px] opacity-60 shrink-0">#</span>
        {isEditing ? (
          <input
            type="text"
            autoFocus
            value={editingFrameTitle}
            onChange={(e) => setEditingFrameTitle(e.target.value)}
            onBlur={() => commitFrameTitle(frame.id)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') commitFrameTitle(frame.id);
              if (e.key === 'Escape') setEditingFrameId(null);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-[#1e1e1e] text-white border border-[#438c6f] rounded px-1 py-0 text-[10px] min-w-0 flex-1 outline-none"
          />
        ) : (
          <span
            dir="auto"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setEditingFrameId(frame.id);
              setEditingFrameTitle(frame.title);
            }}
            className="truncate min-w-0 flex-1 leading-none py-0.5"
          >
            {frame.title}
          </span>
        )}
        {(isActive || showDimsInline) && (
          <span
            data-testid={isActive ? 'canvas-size-label' : undefined}
            className={
              showDimsInline
                ? 'text-[9px] font-mono opacity-60 whitespace-nowrap shrink-0'
                : 'sr-only'
            }
          >
            <bdi dir="ltr">{formatCanvasDimension(frame.width)}×{formatCanvasDimension(frame.height)}</bdi>
          </span>
        )}
        <div
          className={`flex items-center gap-0.5 shrink-0 ${
            showActiveActions
              ? 'opacity-90'
              : widthPx >= 150
                ? 'w-0 overflow-hidden opacity-0 group-hover:w-auto group-hover:opacity-100 transition-opacity'
                : 'hidden'
          }`}
        >
          {onFocusFrame && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); onFocusFrame(frame.id); }}
              title={lang === 'ar' ? 'التركيز على هذه اللوحة' : 'Focus this frame'}
              aria-label={lang === 'ar' ? 'التركيز على هذه اللوحة' : 'Focus this frame'}
              className="p-0.5 rounded hover:bg-white/15 text-current opacity-75 hover:opacity-100"
            >
              <Focus className="w-2.5 h-2.5" />
            </button>
          )}
          {onDuplicateFrame && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); onDuplicateFrame(frame.id); }}
              title={lang === 'ar' ? 'تكرار اللوحة' : 'Duplicate frame'}
              aria-label={lang === 'ar' ? 'تكرار اللوحة' : 'Duplicate frame'}
              className="p-0.5 rounded hover:bg-white/15 text-current opacity-75 hover:opacity-100"
            >
              <Copy className="w-2.5 h-2.5" />
            </button>
          )}
          {onDeleteFrame && displayedFrames.length > 1 && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); onDeleteFrame(frame.id); }}
              title={lang === 'ar' ? 'حذف اللوحة' : 'Delete frame'}
              aria-label={lang === 'ar' ? 'حذف اللوحة' : 'Delete frame'}
              className="p-0.5 rounded hover:bg-rose-500/80 hover:text-white text-current opacity-75 hover:opacity-100"
            >
              <Trash2 className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div id="canvas-workspace" className="relative flex-1 min-w-0 h-full overflow-hidden">
      {topToolbar}
    <div
      ref={containerRef}
      id="canvas-area-container"
      data-testid="infinite-canvas-workspace"
      data-infinite-canvas="true"
      title={lang === 'ar'
        ? 'H لتحريك اللوحة، V للتحديد، ومسافة مع السحب للتحريك مؤقتًا. عجلة الماوس للتكبير الدقيق حول المؤشر؛ اسحب المساحة الفارغة للتنقل بلا حدود؛ Alt لتجاهل الالتقاط.'
        : 'H: pan, V: select, Space + drag: temporary pan. Wheel: smooth zoom around the pointer; drag empty space to explore the unbounded workspace; Alt: bypass snapping.'}
      onMouseDownCapture={handleMouseDown}
      className={`dc-canvas-workspace flex-1 h-full overflow-auto bg-[#1e1e1e] flex items-start justify-start ${
        isMultiFrame ? 'p-10 pt-24 sm:p-12 sm:pt-24 pb-28 md:pb-20' : 'p-3 sm:p-8 pb-20 md:pb-8'
      } relative select-none ${
        isPanMode || isSpacePressed || isPanning ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
      style={{
        backgroundImage: showGrid
          ? 'radial-gradient(rgba(128, 128, 128, 0.25) 1px, transparent 1px)'
          : 'none',
        backgroundSize: '20px 20px',
        overscrollBehavior: 'contain',
        touchAction: 'none'
      }}
    >
      {/* Artboard Frame & Canvas Container (keeps artboardWrapperRef as a direct child of artboardFrameRef) */}
      <div
        ref={artboardFrameRef}
        className={isMultiFrame ? 'm-auto shrink-0 relative' : 'm-auto shrink-0 flex flex-col items-center justify-center'}
        style={isMultiFrame ? { willChange: 'transform', width: `${stageW}px`, height: `${stageH}px` } : { willChange: 'transform' }}
      >
        {!isMultiFrame && (
          <div data-testid="canvas-size-label" className="text-[10px] font-mono text-slate-400 mb-1 tracking-wider whitespace-nowrap">
            {t.caCanvasLabel} <bdi dir="ltr">({formatCanvasDimension(width)} × {formatCanvasDimension(height)} px)</bdi>
          </div>
        )}

        {isMultiFrame && displayedFrames.map((frame) => {
          const isActive = frame.id === activeFrameObj?.id;
          const fx = Math.round((frame.x - boardBounds.minX) * zoom);
          const fy = Math.round((frame.y - boardBounds.minY) * zoom);
          const fw = Math.max(1, Math.round(frame.width * zoom));
          const fh = Math.max(1, Math.round(frame.height * zoom));
          if (isActive) {
            return renderFrameHeader(frame, true, fx, fy, fw);
          }
          const previewSrc = framePreviews?.[frame.id] || frame.thumbnail;
          const frameBg = (frame.canvasData?.background as string) || '#FFFFFF';
          return (
            <React.Fragment key={frame.id}>
              {renderFrameHeader(frame, false, fx, fy, fw)}
              <div
                data-inactive-frame-id={frame.id}
                style={{
                  position: 'absolute',
                  left: `${fx}px`,
                  top: `${fy}px`,
                  width: `${fw}px`,
                  height: `${fh}px`,
                  backgroundColor: frameBg,
                }}
                className={`dc-inactive-frame rounded-md overflow-hidden shadow-[0_18px_40px_-15px_rgba(0,0,0,0.65)] ring-1 transition-shadow cursor-pointer ${
                  dropHighlightFrameId === frame.id
                    ? 'ring-2 ring-emerald-400 shadow-[0_0_0_4px_rgba(16,185,129,0.28)]'
                    : 'ring-white/15 hover:ring-[#438c6f]/70'
                }`}
              >
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt={frame.title}
                    draggable={false}
                    decoding="sync"
                    loading="eager"
                    className="w-full h-full object-fill pointer-events-none select-none block"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[11px] font-mono text-slate-400 pointer-events-none select-none opacity-60">
                    {frame.title}
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}

        {isMultiFrame && dragFrameState && dragFrameState.guideX !== null && (
          <div
            aria-hidden="true"
            style={{ left: `${Math.round((dragFrameState.guideX - boardBounds.minX) * zoom)}px` }}
            className="absolute top-0 bottom-0 w-px bg-rose-500/80 pointer-events-none z-30"
          />
        )}
        {isMultiFrame && dragFrameState && dragFrameState.guideY !== null && (
          <div
            aria-hidden="true"
            style={{ top: `${Math.round((dragFrameState.guideY - boardBounds.minY) * zoom)}px` }}
            className="absolute left-0 right-0 h-px bg-rose-500/80 pointer-events-none z-30"
          />
        )}

        <div
          key="active-artboard"
          ref={artboardWrapperRef}
          id="fabric-canvas-artboard-wrapper"
          style={{
            ...(isMultiFrame ? { position: 'absolute', left: `${activeFx}px`, top: `${activeFy}px`, zIndex: 10 } : undefined),
            backgroundColor: backgroundColor || '#FFFFFF',
          }}
          className={`relative shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.15)] rounded-md overflow-hidden transition-shadow touch-none ${
            isMultiFrame ? 'is-multi-active ring-2 ring-[#24795e]' : 'ring-1 ring-black/10'
          }`}
        >
          <canvas ref={canvasRef} />
          {overlays}
        </div>
      </div>

    </div>
      {fabricCanvasRef.current && <CanvasImageCrop canvas={fabricCanvasRef.current} request={cropRequest} onApply={onApplyCrop} onDelete={onDelete}/>}
      {/* Outside the scrolling/transforming viewport: Figma UI3 bottom floating toolbar + zoom pill */}
      <div
        className="dc-figma-bottom-bar"
        style={{ bottom: 'calc(var(--canvas-controls-bottom, 58px) + env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          id="floating-figma-dock"
          role="toolbar"
          aria-label={lang === 'ar' ? 'أدوات الرسم السريعة' : 'Quick canvas tools'}
          className="hidden md:flex items-center gap-0.5 px-1.5 py-1 whitespace-nowrap"
        >
          <button
            type="button"
            onClick={() => onPanModeChange?.(false)}
            aria-pressed={!isPanMode}
            title={lang === 'ar' ? 'أداة التحديد (V)' : 'Move / Select (V)'}
            aria-label={lang === 'ar' ? 'أداة التحديد' : 'Move / Select'}
            className={`dc-dock-btn ${!isPanMode ? 'is-active' : ''}`}
          >
            <MousePointer2 className="w-3.5 h-3.5" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={() => onPanModeChange?.(!isPanMode)}
            aria-pressed={!!isPanMode}
            title={lang === 'ar' ? 'تحريك اللوحة باليد (H)' : 'Hand tool (H)'}
            aria-label={lang === 'ar' ? 'أداة اليد' : 'Hand tool'}
            className={`dc-dock-btn ${isPanMode ? 'is-active' : ''}`}
          >
            <Hand className="w-3.5 h-3.5" strokeWidth={1.85} />
          </button>

          <span className="dc-dock-sep" />

          {onQuickAddFrame && (
            <button
              type="button"
              onClick={onQuickAddFrame}
              title={lang === 'ar' ? 'إضافة لوحة جديدة' : 'New frame'}
              aria-label={lang === 'ar' ? 'إضافة لوحة جديدة' : 'New frame'}
              className="dc-dock-btn"
            >
              <Hash className="w-3.5 h-3.5" strokeWidth={1.85} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onPanModeChange?.(false);
              onQuickAddShape?.();
            }}
            title={lang === 'ar' ? 'إضافة مستطيل سريع' : 'Quick rectangle'}
            aria-label={lang === 'ar' ? 'إضافة مستطيل سريع' : 'Quick rectangle'}
            className="dc-dock-btn"
          >
            <Square className="w-3.5 h-3.5" strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={() => {
              onPanModeChange?.(false);
              onQuickAddText?.();
            }}
            title={lang === 'ar' ? 'إضافة نص سريع (T)' : 'Quick text (T)'}
            aria-label={lang === 'ar' ? 'إضافة نص سريع' : 'Quick text'}
            className="dc-dock-btn"
          >
            <Type className="w-3.5 h-3.5" strokeWidth={1.85} />
          </button>
          {onQuickOpenTab && (
            <>
              <button
                type="button"
                onClick={() => onQuickOpenTab('media')}
                title={lang === 'ar' ? 'فتح مكتبة الوسائط' : 'Quick media'}
                aria-label={lang === 'ar' ? 'فتح مكتبة الوسائط' : 'Quick media'}
                className="dc-dock-btn"
              >
                <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={() => onQuickOpenTab('templates')}
                title={lang === 'ar' ? 'فتح القوالب الجاهزة' : 'Quick templates'}
                aria-label={lang === 'ar' ? 'فتح القوالب الجاهزة' : 'Quick templates'}
                className="dc-dock-btn"
              >
                <LayoutTemplate className="w-3.5 h-3.5" strokeWidth={1.85} />
              </button>
            </>
          )}
        </div>

        <div
          id="floating-zoom-pill"
          role="group"
          aria-label={lang === 'ar' ? 'تكبير وعرض اللوحة' : 'Canvas zoom controls'}
          className="dc-floating-zoom-pill flex items-center gap-0.5 bg-[#181818]/95 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-xl border border-[#383838] shadow-xl text-[11px] max-w-[calc(100%-12px)] whitespace-nowrap backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => zoomByStep(-1)}
            className="w-7 h-7 sm:w-6 sm:h-6 inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition disabled:opacity-35 disabled:cursor-not-allowed"
            title={t.caZoomOut}
            aria-label={t.caZoomOut}
            disabled={zoom <= minZoom}
          >
            <ZoomOut className="w-3 h-3" />
          </button>

          <span
            ref={zoomReadoutRef}
            className="dc-zoom-readout font-mono font-bold text-[#3ea67f] px-0.5 text-[10px] min-w-[34px] text-center select-none"
          >
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={() => zoomByStep(1)}
            className="w-7 h-7 sm:w-6 sm:h-6 inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition disabled:opacity-35 disabled:cursor-not-allowed"
            title={t.caZoomIn}
            aria-label={t.caZoomIn}
            disabled={zoom >= MAX_CANVAS_ZOOM}
          >
            <ZoomIn className="w-3 h-3" />
          </button>

          <div className="dc-dock-sep h-3 w-px bg-white/15 mx-0.5" />

          <button
            type="button"
            onClick={fitToScreen}
            className="h-7 sm:h-6 px-1.5 inline-flex items-center justify-center gap-1 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition text-[10px] font-medium"
            title={t.caFitScreen}
            aria-label={t.caFitScreen}
          >
            <Maximize2 className="w-2.5 h-2.5" />
            <span className="hidden sm:inline">{t.caFitLabel}</span>
          </button>

          <button
            type="button"
            onClick={zoomToActualSize}
            className="h-7 sm:h-6 px-1.5 inline-flex items-center justify-center text-[10px] text-slate-300 hover:text-white hover:bg-white/10 rounded-lg font-mono transition"
            title={t.caActualSize}
          >
            100%
          </button>

          <div className="dc-dock-sep h-3 w-px bg-white/15 mx-0.5" />

          <button
            type="button"
            data-testid="floating-delete-btn"
            onClick={onDelete}
            disabled={!hasSelection || isLocked}
            className="h-7 sm:h-6 px-1.5 inline-flex items-center justify-center gap-1 rounded-lg transition text-[10px] font-semibold text-rose-400 hover:text-white hover:bg-rose-600/85 disabled:text-slate-500 disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
            title={lang === 'ar' ? 'حذف العنصر المحدد (Delete)' : 'Delete selected item (Delete)'}
            aria-label={lang === 'ar' ? 'حذف العنصر المحدد' : 'Delete selected item'}
          >
            <Trash2 className="w-3 h-3" />
            <span className="hidden sm:inline">{lang === 'ar' ? 'حذف' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
