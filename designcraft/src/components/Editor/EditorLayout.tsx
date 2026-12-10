import { normalizeCrop, type CropInsets } from '../../utils/imageCrop';
import { deviceRasterBudget, rasterWithinBudget } from '../../utils/rasterBudget';
import { removeRedundantOriginalImageSources } from '../../utils/imagePreparation';
import { downloadFile } from '../../utils/download';
import { boundedHistory, fittedInitialZoom } from '../../utils/mobilePerformance';
import { clearFormatting, EXTRA_PROPS } from '../../advanced/core/text';
import { shortcutKey } from '../../utils/keyboard';
import {useStudio} from '../../advanced/useStudio';
import { arrange } from '../../advanced/core/arrange';
import { applyResponsiveConstraints } from '../../advanced/core/layout';
import { copyObjectStyle, pasteObjectStyle, type ObjectStyleClipboard } from '../../utils/objectStyleClipboard';
import { exportSelectedObjectsZip } from '../../utils/selectedObjectExport';
import {CartonResizeDialog} from '../../packaging/CartonResizeDialog';
import {resizeCarton} from '../../packaging/resize';
import {cartonGeometry,MM_TO_PX,type CartonSize} from '../../packaging/geometry';
import {cartonArtwork,type ArtworkOptions} from '../../packaging/artwork';
import {createCartonProject} from '../../packaging/project';
import type {PackagingUnit} from '../../packaging/units';
import {CanvasOverlays} from '../../advanced/CanvasOverlays';
import {DEFAULT_PRINT,faces,facePixels} from '../../advanced/core/faces';
import {applyTextFit} from '../../advanced/core/text';
import {resetEmptyText,normalTextFill} from '../../utils/textReset';
import {withoutGuides} from '../../packaging/print';
import {portableProject} from '../../utils/projectFile';
import {withCartonPrecision} from '../../packaging/precision';
import {PackagingPrintDialog} from '../../packaging/PackagingPrintDialog';
import {applyCartonBoundary,isCartonGuide} from '../../packaging/boundary';
import {packagingPrint} from '../../packaging/print';
import {physicalCartonSvg} from "../../packaging/physicalSvg";
import React, { useState, useRef, useCallback, useEffect, useImperativeHandle, useMemo } from 'react';
import './figma-ui3.css';
import { useDcLang } from '../../hooks/useDcLang';
import { fabric } from 'fabric';
import {
  SidebarTabType,
  ActiveObjectProperties,
  ProjectItem,
  CanvasPage,
  GooglePlayAssetType
} from '../../types';
import {
  createInitialFrames,
  nextFrameId,
  nextFrameTitle,
  suggestNextFramePosition,
  tidyFramesLayout,
  FRAME_DEFAULT_GAP,
  findDropTargetFrame,
  buildTemplateCanvasData,
  syncFramesToProject,
  MAX_PROJECT_FRAMES
} from '../../utils/frames';
import {
  fitTextboxObjectToContent,
  fitTextBoxWidthToContent,
} from '../../utils/textBoxBounds';
import {
  renderFramePreviewDataUrl,
  exportAllFramesZip,
  exportAllFramesPdf,
  exportCompositeBoardBlob
} from '../../utils/framesRender';
import { FramesToolbar } from './FramesToolbar';
import {
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { TopBar } from './TopBar';
import type { DesignTabItem } from './DesignTabs';
import { SidebarTabs } from './Sidebar/SidebarTabs';
import { CartonStudioTab } from './Sidebar/CartonStudioTab';
import { TextTab } from './Sidebar/TextTab';
import { ElementsTab } from './Sidebar/ElementsTab';
import { IconsTab } from './Sidebar/IconsTab';
import { ImagesTab } from './Sidebar/ImagesTab';
import { OrnamentsTab } from './Sidebar/OrnamentsTab';
import { MediaTab } from './Sidebar/MediaTab';
import { TemplatesTab } from './Sidebar/TemplatesTab';
import { BackgroundTab } from './Sidebar/BackgroundTab';
import { LayersTab } from './Sidebar/LayersTab';
import { DesignToolsTab } from './Sidebar/DesignToolsTab';
import { PropertiesPanel } from './PropertiesPanel/PropertiesPanel';
import { CanvasArea, CANVAS_ZOOM_STEP, MAX_CANVAS_ZOOM, MIN_CANVAS_ZOOM } from './CanvasArea';
import { ExportModal } from './Modals/ExportModal';
import { PreviewModal } from './Modals/PreviewModal';
import { ShortcutsModal } from './Modals/ShortcutsModal';
import { PexelsSearchModal } from './Modals/PexelsSearchModal';
import { ShapesModal } from './Modals/ShapesModal';
import { IconsModal } from './Modals/IconsModal';
import { ContextMenu, ContextMenuOptions } from './ContextMenu';
import {
  addRectangleToCanvas,
  addCircleToCanvas,
  addTriangleToCanvas,
  addStarToCanvas,
  addLineToCanvas,
  addArrowToCanvas,
  addBadgeToCanvas,
  addHeartToCanvas,
  addTextToCanvas,
  addIconToCanvas,
  addImageToCanvas,
  addSvgShapeToCanvas,
  bringForward,
  sendBackwards,
  bringToFront,
  sendToBack,
  alignObject,
  duplicateActiveObject,
  deleteActiveObject,
  exportCanvasImage,
  exportCanvasBlob,
  exportCanvasSvg,
  exportCanvasPdf,
  applyTextGradient,
  applyTextCurve,
  saveProjectToStorage,
  applyImageClipPathAndEdges,
  applyImageEdgeFade,
  setCanvasPatternBackground,
  setCanvasWallpaperBackground,
  addMobilePhoneMockupToCanvas
} from '../../utils/fabricHelpers';
import { BackgroundPatternItem } from '../../data/patternsCatalog';
import { DesignTemplate, TemplateObjectDef, TEMPLATE_CATALOG } from '../../data/templates';
import {
  exportGooglePlayAssetsZip,
  googlePlayAssetTypeFromTemplateCategory,
  inferGooglePlayAssetType,
  inspectGooglePlayAssets,
  layoutGooglePlayAssetBoard,
  matchesGooglePlayAspectRatio,
  GOOGLE_PLAY_ASSET_GROUPS,
  type GooglePlayAssetFrame,
} from '../../utils/googlePlayAssets';

interface EditorLayoutProps {
  initialProject: ProjectItem;
  onBackToDashboard: () => void;
  onShowToast: (title: string, message?: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  tabs: DesignTabItem[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onProjectUpdated?: (project: ProjectItem) => void;
  onOpenPackagingProject?: (project: ProjectItem) => void;
}

export interface EditorLayoutHandle {
  // Persists the live canvas synchronously; used before switching/closing tabs.
  flushSave: () => ProjectItem | undefined;
  confirmLeave:()=>Promise<boolean>;
}

const FRAME_JSON_PROPS = Array.from(
  new Set([
    ...EXTRA_PROPS,
    'textFitMode', 'textFitHeight', 'textFitMaxSize',
    'id', 'name', 'locked',
    'lockMovementX', 'lockMovementY', 'lockScalingX', 'lockScalingY',
    'selectable', 'evented', 'lockRotation',
    'clipCornerTL', 'clipCornerTR', 'clipCornerBR', 'clipCornerBL',
    'cropTop', 'cropBottom', 'cropLeft', 'cropRight',
    'fadeTop', 'fadeBottom', 'fadeLeft', 'fadeRight', 'fadeRadial',
    'responsiveConstraints', '_originalSrc', 'hasBorders', 'hasControls', 'clipPath',
  ])
);

const Carton3DDialog = React.lazy(() => import('../../packaging/preview3d/Carton3DDialog'));

export const EditorLayout = React.forwardRef<EditorLayoutHandle, EditorLayoutProps>(function EditorLayout({
  initialProject,
  onBackToDashboard,
  onShowToast,
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onProjectUpdated,
  onOpenPackagingProject
}, ref) {
  const { t, lang } = useDcLang();
  const [liveCanvas,setLiveCanvas]=useState<fabric.Canvas|null>(null);
  const [studioSettings,setStudioSettings]=useState(initialProject.studio||DEFAULT_PRINT);
  const [activeFace,setActiveFace]=useState<number|null>(null);
  const [isPackagingOpen,setIsPackagingOpen]=useState(false);
  const [resizeModalUnit,setResizeModalUnit]=useState<PackagingUnit>('mm');
  const [packaging,setPackaging]=useState(initialProject.packaging);
  const packagingRef=useRef(initialProject.packaging);
  const [isPrintOpen,setIsPrintOpen]=useState(false);
  const [isCarton3DOpen,setIsCarton3DOpen]=useState(false);

  // State
  const [projectTitle, setProjectTitle] = useState(initialProject.title);
  const [canvasWidth, setCanvasWidth] = useState(initialProject.width);
  const [canvasHeight, setCanvasHeight] = useState(initialProject.height);
  const [backgroundColor, setBackgroundColor] = useState(
    initialProject.canvasData?.background || '#FFFFFF'
  );
  const [zoom, setZoom] = useState(0.85);
  const [showGrid, setShowGrid] = useState(false);
  const [isPanMode, setIsPanMode] = useState(false);
  const [activeSidebarTab, setActiveSidebarTab] = useState<SidebarTabType | null>(
    initialProject.packaging ? 'carton' : 'media'
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [cropRequest, setCropRequest] = useState(0);
  const [isPropertiesOpen, setIsPropertiesOpen] = useState(
    () => !initialProject.packaging && typeof window !== 'undefined' && window.innerWidth >= 1100
  );
  const [activeProperties, setActiveProperties] = useState<ActiveObjectProperties | null>(null);
  const [layersList, setLayersList] = useState<any[]>([]);

  // Modals
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [isPexelsModalOpen, setIsPexelsModalOpen] = useState(false);
  const [isShapesModalOpen, setIsShapesModalOpen] = useState(false);
  const [shapesModalTab, setShapesModalTab] = useState<'shapes' | 'patterns'>('shapes');
  const [isIconsModalOpen, setIsIconsModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const lastSaveRef = useRef<Promise<boolean>>(Promise.resolve(true));

  // Multi-frame (Figma-style artboards) state — Graphic Studio only
  const isMultiFrameEnabled = !packaging;
  const initialFramesRef = useRef<CanvasPage[]>(createInitialFrames(initialProject));
  const [frames, setFrames] = useState<CanvasPage[]>(() => initialFramesRef.current);
  const framesRef = useRef<CanvasPage[]>(initialFramesRef.current);
  const googlePlayAssetFrames = useMemo<GooglePlayAssetFrame[]>(
    () => frames.map(({ id, title, width, height, googlePlayAssetType }) => ({ id, title, width, height, googlePlayAssetType })),
    [frames],
  );
  const updateFramesState = useCallback((updater: CanvasPage[] | ((prev: CanvasPage[]) => CanvasPage[])) => {
    setFrames((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      framesRef.current = next;
      return next;
    });
  }, []);
  const [activeFrameId, setActiveFrameId] = useState<string>(() => initialFramesRef.current[0]?.id || 'frame-1');
  const activeFrameIdRef = useRef<string>(activeFrameId);
  const [framePreviews, setFramePreviews] = useState<Record<string, string>>({});
  const [dropHighlightFrameId, setDropHighlightFrameId] = useState<string | null>(null);
  const [viewportCommand, setViewportCommand] = useState<{ id: number; type: 'fit-all' | 'focus-frame'; frameId?: string } | null>(null);
  const [previewFrameId, setPreviewFrameId] = useState<string | null>(null);
  const frameHistoriesRef = useRef<Record<string, { stack: string[]; index: number }>>({});

  // Keep background recovery/dirty protection synchronized with active frame and pages.
  const studioProject = useMemo(
    () =>
      syncFramesToProject(
        {
          ...initialProject,
          packaging,
          title: projectTitle,
          width: canvasWidth,
          height: canvasHeight,
          studio: studioSettings,
          canvasData: { background: backgroundColor },
          pages: frames,
        },
        frames,
        activeFrameId
      ),
    [initialProject, packaging, projectTitle, canvasWidth, canvasHeight, studioSettings, backgroundColor, frames, activeFrameId]
  );
  useStudio(liveCanvas, studioProject, activeFrameId);

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<ContextMenuOptions>({
    visible: false,
    x: 0,
    y: 0,
    hasSelection: false,
    hasClipboard: false,
    hasStyleClipboard: false,
  });
  const [hasStyleClipboard, setHasStyleClipboard] = useState(false);
  
  // Custom Clipboards
  const clipboardRef = useRef<fabric.Object | null>(null);
  const styleClipboardRef = useRef<ObjectStyleClipboard | null>(null);

  // Undo / Redo Stacks
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const historyStackRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const isHistoryLockedRef = useRef<boolean>(false);

  // Record History Snapshot
  const recordHistory = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || isHistoryLockedRef.current) return;
    if (packagingRef.current) {
      applyCartonBoundary(canvas, packagingRef.current.size);
      const packagingGuides = canvas.getObjects().filter((object: any) =>
        object.lockMovementX && object.lockMovementY && String(object.id || '').startsWith('packaging-'),
      );
      packagingGuides.forEach((object) => canvas.bringToFront(object));
    }

    const json = withCartonPrecision(() => {
      const serializedCanvas = removeRedundantOriginalImageSources(canvas.toJSON(FRAME_JSON_PROPS));
      return JSON.stringify({
        ...serializedCanvas,
        _cartonSize: packagingRef.current?.size,
        _canvasSize: { width: sizeLiveRef.current.width, height: sizeLiveRef.current.height },
      });
    });
    const newStack = boundedHistory(historyStackRef.current, historyIndexRef.current, json);
    historyStackRef.current = newStack;
    historyIndexRef.current = newStack.length - 1;
    frameHistoriesRef.current[activeFrameIdRef.current] = {
      stack: newStack,
      index: historyIndexRef.current,
    };
    canvas.fire('studio:changed' as any);
  }, []);

  // Update Layers helper
  const updateLayersList = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const objects = canvas.getObjects();
    const seenLayerIds = new Set<string>();
    const list = objects
      .map((obj: any, index: number) => {
        if (!obj.id || seenLayerIds.has(obj.id)) obj.id = `layer-${crypto.randomUUID()}`;
        seenLayerIds.add(obj.id);
        let name = t.layerElement;
        const type = obj.type || 'object';
        if (type === 'textbox' || type === 'i-text' || type === 'text') {
          name = obj.text ? `${t.layerTextWithContent} "${obj.text.substring(0, 12)}..."` : t.layerText;
        } else if (type === 'rect') {
          name = t.layerRect;
        } else if (type === 'circle') {
          name = t.layerCircle;
        } else if (type === 'triangle') {
          name = t.layerTriangle;
        } else if (type === 'image') {
          name = t.layerImage;
        } else if (type === 'group') {
          name = obj.name || t.layerGroup;
        } else if (type === 'path') {
          name = t.layerPath;
        }

        return {
          id: obj.id,
          name: obj.name || name,
          type,
          visible: obj.visible !== false,
          locked: !!(obj.locked || obj.lockMovementX || obj.lockMovementY),
          protected: isCartonGuide(obj),
          rawObject: obj
        };
      })
      .reverse();

    setLayersList(list);
  }, []);

  // Nominal metadata, sheet dimensions and rendering must always move together.
  const applyCartonSize = useCallback((size:CartonSize) => {
    const canvas=fabricCanvasRef.current;
    if(!canvas||!packagingRef.current)return;
    const next={...packagingRef.current,size},g=cartonGeometry(size);
    packagingRef.current=next;setPackaging(next);
    setCanvasWidth(g.width*MM_TO_PX);setCanvasHeight(g.height*MM_TO_PX);
    const displayZ = (canvas as any).__displayZoom || canvas.getZoom() || 1;
    canvas.setDimensions({width:g.width*MM_TO_PX*displayZ,height:g.height*MM_TO_PX*displayZ});
  },[]);

  const handleCartonResize = useCallback(async (size:CartonSize) => {
    const canvas=fabricCanvasRef.current,previous=packagingRef.current;
    if(!canvas||!previous)throw Error('Canvas');
    const backup=withCartonPrecision(()=>canvas.toJSON(EXTRA_PROPS));
    recordHistory();isHistoryLockedRef.current=true;
    try {
      await resizeCarton(canvas,previous.size,size);
      applyCartonSize(size);setActiveProperties(null);updateLayersList();
      const area=document.getElementById('canvas-area-container'),g=cartonGeometry(size);
      if(area)setZoom(fittedInitialZoom(g.width*MM_TO_PX,g.height*MM_TO_PX,Math.max(100,area.clientWidth-64),Math.max(100,area.clientHeight-100)));
      canvas.requestRenderAll();
    } catch(error) {
      await new Promise<void>(resolve=>canvas.loadFromJSON(backup,()=>resolve()));
      applyCartonSize(previous.size);updateLayersList();canvas.requestRenderAll();
      throw error;
    } finally {isHistoryLockedRef.current=false;}
    recordHistory();
  },[applyCartonSize,recordHistory,updateLayersList]);

  const handleFocusCartonFace = useCallback((faceIdx: number) => {
    setActiveFace(faceIdx);
    const canvas = fabricCanvasRef.current;
    const currentPkg = packagingRef.current;
    if (!canvas || !currentPkg) return;
    const allFaces = faces(currentPkg.size);
    const target = allFaces[faceIdx];
    if (!target) return;
    const active = canvas.getActiveObject();
    if (active && !active.lockMovementX && !active.lockMovementY) {
      const fp = facePixels(target);
      const w = active.getScaledWidth();
      const h = active.getScaledHeight();
      if (active.originX === 'center' && active.originY === 'center') {
        active.set({ left: fp.left + fp.width / 2, top: fp.top + fp.height / 2 });
      } else {
        active.set({
          left: fp.left + (fp.width - w) / 2,
          top: fp.top + (fp.height - h) / 2,
        });
      }
      active.setCoords();
      canvas.requestRenderAll();
      recordHistory();
      onShowToast(
        lang === 'ar' ? `تم نقل العنصر إلى وجه: ${target.ar}` : `Moved to ${target.en} face`,
        undefined,
        'info'
      );
    }
  }, [lang, onShowToast, recordHistory]);

  const handleApplyCartonTheme = useCallback((artwork: ArtworkOptions) => {
    const canvas = fabricCanvasRef.current;
    const currentPkg = packagingRef.current;
    if (!canvas || !currentPkg) return;
    const baseProj = createCartonProject(currentPkg.size, projectTitle);
    const artObjs = cartonArtwork(currentPkg.size, artwork);
    const nextData = {
      ...baseProj.canvasData,
      objects: [...artObjs, ...(baseProj.canvasData.objects || [])],
    };
    isHistoryLockedRef.current = true;
    canvas.loadFromJSON(nextData, () => {
      isHistoryLockedRef.current = false;
      applyCartonBoundary(canvas, currentPkg.size);
      canvas.requestRenderAll();
      setActiveProperties(null);
      updateLayersList();
      recordHistory();
      onShowToast(
        lang === 'ar' ? 'تم تطبيق قالب العلبة' : 'Carton theme applied',
        lang === 'ar'
          ? 'توزعت عناصر الهوية على أوجه العلبة مع الحفاظ على خطوط القص والطي.'
          : 'Brand artwork applied across carton faces while keeping locked dielines.',
        'success'
      );
    });
  }, [lang, onShowToast, projectTitle, recordHistory, updateLayersList]);

  // Handle Undo
  const handleUndo = useCallback(() => {
    if (isHistoryLockedRef.current || historyIndexRef.current <= 0) return;

    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    isHistoryLockedRef.current = true;
    historyIndexRef.current -= 1;
    const jsonState = historyStackRef.current[historyIndexRef.current];
    const snapshot = JSON.parse(jsonState);

    if (snapshot._cartonSize) applyCartonSize(snapshot._cartonSize);
    if (snapshot._canvasSize && Number.isFinite(snapshot._canvasSize.width) && Number.isFinite(snapshot._canvasSize.height)) {
      const { width, height } = snapshot._canvasSize;
      sizeLiveRef.current = { ...sizeLiveRef.current, width, height };
      setCanvasWidth(width);
      setCanvasHeight(height);
      canvas.setDimensions({ width: width * zoom, height: height * zoom });
      if (isMultiFrameEnabled) updateFramesState((prev) => prev.map((frame) => frame.id === activeFrameIdRef.current ? { ...frame, width, height } : frame));
    }
    canvas.loadFromJSON(jsonState, () => {
      if (fabricCanvasRef.current !== canvas || !canvas.contextContainer) return;
      canvas.renderAll();
      updateLayersList();
      isHistoryLockedRef.current = false;
      canvas.fire('studio:changed' as any);
      onShowToast(t.elUndoTitle, t.elUndoMsg, 'info');
    });
  }, [updateLayersList, onShowToast, applyCartonSize, updateFramesState, isMultiFrameEnabled, zoom]);

  // Handle Redo
  const handleRedo = useCallback(() => {
    if (isHistoryLockedRef.current || historyIndexRef.current >= historyStackRef.current.length - 1) return;

    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    isHistoryLockedRef.current = true;
    historyIndexRef.current += 1;
    const jsonState = historyStackRef.current[historyIndexRef.current];
    const snapshot = JSON.parse(jsonState);

    if (snapshot._cartonSize) applyCartonSize(snapshot._cartonSize);
    if (snapshot._canvasSize && Number.isFinite(snapshot._canvasSize.width) && Number.isFinite(snapshot._canvasSize.height)) {
      const { width, height } = snapshot._canvasSize;
      sizeLiveRef.current = { ...sizeLiveRef.current, width, height };
      setCanvasWidth(width);
      setCanvasHeight(height);
      canvas.setDimensions({ width: width * zoom, height: height * zoom });
      if (isMultiFrameEnabled) updateFramesState((prev) => prev.map((frame) => frame.id === activeFrameIdRef.current ? { ...frame, width, height } : frame));
    }
    canvas.loadFromJSON(jsonState, () => {
      if (fabricCanvasRef.current !== canvas || !canvas.contextContainer) return;
      canvas.renderAll();
      updateLayersList();
      isHistoryLockedRef.current = false;
      canvas.fire('studio:changed' as any);
      onShowToast(t.elRedoTitle, t.elRedoMsg, 'info');
    });
  }, [updateLayersList, onShowToast, applyCartonSize, updateFramesState, isMultiFrameEnabled, zoom]);

  // Context Menu Handlers
  const handleCopy = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active) return;
    active.clone((cloned: fabric.Object) => {
      clipboardRef.current = cloned;
      onShowToast(t.elCopyTitle, t.elCopyMsg, 'info');
    });
  }, [onShowToast]);

  const handlePaste = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !clipboardRef.current) return;
    
    clipboardRef.current.clone((clonedObj: fabric.Object) => {
      if (fabricCanvasRef.current !== canvas || !canvas.contextContainer) return;
      canvas.discardActiveObject();
      
      clonedObj.set({
        left: (clonedObj.left || 0) + 20,
        top: (clonedObj.top || 0) + 20,
        evented: true,
      });

      if (clonedObj.type === 'activeSelection') {
        clonedObj.canvas = canvas;
        (clonedObj as any).forEachObject((obj: fabric.Object) => {
          canvas.add(obj);
        });
        clonedObj.setCoords();
      } else {
        canvas.add(clonedObj);
      }
      
      clipboardRef.current!.top! += 20;
      clipboardRef.current!.left! += 20;

      canvas.setActiveObject(clonedObj);
      clonedObj.setCoords();
      canvas.requestRenderAll();
      updateLayersList();
      recordHistory();
    });
  }, [updateLayersList, recordHistory]);

  const handleCopyStyle = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    const active = canvas?.getActiveObject() as any;
    if (!canvas || !active) return;
    const source = active.type === 'activeSelection' ? canvas.getActiveObjects()[0] : active;
    if (!source) return;
    try {
      styleClipboardRef.current = copyObjectStyle(source);
      setHasStyleClipboard(true);
      onShowToast(lang === 'ar' ? 'تم نسخ المظهر' : 'Appearance copied', lang === 'ar' ? 'يمكنك لصقه على شكل أو صورة أو مجموعة أو نص.' : 'Paste it onto a shape, image, group or text.', 'success');
    } catch {
      onShowToast(lang === 'ar' ? 'تعذر نسخ المظهر' : 'Could not copy appearance', lang === 'ar' ? 'حدد عنصرًا صالحًا أولًا.' : 'Select a valid object first.', 'warning');
    }
  }, [lang, onShowToast]);

  const handlePasteStyle = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    const active = canvas?.getActiveObject() as any;
    const style = styleClipboardRef.current;
    if (!canvas || !active || !style) return;
    const changed = pasteObjectStyle(active, style);
    if (!changed) {
      onShowToast(lang === 'ar' ? 'تعذر لصق المظهر' : 'Could not paste appearance', lang === 'ar' ? 'قد تكون العناصر مقفولة أو بنية المجموعة مختلفة.' : 'Objects may be locked, or the target group structure may differ.', 'warning');
      return;
    }
    canvas.requestRenderAll();
    canvas.fire('selection:updated', { selected: canvas.getActiveObjects() } as any);
    updateLayersList();
    recordHistory();
    onShowToast(lang === 'ar' ? 'تم لصق المظهر' : 'Appearance pasted', undefined, 'success');
  }, [lang, onShowToast, updateLayersList, recordHistory]);

  const handleCut = useCallback(() => {
    handleCopy();
    if (fabricCanvasRef.current) {
       deleteActiveObject(fabricCanvasRef.current);
       updateLayersList();
       recordHistory();
    }
  }, [handleCopy, updateLayersList, recordHistory]);

  // Global Keyboard Shortcuts (Copy/Paste/Cut/Delete)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))return;
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      
      if (e.isComposing || (document.activeElement as HTMLElement)?.isContentEditable) return;
      const key = shortcutKey(e);
      if (e.ctrlKey || e.metaKey) {
        if (e.shiftKey && key === 'c') {
          e.preventDefault();
          handleCopyStyle();
        } else if (e.shiftKey && key === 'v') {
          e.preventDefault();
          handlePasteStyle();
        } else if (key === 'c') {
          e.preventDefault();
          handleCopy();
        } else if (key === 'v') {
          e.preventDefault();
          handlePaste();
        } else if (key === 'x') {
          e.preventDefault();
          handleCut();
        } else if (key === 'd') {
          e.preventDefault();
          if (fabricCanvasRef.current) {
            duplicateActiveObject(fabricCanvasRef.current);
            updateLayersList();
            recordHistory();
          }
        } else if (key === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
        } else if (key === 'y') {
          e.preventDefault();
          handleRedo();
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (fabricCanvasRef.current) {
          deleteActiveObject(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      } else if (key === ']') {
        if (fabricCanvasRef.current) {
          bringToFront(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      } else if (key === '[') {
        if (fabricCanvasRef.current) {
          sendToBack(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCopy, handlePaste, handleCopyStyle, handlePasteStyle, handleCut, handleUndo, handleRedo, updateLayersList, recordHistory]);

  // Handle Right Click for Context Menu
  const handleContextMenu = useCallback((e: React.MouseEvent | MouseEvent) => {
    e.preventDefault();
    const canvas = fabricCanvasRef.current;
    
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      hasSelection: !!canvas?.getActiveObject(),
      hasClipboard: !!clipboardRef.current,
      hasStyleClipboard,
    });
  }, [hasStyleClipboard]);

  

  const sizeLiveRef = useRef({ width: canvasWidth, height: canvasHeight, bg: backgroundColor, zoom });
  sizeLiveRef.current = { width: canvasWidth, height: canvasHeight, bg: backgroundColor, zoom };

  const snapshotLiveFrame = useCallback((): CanvasPage[] => {
    const canvas = fabricCanvasRef.current;
    const curId = activeFrameIdRef.current;
    if (!canvas) return framesRef.current;

    const { width: w, height: h, bg } = sizeLiveRef.current;
    const rawBg = (canvas.backgroundColor && typeof canvas.backgroundColor === 'object' && typeof (canvas.backgroundColor as any).toObject === 'function')
      ? (canvas.backgroundColor as any).toObject()
      : (typeof canvas.backgroundColor === 'string' && canvas.backgroundColor ? canvas.backgroundColor : bg);
    const canvasJson = removeRedundantOriginalImageSources({
      ...withCartonPrecision(() => canvas.toJSON(FRAME_JSON_PROPS)),
      background: rawBg,
    });
    const maxDim = Math.max(1, w, h);
    const targetPreviewEdge = typeof window !== 'undefined' && window.innerWidth < 768 ? 1280 : 1920;
    let previewMult = Math.min(2, targetPreviewEdge / maxDim);
    if (!rasterWithinBudget(w, h, previewMult, deviceRasterBudget())) {
      previewMult = Math.min(1, 900 / maxDim);
    }
    const previewUrlOut =
      exportCanvasImage(canvas, 'webp', 0.92, previewMult, w, h) ||
      exportCanvasImage(canvas, 'png', 0.9, Math.min(1, 900 / maxDim), w, h);
    frameHistoriesRef.current[curId] = {
      stack: historyStackRef.current,
      index: historyIndexRef.current,
    };
    setFramePreviews((prev) => ({ ...prev, [curId]: previewUrlOut }));
    const nextFrames = framesRef.current.map((f) =>
      f.id === curId
        ? { ...f, width: w, height: h, canvasData: canvasJson, thumbnail: previewUrlOut }
        : f
    );
    updateFramesState(nextFrames);
    return nextFrames;
  }, [updateFramesState]);

  const switchToFrame = useCallback(
    (
      targetFrameId: string,
      opts?: {
        pointInFrame?: { x: number; y: number };
        selectLayerId?: string;
        focus?: boolean;
        skipSnapshot?: boolean;
        overrideFrames?: CanvasPage[];
      }
    ) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      const list = opts?.overrideFrames || framesRef.current;
      const target = list.find((f) => f.id === targetFrameId);
      if (!target) return;

      if (targetFrameId === activeFrameIdRef.current && !opts?.overrideFrames) {
        if (opts?.selectLayerId) {
          const obj = canvas.getObjects().find((o: any) => o.id === opts.selectLayerId);
          if (obj && !isCartonGuide(obj)) {
            canvas.setActiveObject(obj);
            canvas.requestRenderAll();
          }
        }
        if (opts?.focus) {
          setViewportCommand({ id: Date.now() + Math.random(), type: 'focus-frame', frameId: targetFrameId });
        }
        return;
      }

      if (!opts?.skipSnapshot) {
        snapshotLiveFrame();
      }

      isHistoryLockedRef.current = true;
      (canvas as any).__studioInitializing = true;
      canvas.discardActiveObject();
      setActiveProperties(null);

      activeFrameIdRef.current = target.id;
      setActiveFrameId(target.id);
      setCanvasWidth(target.width);
      setCanvasHeight(target.height);

      const targetBgRaw = target.canvasData?.background;
      const resolvedBgColor =
        typeof targetBgRaw === 'string'
          ? targetBgRaw
          : targetBgRaw?.colorStops?.[0]?.color || '#FFFFFF';
      setBackgroundColor(resolvedBgColor);

      const payload = target.canvasData && typeof target.canvasData === 'object'
        ? JSON.parse(JSON.stringify(target.canvasData))
        : { background: '#FFFFFF', objects: [] };

      canvas.loadFromJSON(payload, () => {
        if (fabricCanvasRef.current !== canvas || !canvas.contextContainer) return;
        const curZoom = sizeLiveRef.current.zoom;
        const MAX_BACKSTORE_EDGE = 3200;
        const cssW = Math.max(1, Math.round(target.width * curZoom));
        const cssH = Math.max(1, Math.round(target.height * curZoom));
        const maxDim = Math.max(1, target.width, target.height);
        const dpr = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;
        const crispFloorEdge = typeof window !== 'undefined' && window.innerWidth < 768 ? 1400 : 2400;
        const desiredBackEdge = Math.min(
          MAX_BACKSTORE_EDGE,
          Math.max(Math.max(cssW, cssH) * dpr, Math.min(maxDim * 2, crispFloorEdge))
        );
        const renderZoom = desiredBackEdge / maxDim;
        const backW = Math.max(1, Math.round(target.width * renderZoom));
        const backH = Math.max(1, Math.round(target.height * renderZoom));
        (canvas as any).enableRetinaScaling = false;
        if (Math.abs(renderZoom - curZoom) < 1e-4) {
          canvas.setDimensions({ width: backW, height: backH });
        } else {
          canvas.setDimensions({ width: backW, height: backH }, { backstoreOnly: true });
          canvas.setDimensions({ width: `${cssW}px`, height: `${cssH}px` }, { cssOnly: true });
        }
        (canvas as any).__displayZoom = curZoom;
        canvas.setZoom(renderZoom);
        if (payload.background && typeof payload.background === 'string') {
          canvas.setBackgroundColor(payload.background, () => {});
        }

        if (opts?.selectLayerId) {
          const obj = canvas.getObjects().find((o: any) => o.id === opts.selectLayerId);
          if (obj && !isCartonGuide(obj)) {
            canvas.setActiveObject(obj);
          }
        } else if (opts?.pointInFrame) {
          const objs = canvas.getObjects();
          const pt = new fabric.Point(opts.pointInFrame.x, opts.pointInFrame.y);
          for (let i = objs.length - 1; i >= 0; i--) {
            const o = objs[i];
            if (!o.visible || !o.selectable || isCartonGuide(o)) continue;
            if (typeof o.containsPoint === 'function' && o.containsPoint(pt)) {
              canvas.setActiveObject(o);
              break;
            }
            const br = o.getBoundingRect(true, true);
            if (pt.x >= br.left && pt.x <= br.left + br.width && pt.y >= br.top && pt.y <= br.top + br.height) {
              canvas.setActiveObject(o);
              break;
            }
          }
        }

        canvas.calcOffset();
        canvas.renderAll();
        updateLayersList();
        isHistoryLockedRef.current = false;
        (canvas as any).__studioInitializing = false;

        const savedHist = frameHistoriesRef.current[target.id];
        if (savedHist && savedHist.stack.length > 0) {
          historyStackRef.current = savedHist.stack;
          historyIndexRef.current = savedHist.index;
        } else {
          historyStackRef.current = [];
          historyIndexRef.current = -1;
          recordHistory();
        }
        canvas.fire('studio:changed' as any);
        if (opts?.focus) {
          setViewportCommand({ id: Date.now() + Math.random(), type: 'focus-frame', frameId: target.id });
        }
      });
    },
    [snapshotLiveFrame, updateLayersList, recordHistory]
  );

  const switchToFrameRef = useRef(switchToFrame);
  switchToFrameRef.current = switchToFrame;

  const handleAddFrame = useCallback(
    (opts: { title?: string; width: number; height: number; background?: string; canvasData?: any; fitAfter?: boolean; googlePlayAssetType?: GooglePlayAssetType }) => {
      if (!isMultiFrameEnabled) return;
      if (framesRef.current.length >= MAX_PROJECT_FRAMES) {
        onShowToast(
          lang === 'ar' ? 'الحد الأقصى للتصاميم' : 'Frame limit reached',
          lang === 'ar' ? `الحد الأقصى ${MAX_PROJECT_FRAMES} تصميمًا داخل المشروع الواحد.` : `Maximum ${MAX_PROJECT_FRAMES} frames per project.`,
          'warning'
        );
        return;
      }
      const prevCount = framesRef.current.length;
      const latestFrames = snapshotLiveFrame();
      const pos = suggestNextFramePosition(latestFrames, opts.width, opts.height, activeFrameIdRef.current);
      const newId = nextFrameId();
      const newTitle = nextFrameTitle(latestFrames, lang === 'ar', opts.title);
      const newFrame: CanvasPage = {
        id: newId,
        title: newTitle,
        width: opts.width,
        height: opts.height,
        x: pos.x,
        y: pos.y,
        canvasData: opts.canvasData || {
          background: opts.background || '#FFFFFF',
          objects: [],
        },
        googlePlayAssetType: opts.googlePlayAssetType,
      };
      const nextFrames = [...latestFrames, newFrame];
      updateFramesState(nextFrames);
      switchToFrame(newId, {
        skipSnapshot: true,
        overrideFrames: nextFrames,
        focus: opts.fitAfter === false || prevCount >= 2,
      });
      if (prevCount === 1 && opts.fitAfter !== false) {
        setTimeout(() => {
          setViewportCommand({ id: Date.now() + Math.random(), type: 'fit-all' });
        }, 80);
      }
      onShowToast(
        lang === 'ar' ? 'تمت إضافة تصميم جديد' : 'Added new frame',
        `${newTitle} (${opts.width} × ${opts.height})`,
        'success'
      );
    },
    [isMultiFrameEnabled, lang, onShowToast, snapshotLiveFrame, switchToFrame, updateFramesState]
  );

  const handleDuplicateFrame = useCallback(
    (frameId: string) => {
      if (!isMultiFrameEnabled) return;
      if (framesRef.current.length >= MAX_PROJECT_FRAMES) {
        onShowToast(
          lang === 'ar' ? 'الحد الأقصى للتصاميم' : 'Frame limit reached',
          lang === 'ar' ? `الحد الأقصى ${MAX_PROJECT_FRAMES} تصميمًا داخل المشروع الواحد.` : `Maximum ${MAX_PROJECT_FRAMES} frames per project.`,
          'warning'
        );
        return;
      }
      const latestFrames = snapshotLiveFrame();
      const source = latestFrames.find((f) => f.id === frameId);
      if (!source) return;
      const pos = suggestNextFramePosition(latestFrames, source.width, source.height, source.id);
      const dupId = nextFrameId();
      const dupTitle = nextFrameTitle(latestFrames, lang === 'ar', `${source.title} ${t.copySuffix}`);
      const copiedData = source.canvasData ? JSON.parse(JSON.stringify(source.canvasData)) : { background: '#FFFFFF', objects: [] };
      const dupFrame: CanvasPage = {
        id: dupId,
        title: dupTitle,
        width: source.width,
        height: source.height,
        x: pos.x,
        y: pos.y,
        canvasData: copiedData,
        thumbnail: framePreviews[source.id] || source.thumbnail,
      };
      if (dupFrame.thumbnail) {
        setFramePreviews((prev) => ({ ...prev, [dupId]: dupFrame.thumbnail! }));
      }
      const idx = latestFrames.findIndex((f) => f.id === frameId);
      const nextFrames = [...latestFrames];
      nextFrames.splice(idx + 1, 0, dupFrame);
      updateFramesState(nextFrames);
      switchToFrame(dupId, { skipSnapshot: true, overrideFrames: nextFrames, focus: true });
      onShowToast(lang === 'ar' ? 'تم تكرار التصميم' : 'Frame duplicated', dupTitle, 'success');
    },
    [isMultiFrameEnabled, lang, onShowToast, snapshotLiveFrame, switchToFrame, t.copySuffix, updateFramesState, framePreviews]
  );

  const handleDeleteFrame = useCallback(
    (frameId: string) => {
      if (!isMultiFrameEnabled) return;
      const latestFrames = framesRef.current;
      if (latestFrames.length <= 1) {
        onShowToast(
          lang === 'ar' ? 'لا يمكن حذف آخر تصميم' : 'Cannot delete last frame',
          lang === 'ar' ? 'يجب أن يحتوي المشروع على تصميم واحد على الأقل.' : 'A project must keep at least one frame.',
          'info'
        );
        return;
      }
      const removeIdx = latestFrames.findIndex((f) => f.id === frameId);
      if (removeIdx < 0) return;
      const removed = latestFrames[removeIdx];
      const remaining = latestFrames.filter((f) => f.id !== frameId);
      delete frameHistoriesRef.current[frameId];
      setFramePreviews((prev) => {
        const next = { ...prev };
        delete next[frameId];
        return next;
      });
      updateFramesState(remaining);

      if (activeFrameIdRef.current === frameId) {
        const fallback = remaining[Math.max(0, removeIdx - 1)] || remaining[0];
        switchToFrame(fallback.id, { skipSnapshot: true, overrideFrames: remaining });
      } else {
        fabricCanvasRef.current?.fire('studio:changed' as any);
      }
      onShowToast(lang === 'ar' ? 'تم حذف التصميم' : 'Frame deleted', removed.title, 'info');
    },
    [isMultiFrameEnabled, lang, onShowToast, switchToFrame, updateFramesState]
  );

  const handleMoveFrame = useCallback(
    (frameId: string, x: number, y: number) => {
      updateFramesState((prev) => prev.map((f) => (f.id === frameId ? { ...f, x, y } : f)));
      fabricCanvasRef.current?.fire('studio:changed' as any);
    },
    [updateFramesState]
  );

  const handleRenameFrame = useCallback(
    (frameId: string, title: string) => {
      const clean = title.trim().slice(0, 100);
      if (!clean) return;
      updateFramesState((prev) => prev.map((f) => (f.id === frameId ? { ...f, title: clean } : f)));
      fabricCanvasRef.current?.fire('studio:changed' as any);
    },
    [updateFramesState]
  );

  const handleFocusFrame = useCallback(
    (frameId: string) => {
      if (frameId !== activeFrameIdRef.current) {
        switchToFrame(frameId, { focus: true });
      } else {
        setViewportCommand({ id: Date.now() + Math.random(), type: 'focus-frame', frameId });
      }
    },
    [switchToFrame]
  );

  const handleFitAllFrames = useCallback(() => {
    setViewportCommand({ id: Date.now() + Math.random(), type: 'fit-all' });
  }, []);

  const handleTidyFrames = useCallback(() => {
    const latest = snapshotLiveFrame();
    const tidied = tidyFramesLayout(latest);
    updateFramesState(tidied);
    fabricCanvasRef.current?.fire('studio:changed' as any);
    setTimeout(() => {
      setViewportCommand({ id: Date.now() + Math.random(), type: 'fit-all' });
    }, 30);
    onShowToast(lang === 'ar' ? 'تم ترتيب اللوحات تلقائياً' : 'Frames tidied up', undefined, 'info');
  }, [lang, onShowToast, snapshotLiveFrame, updateFramesState]);

  const handleSelectFrameLayer = useCallback(
    (frameId: string, _idx: number, layerId?: string) => {
      switchToFrame(frameId, { selectLayerId: layerId, focus: false });
    },
    [switchToFrame]
  );

  // On Canvas Ready Callback
  const handleCanvasReady = useCallback(
    (canvas: fabric.Canvas) => {
      fabricCanvasRef.current = canvas;
      (canvas as any).__studioInitializing=true;
      setLiveCanvas(canvas);
      if(initialProject.packaging){
        canvas.on('object:removed',event=>{if(!isHistoryLockedRef.current&&event.target&&isCartonGuide(event.target)){canvas.add(event.target);canvas.requestRenderAll();}});
      }

      // Cross-frame drag & drop highlight + transfer when dragging an element onto another frame
      canvas.on('object:moving', (event) => {
        if (packagingRef.current || framesRef.current.length < 2 || !event.target || event.target.type === 'activeSelection') {
          setDropHighlightFrameId(null);
          return;
        }
        const activeF = framesRef.current.find((f) => f.id === activeFrameIdRef.current);
        if (!activeF) return;
        const center = event.target.getCenterPoint();
        const dropTarget = findDropTargetFrame(framesRef.current, activeF.id, activeF.x + center.x, activeF.y + center.y);
        setDropHighlightFrameId(dropTarget?.id || null);
      });

      canvas.on('object:modified', (event) => {
        setDropHighlightFrameId(null);
        if (packagingRef.current || framesRef.current.length < 2 || !event.target || event.target.type === 'activeSelection') {
          return;
        }
        const activeF = framesRef.current.find((f) => f.id === activeFrameIdRef.current);
        if (!activeF || isCartonGuide(event.target)) return;
        const center = event.target.getCenterPoint();
        const dropTarget = findDropTargetFrame(framesRef.current, activeF.id, activeF.x + center.x, activeF.y + center.y);
        if (!dropTarget) return;

        const targetObj = event.target;
        const objJson = removeRedundantOriginalImageSources(targetObj.toObject(FRAME_JSON_PROPS));
        if (!objJson.id) objJson.id = `layer-${crypto.randomUUID()}`;
        objJson.left = (objJson.left || 0) + (activeF.x - dropTarget.x);
        objJson.top = (objJson.top || 0) + (activeF.y - dropTarget.y);

        isHistoryLockedRef.current = true;
        try {
          canvas.discardActiveObject();
          canvas.remove(targetObj);
        } finally {
          isHistoryLockedRef.current = false;
        }

        const updatedOriginJson = removeRedundantOriginalImageSources({
          ...withCartonPrecision(() => canvas.toJSON(FRAME_JSON_PROPS)),
          background: canvas.backgroundColor || sizeLiveRef.current.bg,
        });
        const maxOriginDim = Math.max(1, activeF.width, activeF.height);
        const originTargetEdge = typeof window !== 'undefined' && window.innerWidth < 768 ? 1280 : 1920;
        let originMult = Math.min(2, originTargetEdge / maxOriginDim);
        if (!rasterWithinBudget(activeF.width, activeF.height, originMult, deviceRasterBudget())) {
          originMult = Math.min(1, 900 / maxOriginDim);
        }
        const updatedOriginThumb =
          exportCanvasImage(canvas, 'webp', 0.92, originMult, activeF.width, activeF.height) ||
          exportCanvasImage(canvas, 'png', 0.9, Math.min(1, 900 / maxOriginDim), activeF.width, activeF.height);
        setFramePreviews((prev) => ({ ...prev, [activeF.id]: updatedOriginThumb }));

        const nextFrames = framesRef.current.map((f) => {
          if (f.id === activeF.id) {
            return { ...f, canvasData: updatedOriginJson, thumbnail: updatedOriginThumb };
          }
          if (f.id === dropTarget.id) {
            const existingObjs = Array.isArray(f.canvasData?.objects) ? f.canvasData.objects : [];
            return {
              ...f,
              canvasData: {
                ...(f.canvasData || { background: '#FFFFFF' }),
                objects: [...existingObjs, objJson],
              },
            };
          }
          return f;
        });
        updateFramesState(nextFrames);
        switchToFrameRef.current(dropTarget.id, {
          skipSnapshot: true,
          overrideFrames: nextFrames,
          selectLayerId: objJson.id,
        });
      });

      const startingFrame = initialFramesRef.current[0];
      const startingData = startingFrame?.canvasData || initialProject.canvasData;

      if (startingData) {
        isHistoryLockedRef.current = true;
        canvas.loadFromJSON(startingData, () => {
          if (fabricCanvasRef.current !== canvas || !canvas.contextContainer) return;
          if(initialProject.packaging) applyCartonBoundary(canvas,initialProject.packaging.size);
          canvas.renderAll();
          updateLayersList();
          isHistoryLockedRef.current = false;
          (canvas as any).__studioInitializing=false;
          canvas.fire('studio:loaded' as any);
          recordHistory();
        });
      } else {
        (canvas as any).__studioInitializing=false;
        canvas.fire('studio:loaded' as any);
        recordHistory();
      }

      if (!initialProject.packaging && initialFramesRef.current.length > 1) {
        void (async () => {
          for (const frame of initialFramesRef.current.slice(1)) {
            try {
              const url = await renderFramePreviewDataUrl(frame, 1800, 'webp', 0.92);
              if (fabricCanvasRef.current !== canvas) return;
              setFramePreviews((prev) => ({ ...prev, [frame.id]: url }));
            } catch { /* ignore individual preview errors */ }
          }
        })();
      }
    },
    [initialProject.canvasData, initialProject.packaging, recordHistory, updateLayersList, updateFramesState]
  );

  // Handle Selection Change
  const handleSelectionChange = useCallback((props: ActiveObjectProperties | null) => {
    setActiveProperties(props);
    if (props && window.innerWidth >= 768) {
      setIsPropertiesOpen(true);
      if (window.innerWidth < 1100) setIsSidebarOpen(false);
    }
  }, []);

  // Property Updater
  const handleUpdateProperty = useCallback(
    (key: keyof ActiveObjectProperties | 'transform' | 'objectStyle' | 'groupColor', value: any) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;

      const active = canvas.getActiveObject();
      if (!active) return;

      if (key === 'objectStyle' || key === 'groupColor') {
        if (active.lockMovementX || active.lockMovementY || active.lockRotation) return;
        if (key === 'groupColor') {
          if (!/^#[0-9a-f]{6}$/i.test(value)) return;
          const recolor = (obj:any) => {
            if (obj.type === 'image') return;
            if (obj.getObjects) { obj.getObjects().forEach(recolor); obj.dirty=true; return; }
            if (obj.fill && obj.fill !== 'none' && obj.fill !== 'transparent') obj.set('fill',value);
            if (obj.stroke && obj.stroke !== 'none' && obj.stroke !== 'transparent') obj.set('stroke',value);
            obj.dirty=true;
          };
          recolor(active);
        } else {
          const allowed=['fontSize','fontWeight','lineHeight','charSpacing','stroke','strokeWidth','strokeDashArray','strokeLineCap','strokeUniform','paintFirst','globalCompositeOperation','shadow'];
          const patch:any={}; for(const name of allowed) if(Object.prototype.hasOwnProperty.call(value,name)) patch[name]=name==='shadow'&&value[name]?new fabric.Shadow(value[name]):value[name];
          active.set(patch);
          if (active.type === 'textbox') fitTextboxObjectToContent(active);
        }
        active.setCoords(); canvas.requestRenderAll();
        canvas.fire('selection:updated', {selected:[active]} as any);
        updateLayersList(); recordHistory(); return;
      }

      if (key === 'transform') {
        const patch: Record<string, any> = {};
        for (const name of ['left','top','angle','opacity']) if (Number.isFinite(value[name])) patch[name] = name === 'opacity' ? Math.max(0, Math.min(1, value[name])) : value[name];
        for (const name of ['flipX','flipY']) if (typeof value[name] === 'boolean') patch[name] = value[name];
        if (Number.isFinite(value.width) && value.width > 0) patch.scaleX = value.width / (active.width || 1);
        if (Number.isFinite(value.height) && value.height > 0) patch.scaleY = value.height / (active.height || 1);
        active.set(patch);
        if (active.type === 'textbox') fitTextboxObjectToContent(active);
        active.setCoords(); canvas.requestRenderAll();
        setActiveProperties(prev => prev ? {...prev,...patch,width:(active.width||0)*(active.scaleX||1),height:(active.height||0)*(active.scaleY||1)} : null);
        updateLayersList(); recordHistory(); return;
      }

      if (
        key === 'cropTop' ||
        key === 'cropBottom' ||
        key === 'cropLeft' ||
        key === 'cropRight' ||
        key === 'clipCornerTL' ||
        key === 'clipCornerTR' ||
        key === 'clipCornerBR' ||
        key === 'clipCornerBL'
      ) {
        (active as any)[key] = value;
        applyImageClipPathAndEdges(active);
        canvas.requestRenderAll();
        setActiveProperties((prev) => (prev ? { ...prev, [key]: value } : null));
        recordHistory();
        return;
      }

      if (
        key === 'fadeTop' ||
        key === 'fadeBottom' ||
        key === 'fadeLeft' ||
        key === 'fadeRight' ||
        key === 'fadeRadial'
      ) {
        (active as any)[key] = value;
        applyImageEdgeFade(active, () => {
          canvas.requestRenderAll();
        });
        setActiveProperties((prev) => (prev ? { ...prev, [key]: value } : null));
        recordHistory();
        return;
      }

      if (key === 'textGradient') {
        applyTextGradient(active, value);
        canvas.requestRenderAll();
        setActiveProperties((prev) => (prev ? { ...prev, textGradient: value } : null));
        recordHistory();
        return;
      }

      if (key === 'curve') {
        applyTextCurve(active, value);
        canvas.requestRenderAll();
        setActiveProperties((prev) => (prev ? { ...prev, curve: value } : null));
        recordHistory();
        return;
      }

      let textBoundsChanged = false;
      if (key === 'width') {
        const currentScaleX = active.scaleX || 1;
        const currentWidth = (active.width || 0) * currentScaleX;
        if (currentWidth > 0) {
          active.scale(value / (active.width || 1));
        }
      } else if (key === 'height') {
        const currentScaleY = active.scaleY || 1;
        const currentHeight = (active.height || 0) * currentScaleY;
        if (currentHeight > 0) {
          active.scaleY = value / (active.height || 1);
        }
      } else if (key === 'lockMovementX' || key === 'lockMovementY') {
        active.set({
          locked: value,
          lockMovementX: value,
          lockMovementY: value,
          lockRotation: value,
          lockScalingX: value,
          lockScalingY: value
        });
      } else if (key === 'rx' || key === 'ry') {
        if (active.type === 'rect') {
          active.set({ rx: value, ry: value });
        }
      } else {
        (active as any).set(key, value);
        if(key==='text'){resetEmptyText(active,normalTextFill(canvas.backgroundColor));applyTextFit(active);}
        if (
          active.type === 'textbox' &&
          ['fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'lineHeight', 'textAlign'].includes(String(key))
        ) {
          textBoundsChanged = fitTextboxObjectToContent(active);
        }
      }

      active.setCoords();
      canvas.requestRenderAll();

      setActiveProperties((prev) =>
        prev
          ? {
              ...prev,
              [key]: value,
              ...(textBoundsChanged
                ? {
                    width: Math.round((active.width || 0) * (active.scaleX || 1)),
                    height: Math.round((active.height || 0) * (active.scaleY || 1)),
                  }
                : {}),
            }
          : null,
      );
      updateLayersList();
      recordHistory();
    },
    [recordHistory, updateLayersList]
  );

  // Persist the live canvas. Also used synchronously before tab switches so
  // unsaved edits survive the remount that happens for the next design.
  const persistProject = useCallback((): ProjectItem | undefined => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return undefined;

    const canvasJson = withCartonPrecision(()=>canvas.toJSON(EXTRA_PROPS));
    const liveData = {
      ...canvasJson,
      background: backgroundColor
    };

    // Render the thumbnail from the full design, not the zoomed viewport,
    // otherwise saved design cards look pixelated.
    const thumb = exportCanvasImage(canvas, 'png', 1, Math.min(.3, 320 / Math.max(canvasWidth, canvasHeight)), canvasWidth, canvasHeight);
    const syncedFrames = isMultiFrameEnabled
      ? framesRef.current.map((f) =>
          f.id === activeFrameIdRef.current
            ? { ...f, width: canvasWidth, height: canvasHeight, canvasData: liveData, thumbnail: thumb }
            : f
        )
      : framesRef.current;
    if (isMultiFrameEnabled) updateFramesState(syncedFrames);

    const updated = syncFramesToProject(
      {
        ...initialProject,
        sessionOnly: false,
        title: projectTitle,
        studio:studioSettings,
        packaging:packagingRef.current,
        width: canvasWidth,
        height: canvasHeight,
        thumbnail: thumb,
        updatedAt: Date.now(),
        canvasData: liveData,
        pages: isMultiFrameEnabled ? syncedFrames : undefined,
      },
      syncedFrames,
      activeFrameIdRef.current
    );

    const fingerprint = JSON.stringify({
      title: updated.title,
      width: updated.width,
      height: updated.height,
      studio: updated.studio,
      packaging: updated.packaging,
      canvasData: updated.canvasData,
      pages: updated.pages?.map(({ thumbnail: _t, ...rest }) => rest),
    });
    window.dispatchEvent(new CustomEvent('designcraft:saving', { detail: { id: updated.id } }));
    lastSaveRef.current = saveProjectToStorage(updated).then((ok) => {
      window.dispatchEvent(new CustomEvent('designcraft:saved', { detail: { id: updated.id, ok, fingerprint } }));
      return ok;
    });
    onProjectUpdated?.(updated);
    return updated;
  }, [initialProject, projectTitle, canvasWidth, canvasHeight, backgroundColor, studioSettings, isMultiFrameEnabled, updateFramesState, onProjectUpdated]);

  // Save Project Action
  const handleSaveProject = useCallback(async () => {
    if (!fabricCanvasRef.current || isSaving) return;
    setIsSaving(true);
    let ok = false;
    try { persistProject(); ok = await lastSaveRef.current; }
    catch { ok = false; }
    setIsSaving(false);
    if (ok) onShowToast(t.elSavedTitle, t.elSavedMsg, 'success');
    else onShowToast(lang==='ar'?'تعذر الحفظ في المتصفح':'Could not save in this browser', lang==='ar'?'التصميم ما زال مفتوحًا. نزّل ملف المشروع أو حرّر مساحة ثم أعد المحاولة.':'The design is still open. Download the project file or free space, then retry.', 'error');
  }, [persistProject, onShowToast, isSaving, t, lang]);

  useEffect(() => {
    const saveShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && shortcutKey(event) === 's') {
        event.preventDefault();
        void handleSaveProject();
      }
    };
    window.addEventListener('keydown', saveShortcut);
    return () => window.removeEventListener('keydown', saveShortcut);
  }, [handleSaveProject]);

  useImperativeHandle(ref, () => ({
    flushSave: () => {try{return persistProject();}catch{return undefined;}},
    confirmLeave: async () => {
      try { persistProject(); }
      catch { return window.confirm(lang==='ar'?'تعذر حفظ آخر التعديلات. هل تريد المغادرة وفقدها؟':'Latest changes could not be saved. Leave and lose them?'); }
      if (await lastSaveRef.current) return true;
      return window.confirm(lang==='ar'?'تعذر حفظ آخر التعديلات. هل تريد المغادرة وفقدها؟':'Latest changes could not be saved. Leave and lose them?');
    }
  }), [persistProject, lang]);

  // Open Export Modal
  const handleOpenExport = useCallback(() => {
    if (isMultiFrameEnabled) snapshotLiveFrame();
    setIsExportModalOpen(true);
  }, [isMultiFrameEnabled, snapshotLiveFrame]);

  // Open Preview Modal (crisp HD raster within device budget for 360° 3D card & 2D views)
  const handleOpenPreview = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    if (isMultiFrameEnabled) snapshotLiveFrame();
    const maxEdge = Math.max(1, canvasWidth, canvasHeight);
    let mult = Math.min(2.5, 1600 / maxEdge);
    const budget = deviceRasterBudget();
    if (!rasterWithinBudget(canvasWidth, canvasHeight, mult, budget)) {
      mult = Math.min(1, 1000 / maxEdge);
    }
    const url = exportCanvasImage(canvas, 'png', 1, mult, canvasWidth, canvasHeight);
    setPreviewUrl(url);
    setPreviewFrameId(activeFrameIdRef.current);
    setIsPreviewModalOpen(true);
  }, [canvasWidth, canvasHeight, isMultiFrameEnabled, snapshotLiveFrame]);

  const handleSelectPreviewFrame = useCallback(async (frameId: string) => {
    setPreviewFrameId(frameId);
    const frame = framesRef.current.find((f) => f.id === frameId);
    if (!frame) return;
    if (frame.id === activeFrameIdRef.current && fabricCanvasRef.current) {
      const maxEdge = Math.max(1, canvasWidth, canvasHeight);
      let mult = Math.min(2.5, 1600 / maxEdge);
      if (!rasterWithinBudget(canvasWidth, canvasHeight, mult, deviceRasterBudget())) mult = Math.min(1, 1000 / maxEdge);
      setPreviewUrl(exportCanvasImage(fabricCanvasRef.current, 'png', 1, mult, canvasWidth, canvasHeight));
      return;
    }
    try {
      const url = await renderFramePreviewDataUrl(frame, 1400);
      setPreviewUrl(url);
    } catch { /* ignore */ }
  }, [canvasWidth, canvasHeight]);

  // Resize Canvas Action
  const handleResizeCanvas = useCallback((w: number, h: number) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if(packaging){onShowToast(lang==='ar'?'مقاسات العلبة محمية':'Carton size is protected',lang==='ar'?'استخدم تعديل المقاسات في شريط العلبة للحفاظ على التصميم والمقياس الطباعي.':'Use Edit dimensions in the carton bar to adapt the design at the correct physical scale.','warning');return;}
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0 || w > 20000 || h > 20000) {
      onShowToast(lang === 'ar' ? 'مقاس غير صالح' : 'Invalid canvas size', lang === 'ar' ? 'أدخل عرضًا وارتفاعًا صالحين حتى 20000 بكسل.' : 'Enter valid width and height up to 20000 pixels.', 'warning');
      return;
    }
    sizeLiveRef.current = { ...sizeLiveRef.current, width: w, height: h };
    applyResponsiveConstraints(canvas.getObjects(), w, h);
    setCanvasWidth(w);
    setCanvasHeight(h);
    canvas.setDimensions({ width: w * zoom, height: h * zoom });
    canvas.requestRenderAll();
    if (isMultiFrameEnabled) {
      updateFramesState((prev) => prev.map((f) => (f.id === activeFrameIdRef.current ? { ...f, width: w, height: h } : f)));
    }
    updateLayersList();
    recordHistory();
    onShowToast(t.elResizeTitle, `${t.elResizeMsg} ${w} × ${h} px`, 'info');
  }, [zoom, onShowToast, packaging, lang, isMultiFrameEnabled, updateFramesState, updateLayersList, recordHistory]);

  // Background Setters
  const handleSetBackgroundColor = useCallback((color: string) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    setBackgroundColor(color);
    canvas.backgroundImage = undefined;
    canvas.setBackgroundColor(color, () => canvas.requestRenderAll());
    recordHistory();
    onShowToast(t.elBgTitle, t.elBgMsg, 'success');
  }, [onShowToast, recordHistory]);

  const handleSetBackgroundGradient = useCallback((color1OrStops: string | string[], color2?: string) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    let c1 = '#24795E';
    let c2 = '#13241D';

    if (Array.isArray(color1OrStops)) {
      c1 = color1OrStops[0] || '#24795E';
      c2 = color1OrStops[1] || color1OrStops[0] || '#13241D';
    } else if (typeof color1OrStops === 'string') {
      c1 = color1OrStops;
      c2 = color2 || color1OrStops;
    }

    const width = canvasWidth || 1080;
    const height = canvasHeight || 1080;

    const grad = new fabric.Gradient({
      type: 'linear',
      coords: { x1: 0, y1: 0, x2: width, y2: height },
      colorStops: [
        { offset: 0, color: c1 },
        { offset: 1, color: c2 }
      ]
    });

    canvas.backgroundImage = undefined;
    canvas.setBackgroundColor(grad as any, () => canvas.requestRenderAll());
    setBackgroundColor(c1);
    recordHistory();
    onShowToast(t.elGradientTitle, t.elGradientMsg, 'success');
  }, [onShowToast, recordHistory, canvasWidth, canvasHeight]);

  const handleSetBackgroundPattern = useCallback((patternItem: BackgroundPatternItem) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (patternItem.type === 'svg-pattern') {
      setCanvasPatternBackground(canvas, patternItem.sourceUrl, () => {
        onShowToast(t.elPatternTitle, `${t.elPatternApplied} ${patternItem.nameAr}`, 'success');
        recordHistory();
      });
    } else {
      setCanvasWallpaperBackground(canvas, patternItem.sourceUrl, () => {
        onShowToast(t.elPatternTitle, `${t.elPatternApplied} ${patternItem.nameAr}`, 'success');
        recordHistory();
      });
    }
  }, [onShowToast, recordHistory]);

  // Image Filter Handler
  const handleApplyImageFilter = useCallback((filterName: string) => {    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (!active || active.type !== 'image') return;

    const img = active as fabric.Image;

    if (filterName === 'flipX') {
      img.set('flipX', !img.flipX);
    } else if (filterName === 'flipY') {
      img.set('flipY', !img.flipY);
    } else if (filterName === 'reset') {
      img.filters = [];
      img.set('flipX', false);
      img.set('flipY', false);
    } else {
      img.filters = img.filters || [];
      if (filterName === 'grayscale') {
        img.filters.push(new (fabric.Image.filters as any).Grayscale());
      } else if (filterName === 'sepia') {
        img.filters.push(new (fabric.Image.filters as any).Sepia());
      } else if (filterName === 'vintage') {
        if ((fabric.Image.filters as any).Vintage) {
          img.filters.push(new (fabric.Image.filters as any).Vintage());
        } else {
          img.filters.push(new (fabric.Image.filters as any).Sepia());
        }
      } else if (filterName === 'blur') {
        if ((fabric.Image.filters as any).Blur) {
          img.filters.push(new (fabric.Image.filters as any).Blur({ blur: 0.25 }));
        }
      } else if (filterName === 'invert') {
        if ((fabric.Image.filters as any).Invert) {
          img.filters.push(new (fabric.Image.filters as any).Invert());
        }
      } else if (filterName === 'brightness') {
        if ((fabric.Image.filters as any).Brightness) {
          img.filters.push(new (fabric.Image.filters as any).Brightness({ brightness: 0.15 }));
        }
      } else if (filterName === 'contrast') {
        if ((fabric.Image.filters as any).Contrast) {
          img.filters.push(new (fabric.Image.filters as any).Contrast({ contrast: 0.2 }));
        }
      } else if (filterName === 'vivid') {
        const F = fabric.Image.filters as any;
        if (F.Saturation) img.filters.push(new F.Saturation({ saturation: 0.5 }));
        if (F.Contrast) img.filters.push(new F.Contrast({ contrast: 0.15 }));
        if (F.Brightness) img.filters.push(new F.Brightness({ brightness: 0.05 }));
      } else if (filterName === 'noir') {
        const F = fabric.Image.filters as any;
        if (F.Grayscale) img.filters.push(new F.Grayscale());
        if (F.Contrast) img.filters.push(new F.Contrast({ contrast: 0.3 }));
      } else if (filterName === 'warm') {
        const F = fabric.Image.filters as any;
        if (F.BlendColor) {
          img.filters.push(new F.BlendColor({ color: '#FFB266', mode: 'multiply', alpha: 0.35 }));
        }
        if (F.Saturation) img.filters.push(new F.Saturation({ saturation: 0.15 }));
      } else if (filterName === 'cool') {
        const F = fabric.Image.filters as any;
        if (F.BlendColor) {
          img.filters.push(new F.BlendColor({ color: '#9EC5FF', mode: 'multiply', alpha: 0.35 }));
        }
        if (F.Contrast) img.filters.push(new F.Contrast({ contrast: 0.1 }));
      }
    }

    if (img.applyFilters) {
      try {
        img.applyFilters();
      } catch (err) {
        console.warn('Filter apply error:', err);
      }
    }
    canvas.requestRenderAll();
    onShowToast(t.elFilterTitle, `${t.elFilterApplied} ${filterName}`, 'info');
  }, [onShowToast]);

  // ---- Apply a ready-made template: replaces background + adds composed objects ----
  // NOTE: canvas.getWidth() returns the ZOOMED screen size, not the design size.
  // Fabric object coordinates live in design space, so we use canvasWidth/canvasHeight.
  const handleApplyTemplate = useCallback((tpl: DesignTemplate) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    let cW = canvasWidth || 1080;
    let cH = canvasHeight || 1080;

    // If the canvas already has objects, ask to REPLACE them with the template
    const sizeChanged = !!tpl.exactSize && (cW !== tpl.baseW || cH !== tpl.baseH);
    if(packaging && sizeChanged){onShowToast(lang==='ar'?'مقاس القالب غير مطابق':'Template size mismatch',lang==='ar'?'هذا القالب يغيّر المقاس الطباعي؛ استخدم عناصر لا تغيّر أبعاد العلبة.':'This template changes the physical sheet size. Use artwork that preserves carton dimensions.','warning');return;}
    const existing = canvas.getObjects();
    const objectsToRemove = existing.filter((o: any) => !packaging || !String(o.id || '').startsWith('packaging-'));
    if (existing.length > 0) {
      const message = sizeChanged
        ? `${t.tplOverlayConfirm}\n\n${t.tplResizeNote} ${tpl.baseW} × ${tpl.baseH} px`
        : t.tplOverlayConfirm;
      const ok = window.confirm(message);
      if (!ok) return;

    }

    isHistoryLockedRef.current = true;
    const renderOnAddRemove = canvas.renderOnAddRemove;
    canvas.renderOnAddRemove = false;
    try {
    canvas.discardActiveObject();
    for (const object of objectsToRemove) canvas.remove(object);

    // Exact-size templates adopt their design dimensions.

    if (tpl.exactSize) {
      cW = tpl.baseW;
      cH = tpl.baseH;
    }
    const scale = Math.min(cW / tpl.baseW, cH / tpl.baseH);

    if (sizeChanged) {
      setCanvasWidth(cW);
      setCanvasHeight(cH);
      canvas.setDimensions({ width: cW * zoom, height: cH * zoom });
      setTimeout(() => {
        const container = document.getElementById('canvas-area-container');
        if (!container) return;
        const fit = Math.min(
          (container.clientWidth - 40) / cW,
          (container.clientHeight - 80) / cH,
          0.9
        );
        setZoom(Math.max(0.15, Math.min(+fit.toFixed(2), 1)));
      }, 60);
    }
    if (isMultiFrameEnabled) {
      const googlePlayAssetType = googlePlayAssetTypeFromTemplateCategory(tpl.cat);
      updateFramesState((prev) => prev.map((frame) => (
        frame.id === activeFrameIdRef.current
          ? { ...frame, width: cW, height: cH, googlePlayAssetType }
          : frame
      )));
    }

    // Background: solid or diagonal gradient
    canvas.backgroundImage = undefined;
    if (tpl.bg2) {
      const grad = new fabric.Gradient({
        type: 'linear',
        coords: { x1: 0, y1: 0, x2: cW, y2: cH },
        colorStops: [
          { offset: 0, color: tpl.bg },
          { offset: 1, color: tpl.bg2 }
        ]
      });
      canvas.setBackgroundColor(grad as any);
    } else {
      canvas.setBackgroundColor(tpl.bg);
    }
    setBackgroundColor(tpl.bg);

    // Compose objects
    const makeFill = (o: TemplateObjectDef, w: number, h: number) => {
      if (!o.fill2) return o.fill || '#24795E';
      return new fabric.Gradient({
        type: 'linear',
        gradientUnits: 'pixels',
        coords: { x1: 0, y1: 0, x2: w, y2: h },
        colorStops: [
          { offset: 0, color: o.fill || '#24795E' },
          { offset: 1, color: o.fill2 }
        ]
      }) as any;
    };
    const makeShadow = (o: TemplateObjectDef) => {
      if (!o.shadow) return undefined;
      return new fabric.Shadow({
        color: o.shadow.color,
        blur: (o.shadow.blur ?? 0.02) * tpl.baseW * scale,
        offsetX: (o.shadow.offsetX ?? 0) * tpl.baseW * scale,
        offsetY: (o.shadow.offsetY ?? 0) * tpl.baseW * scale
      });
    };

    tpl.objects.forEach((o) => {
      const left = o.x * cW;
      const top = o.y * cH;

      if (o.type === 'circle') {
        const radius = Math.max(4, (o.size ?? 0.1) * tpl.baseW * scale / 2);
        const circle = new fabric.Circle({
          left,
          top,
          originX: 'center',
          originY: 'center',
          radius,
          fill: makeFill(o, radius * 2, radius * 2),
          opacity: o.opacity ?? 1,
          shadow: makeShadow(o)
        });
        canvas.add(circle);
      } else if (o.type === 'rect') {
        const rectW = Math.max(4, (o.w ?? 0.3) * cW);
        const rectH = Math.max(3, (o.h ?? 0.05) * cH);
        const rect = new fabric.Rect({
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
          shadow: makeShadow(o)
        });
        canvas.add(rect);
      } else {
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
        const textbox = new fabric.Textbox(text, {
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
          shadow: makeShadow(o)
        });
        canvas.add(textbox);
      }
    });

    updateLayersList();
    } finally {
      canvas.renderOnAddRemove = renderOnAddRemove;
      canvas.requestRenderAll();
      isHistoryLockedRef.current = false;
    }
    recordHistory();
    onShowToast(t.tplToastTitle, `${lang === 'ar' ? tpl.nameAr : tpl.nameEn} · ${cW} × ${cH}`, 'success');
    if (window.innerWidth < 1100) setIsSidebarOpen(false);
    // scroll canvas into view on mobile
    setTimeout(() => {
      document.getElementById('canvas-area-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, [onShowToast, recordHistory, lang, canvasWidth, canvasHeight, zoom, isMultiFrameEnabled, updateFramesState]);

  const handleAddTemplateAsFrame = useCallback(
    (tpl: DesignTemplate) => {
      if (!isMultiFrameEnabled) {
        handleApplyTemplate(tpl);
        return;
      }
      const built = buildTemplateCanvasData(tpl);
      handleAddFrame({
        title: lang === 'ar' ? tpl.nameAr : tpl.nameEn,
        width: built.width,
        height: built.height,
        canvasData: built.canvasData,
        googlePlayAssetType: googlePlayAssetTypeFromTemplateCategory(tpl.cat),
      });
      if (window.innerWidth < 1100) setIsSidebarOpen(false);
    },
    [isMultiFrameEnabled, handleApplyTemplate, handleAddFrame, lang]
  );

  const handleAddGooglePlayStarterSet = useCallback(() => {
    if (!isMultiFrameEnabled) return;
    const currentFrames = snapshotLiveFrame();
    const currentInspection = inspectGooglePlayAssets(currentFrames);
    const additions: Array<{ template: DesignTemplate; assetType: GooglePlayAssetType }> = [];

    for (const group of GOOGLE_PLAY_ASSET_GROUPS) {
      const groupState = currentInspection.groups.find((candidate) => candidate.type === group.type);
      if (!groupState) continue;
      const invalidFrameIds = new Set(
        groupState.issues.filter((issue) => issue.frameId).map((issue) => issue.frameId),
      );
      const validGroupFrames = currentFrames.filter((frame) =>
        inferGooglePlayAssetType(frame) === group.type && !invalidFrameIds.has(frame.id),
      );
      const templates = TEMPLATE_CATALOG.filter((template) =>
        googlePlayAssetTypeFromTemplateCategory(template.cat) === group.type,
      );
      if (templates.length === 0) continue;

      const missingStarterRatios = (group.starterAspectRatios || []).filter((ratio) =>
        !validGroupFrames.some((frame) => matchesGooglePlayAspectRatio(frame, ratio)),
      );
      const neededForCount = Math.max(0, group.minCount - validGroupFrames.length);
      const targetCount = Math.max(neededForCount, missingStarterRatios.length);
      const availableSlots = Math.max(0, group.maxCount - groupState.frameCount);
      const targetToAdd = Math.min(targetCount, availableSlots);
      const selectedTemplateIds = new Set<string>();

      for (const ratio of missingStarterRatios) {
        if (selectedTemplateIds.size >= targetToAdd) break;
        const template = templates.find((candidate) =>
          !selectedTemplateIds.has(candidate.id) && matchesGooglePlayAspectRatio(
            { width: candidate.baseW, height: candidate.baseH },
            ratio,
          ),
        );
        if (!template) continue;
        selectedTemplateIds.add(template.id);
        additions.push({ template, assetType: group.type });
      }

      for (const template of templates) {
        if (selectedTemplateIds.size >= targetToAdd) break;
        if (selectedTemplateIds.has(template.id)) continue;
        selectedTemplateIds.add(template.id);
        additions.push({ template, assetType: group.type });
      }
    }

    if (currentFrames.length + additions.length > MAX_PROJECT_FRAMES) {
      onShowToast(
        lang === 'ar' ? 'تعذر إنشاء لوحة Google Play' : 'Could not create the Google Play board',
        lang === 'ar' ? `أفرغ مساحة لـ ${additions.length} لوحات إضافية؛ الحد الأقصى ${MAX_PROJECT_FRAMES}.` : `Make room for ${additions.length} additional frames; the project limit is ${MAX_PROJECT_FRAMES}.`,
        'warning',
      );
      return;
    }
    if (additions.length === 0) {
      onShowToast(
        lang === 'ar' ? 'لوحة Google Play موجودة' : 'Google Play board already exists',
        currentInspection.ready
          ? (lang === 'ar' ? 'كل المقاسات المطلوبة موجودة؛ يمكنك تعديلها ثم تصدير الحزمة.' : 'All required sizes are already present. Edit them or export the bundle.')
          : (lang === 'ar' ? 'راجع تحذيرات المقاسات أو العدد في قسم تصدير Google Play.' : 'Review the size and count warnings in the Google Play export section.'),
        'info',
      );
      return;
    }

    let starterFrames: CanvasPage[] = [];
    for (const { template, assetType } of additions) {
      const built = buildTemplateCanvasData(template);
      const title = nextFrameTitle([...currentFrames, ...starterFrames], lang === 'ar', lang === 'ar' ? template.nameAr : template.nameEn);
      starterFrames.push({
        id: nextFrameId(),
        title,
        width: built.width,
        height: built.height,
        x: 0,
        y: 0,
        canvasData: built.canvasData,
        googlePlayAssetType: assetType,
      });
    }

    const maxExistingX = currentFrames.length
      ? Math.max(...currentFrames.map((frame) => frame.x + frame.width))
      : -FRAME_DEFAULT_GAP;
    const minExistingY = currentFrames.length
      ? Math.min(...currentFrames.map((frame) => frame.y))
      : 0;
    starterFrames = layoutGooglePlayAssetBoard(starterFrames, FRAME_DEFAULT_GAP).map((frame) => ({
      ...frame,
      x: frame.x + maxExistingX + FRAME_DEFAULT_GAP,
      y: frame.y + minExistingY,
    }));
    const nextFrames = [...currentFrames, ...starterFrames];

    updateFramesState(nextFrames);
    const lastFrame = nextFrames[nextFrames.length - 1];
    switchToFrame(lastFrame.id, { skipSnapshot: true, overrideFrames: nextFrames });
    setTimeout(() => setViewportCommand({ id: Date.now() + Math.random(), type: 'fit-all' }), 100);
    onShowToast(
      lang === 'ar' ? 'تم إنشاء لوحة Google Play واحدة' : 'Created one Google Play board',
      lang === 'ar'
        ? `أُضيفت ${starterFrames.length} لوحات بالمقاسات المطلوبة، مرتبة بجانب بعضها وقابلة للتحرير.`
        : `Added ${starterFrames.length} required-size frames, arranged together and ready to edit.`,
      'success',
    );
  }, [isMultiFrameEnabled, lang, onShowToast, snapshotLiveFrame, updateFramesState, switchToFrame]);

  const autoTplAppliedRef = useRef(false);
  useEffect(() => {
    const autoTpl = (initialProject as any)?._autoTemplate as DesignTemplate | undefined;
    if (!liveCanvas || !autoTpl || autoTplAppliedRef.current) return;
    autoTplAppliedRef.current = true;
    handleApplyTemplate(autoTpl);
  }, [liveCanvas, initialProject, handleApplyTemplate]);

  // ---- Quick PNG download straight from the top bar ----
  // Always exports at 2× the full design size, regardless of the current zoom.
  const quickExportBusy = useRef(false);
  const handleQuickExportPng = useCallback(async () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || quickExportBusy.current || (canvas as any).__studioInitializing) return;
    if (!rasterWithinBudget(canvasWidth, canvasHeight, 2, deviceRasterBudget())) {
      handleOpenExport();
      return;
    }
    quickExportBusy.current = true;
    try {
      const blob = await exportCanvasBlob(canvas, 'png', 1, 2, canvasWidth, canvasHeight);
      downloadFile(blob, `${(projectTitle || 'design').trim()}.png`);
      onShowToast(t.quickExportTitle, `${t.quickExportMsg} PNG · 2×`, 'success');
    } catch { onShowToast(t.quickExportErrorTitle, t.quickExportErrorMsg, 'error'); }
    finally { quickExportBusy.current = false; }
  }, [onShowToast, projectTitle, canvasWidth, canvasHeight, handleOpenExport]);

  // Sidebar Tab Select
  const handleSelectSidebarTab = (tab: SidebarTabType) => {
    if (window.innerWidth < 1100) setIsPropertiesOpen(false);
    if (activeSidebarTab === tab && isSidebarOpen) {
      setIsSidebarOpen(false);
    } else {
      setActiveSidebarTab(tab);
      setIsSidebarOpen(true);
    }
  };

  const getTabTitle = (tab: SidebarTabType) => {
    switch (tab) {
      case 'carton': return lang === 'ar' ? 'استوديو العلب والمقاسات' : 'Boxes & Dimensions';
      case 'templates': return packaging
        ? (lang === 'ar' ? 'قوالب وهويات العلب' : 'Carton Brand Themes')
        : t.titleTemplates;
      case 'text': return t.titleText;
      case 'elements': return t.titleElements;
      case 'media': return t.titleMedia;
      case 'background': return t.titleBackground;
      case 'layers': return t.titleLayers;
      case 'design': return lang === 'ar' ? 'أدوات التصميم العامة' : 'Design tools';
      default: return t.tools;
    }
  };

  const renderSidebarContent = () => {
    switch (activeSidebarTab) {
      case 'carton':
        return packaging ? (
          <CartonStudioTab
            size={packaging.size}
            canvas={liveCanvas}
            printSettings={studioSettings}
            onUpdatePrintSettings={setStudioSettings}
            onResizeCarton={handleCartonResize}
            onOpenResizeModal={(u) => {
              setResizeModalUnit(u);
              setIsPackagingOpen(true);
            }}
            onFocusFace={handleFocusCartonFace}
            onOpen3D={() => setIsCarton3DOpen(true)}
            onOpenPrint={() => setIsPrintOpen(true)}
            onCanvasMutated={() => {
              updateLayersList();
              recordHistory();
            }}
          />
        ) : null;
      case 'text':
        return (
          <TextTab
            activeProperties={activeProperties}
            onUpdateProperty={handleUpdateProperty}
            onAddText={(options) => {
              if (fabricCanvasRef.current) {
                addTextToCanvas(fabricCanvasRef.current, options.text, options);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddHeading={() => {
              if (fabricCanvasRef.current) {
                addTextToCanvas(fabricCanvasRef.current, t.defaultHeading, { fontSize: 44, fontWeight: 'bold' });
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddSubheading={() => {
              if (fabricCanvasRef.current) {
                addTextToCanvas(fabricCanvasRef.current, t.defaultSubheading, { fontSize: 28, fontWeight: '600' });
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddBodyText={() => {
              if (fabricCanvasRef.current) {
                addTextToCanvas(fabricCanvasRef.current, t.defaultBody, { fontSize: 18 });
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
          />
        );
      case 'elements':
        return (
          <ElementsTab
            onAddRectangle={(fill, rx) => {
              if (fabricCanvasRef.current) {
                addRectangleToCanvas(fabricCanvasRef.current, { fill, rx });
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddCircle={(fill) => {
              if (fabricCanvasRef.current) {
                addCircleToCanvas(fabricCanvasRef.current, fill);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddTriangle={(fill) => {
              if (fabricCanvasRef.current) {
                addTriangleToCanvas(fabricCanvasRef.current, fill);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddStar={(fill) => {
              if (fabricCanvasRef.current) {
                addStarToCanvas(fabricCanvasRef.current, fill);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddLine={(stroke) => {
              if (fabricCanvasRef.current) {
                addLineToCanvas(fabricCanvasRef.current, stroke);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddArrow={(stroke) => {
              if (fabricCanvasRef.current) {
                addArrowToCanvas(fabricCanvasRef.current, stroke);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddBadge={(fill) => {
              if (fabricCanvasRef.current) {
                addBadgeToCanvas(fabricCanvasRef.current, fill);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onAddHeart={(fill) => {
              if (fabricCanvasRef.current) {
                addHeartToCanvas(fabricCanvasRef.current, fill);
                updateLayersList();
                recordHistory();
                if (window.innerWidth < 1100) setIsSidebarOpen(false);
              }
            }}
            onOpenShapesModal={() => {
              setShapesModalTab('shapes');
              setIsShapesModalOpen(true);
            }}
            onOpenPatternsModal={() => {
              setShapesModalTab('patterns');
              setIsShapesModalOpen(true);
            }}
            onSelectPattern={(patternItem) => {
              handleSetBackgroundPattern(patternItem);
              if (window.innerWidth < 1100) setIsSidebarOpen(false);
            }}
          />
        );
      case 'templates':
        return (
          <TemplatesTab
            onApplyTemplate={handleApplyTemplate}
            onAddTemplateAsFrame={isMultiFrameEnabled ? handleAddTemplateAsFrame : undefined}
            onAddGooglePlayStarterSet={isMultiFrameEnabled ? handleAddGooglePlayStarterSet : undefined}
            packagingSize={packaging ? packaging.size : null}
            onApplyCartonTheme={packaging ? handleApplyCartonTheme : undefined}
          />
        );
      case 'media':
        return (
          <MediaTab
            imagesContent={
              <ImagesTab
                onAddImage={async (source) => {
                  const canvas = fabricCanvasRef.current;
                  if (!canvas) return undefined;
                  const preparedSrc = await addImageToCanvas(canvas, source);
                  if (!preparedSrc) {
                    onShowToast(
                      lang === 'ar' ? 'تعذر إضافة الصورة' : 'Could not add image',
                      lang === 'ar' ? 'جرّب صورة أصغر أو بصيغة PNG/JPEG/WebP.' : 'Try a smaller PNG, JPEG or WebP image.',
                      'error',
                    );
                    return undefined;
                  }
                  updateLayersList();
                  recordHistory();
                  if (window.innerWidth < 1100) setIsSidebarOpen(false);
                  setTimeout(() => {
                    document.getElementById('canvas-area-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 100);
                  return preparedSrc;
                }}
                onOpenPexelsModal={() => setIsPexelsModalOpen(true)}
                onAddMobileMockup={() => {
                  if (fabricCanvasRef.current) {
                    addMobilePhoneMockupToCanvas(
                      fabricCanvasRef.current,
                      undefined,
                      lang === 'ar' ? 'اسحب صورة هنا' : 'Drop image',
                    );
                    updateLayersList();
                    recordHistory();
                    onShowToast(t.elPhoneTitle, t.elPhoneMsg, 'success');
                    if (window.innerWidth < 1100) setIsSidebarOpen(false);
                  }
                }}
              />
            }
            iconsContent={
              <IconsTab
                onAddIcon={(iconName, color) => {
                  if (fabricCanvasRef.current) {
                    addIconToCanvas(fabricCanvasRef.current, iconName, color);
                    updateLayersList();
                    recordHistory();
                    if (window.innerWidth < 1100) setIsSidebarOpen(false);
                  }
                }}
                onOpenIconsModal={() => setIsIconsModalOpen(true)}
              />
            }
            ornamentsContent={
              <OrnamentsTab
                onAddOrnament={(item, fillColor) => {
                  if (fabricCanvasRef.current) {
                    addSvgShapeToCanvas(
                      fabricCanvasRef.current,
                      item.svgPath,
                      item.viewBox || '0 0 200 200',
                      fillColor || item.defaultFill || '#F59E0B',
                      item.defaultStroke || '',
                      item.defaultStrokeWidth || 0
                    );
                    updateLayersList();
                    recordHistory();
                    onShowToast(t.elOrnamentTitle, `${t.elShapeAdded} ${item.nameAr} ${t.elToBoard}`, 'success');
                    if (window.innerWidth < 1100) setIsSidebarOpen(false);
                  }
                }}
                canvasBackgroundColor={backgroundColor}
                onChangeCanvasColor={handleSetBackgroundColor}
                onChangeCanvasGradient={handleSetBackgroundGradient}
              />
            }
          />
        );
      case 'background':
        return (
          <BackgroundTab
            currentColor={backgroundColor}
            onSelectColor={handleSetBackgroundColor}
            onSelectGradient={handleSetBackgroundGradient}
            onSelectPattern={handleSetBackgroundPattern}
          />
        );
      case 'design':
        return (
          <DesignToolsTab
            canvas={liveCanvas}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            hasStyleClipboard={hasStyleClipboard}
            onCopyStyle={handleCopyStyle}
            onPasteStyle={handlePasteStyle}
            onChanged={() => {
              const currentBackground = liveCanvas?.backgroundColor as any;
              const color = typeof currentBackground === 'string'
                ? currentBackground
                : currentBackground?.colorStops?.[0]?.color;
              if (typeof color === 'string') setBackgroundColor(color);
              updateLayersList();
              recordHistory();
            }}
          />
        );
      case 'layers':
        return (
          <LayersTab
            layers={layersList}
            activeLayerId={(fabricCanvasRef.current?.getActiveObject() as any)?.id || null}
            frames={isMultiFrameEnabled ? frames : undefined}
            activeFrameId={activeFrameId}
            isMultiFrameEnabled={isMultiFrameEnabled}
            onSelectFrame={(frameId, focus) => switchToFrame(frameId, { focus })}
            onSelectFrameLayer={handleSelectFrameLayer}
            onAddFrameQuick={() =>
              handleAddFrame({
                width: Math.round(canvasWidth),
                height: Math.round(canvasHeight),
                background: '#FFFFFF',
              })
            }
            onDuplicateFrame={handleDuplicateFrame}
            onDeleteFrame={handleDeleteFrame}
            onRenameFrame={handleRenameFrame}
            onRename={(id, name) => {
              const found = layersList.find(l => l.id === id);
              if (!found || found.protected || !name.trim()) return;
              found.rawObject.set('name', name.trim().slice(0, 100));
              updateLayersList(); recordHistory();
            }}
            onDuplicate={(id) => {
              const canvas = fabricCanvasRef.current, found = layersList.find(l => l.id === id);
              if (!canvas || !found || found.locked || found.protected) return;
              found.rawObject.clone((copy: fabric.Object) => {
                if (fabricCanvasRef.current !== canvas || !canvas.contextContainer) return;
                copy.set({left:(found.rawObject.left || 0)+20, top:(found.rawObject.top || 0)+20});
                (copy as any).id = `layer-${crypto.randomUUID()}`;
                (copy as any).name = `${found.name} ${lang === 'ar' ? 'نسخة' : 'copy'}`;
                canvas.add(copy); canvas.setActiveObject(copy); copy.setCoords(); canvas.requestRenderAll(); updateLayersList(); recordHistory();
              });
            }}
            onReorder={(source, target) => {
              const canvas = fabricCanvasRef.current;
              const from = layersList.find(l => l.id === source), to = layersList.find(l => l.id === target);
              if (!canvas || !from || !to || from.locked || from.protected || to.protected || from === to) return;
              canvas.moveTo(from.rawObject, canvas.getObjects().indexOf(to.rawObject));
              canvas.requestRenderAll(); updateLayersList(); recordHistory();
            }}
            onSelectLayer={(id) => {
              const canvas = fabricCanvasRef.current;
              if (!canvas) return;
              const found = layersList.find((l) => l.id === id);
              if (found && found.rawObject && !found.protected) {
                canvas.setActiveObject(found.rawObject);
                canvas.requestRenderAll();
              }
            }}
            onToggleVisibility={(id) => {
              const canvas = fabricCanvasRef.current;
              if (!canvas) return;
              const found = layersList.find((l) => l.id === id);
              if (found && found.rawObject) {
                found.rawObject.visible = !found.rawObject.visible;
                canvas.requestRenderAll();
                updateLayersList();
                recordHistory();
              }
            }}
            onToggleLock={(id) => {
              const canvas = fabricCanvasRef.current;
              if (!canvas) return;
              const found = layersList.find((l) => l.id === id);
              if (found && found.rawObject) {
                if(packaging&&isCartonGuide(found.rawObject)){onShowToast(lang==='ar'?'خطوط المقاسات محمية':'Dimension guides are protected',undefined,'info');return;}
                const next = !found.locked;
                found.rawObject.set({
                  locked: next,
                  lockMovementX: next,
                  lockMovementY: next,
                  lockRotation: next,
                  lockScalingX: next,
                  lockScalingY: next
                });
                if (String(found.rawObject.id||'').startsWith('packaging-')) found.rawObject.set({locked:next,selectable:!next,evented:!next});
                canvas.requestRenderAll();
                updateLayersList();
                recordHistory();
              }
            }}
            onDeleteLayer={(id) => {
              const canvas = fabricCanvasRef.current;
              if (!canvas) return;
              const found = layersList.find((l) => l.id === id);
              if (found && found.rawObject) {
                if (found.locked || found.protected) return;
                isHistoryLockedRef.current = true;
                try { canvas.remove(found.rawObject); } finally { isHistoryLockedRef.current = false; }
                canvas.requestRenderAll();
                updateLayersList();
                recordHistory();
              }
            }}
            onMoveLayerUp={(id) => {
              const canvas = fabricCanvasRef.current;
              if (!canvas) return;
              const found = layersList.find((l) => l.id === id);
              if (found && found.rawObject) {
                if (found.locked || found.protected) return;
                const ordered = layersList.filter(l => !l.protected), neighbor = ordered[ordered.indexOf(found) - 1];
                if (!neighbor) return;
                canvas.moveTo(found.rawObject, canvas.getObjects().indexOf(neighbor.rawObject));
                updateLayersList();
                recordHistory();
              }
            }}
            onMoveLayerDown={(id) => {
              const canvas = fabricCanvasRef.current;
              if (!canvas) return;
              const found = layersList.find((l) => l.id === id);
              if (found && found.rawObject) {
                if (found.locked || found.protected) return;
                const ordered = layersList.filter(l => !l.protected), neighbor = ordered[ordered.indexOf(found) + 1];
                if (!neighbor) return;
                canvas.moveTo(found.rawObject, canvas.getObjects().indexOf(neighbor.rawObject));
                updateLayersList();
                recordHistory();
              }
            }}
          />
        );
      default:
        return null;
    }
  };

  const handleCropImage = (input: CropInsets) => {
    const canvas = fabricCanvasRef.current, active = canvas?.getActiveObject();
    if (!canvas || !active || active.type !== 'image' || active.lockMovementX || active.lockMovementY || active.lockRotation) return;
    const crop = normalizeCrop(active.width || 1, active.height || 1, input);
    active.set(crop); applyImageClipPathAndEdges(active); active.setCoords();
    canvas.requestRenderAll(); setActiveProperties(prev => prev ? {...prev,...crop} : null);
    updateLayersList(); recordHistory();
  };

  const startImageCrop = () => {
    const active = fabricCanvasRef.current?.getActiveObject();
    if (!active || active.type !== 'image' || active.lockMovementX || active.lockMovementY || active.lockRotation) return;
    setIsPropertiesOpen(false); setIsSidebarOpen(false); setCropRequest(n=>n+1);
  };

  const canvasOverlaysNode = useMemo(
    () =>
      packaging ? (
        <CanvasOverlays
          size={packaging.size}
          settings={studioSettings}
          width={canvasWidth}
          height={canvasHeight}
          selected={activeFace}
          ar={lang === 'ar'}
        />
      ) : undefined,
    [packaging, studioSettings, canvasWidth, canvasHeight, activeFace, lang]
  );

  const renderPropertiesPanelContent = () => (
    <PropertiesPanel
      onStartCrop={startImageCrop}
      activeProperties={activeProperties}
      selectedObjectCount={fabricCanvasRef.current?.getActiveObjects().length || 0}
      onDistribute={(axis, spacing) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        const hasInvalidSpacing = spacing !== undefined && (!Number.isFinite(spacing) || spacing < 0);
        try {
          arrange(canvas, axis === 'horizontal' ? 'distributeX' : 'distributeY', 'selection', spacing);
          updateLayersList();
          recordHistory();
          onShowToast(
            t.apDistributeDoneTitle,
            spacing === undefined ? t.apDistributeDoneHint : `${spacing} ${t.apPixels}`,
            'success',
          );
        } catch {
          if (hasInvalidSpacing) {
            onShowToast(t.apDistributeSpaceTitle, t.apDistributeInvalidHint, 'warning');
          } else {
            onShowToast(t.apDistributeSelectTitle, t.apDistributeSelectHint, 'info');
          }
        }
      }}
      canvasWidth={canvasWidth}
      canvasHeight={canvasHeight}
      isPackaging={!!packaging}
      packagingSize={packaging ? packaging.size : null}
      backgroundColor={backgroundColor}
      onUpdateProperty={handleUpdateProperty}
      onAlign={(alignment) => {
        if (fabricCanvasRef.current) alignObject(fabricCanvasRef.current, alignment);
      }}
      onBringForward={() => {
        if (fabricCanvasRef.current) {
          bringForward(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      }}
      onSendBackward={() => {
        if (fabricCanvasRef.current) {
          sendBackwards(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      }}
      onBringToFront={() => {
        if (fabricCanvasRef.current) {
          bringToFront(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      }}
      onSendToBack={() => {
        if (fabricCanvasRef.current) {
          sendToBack(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      }}
      onDuplicate={() => {
        if (fabricCanvasRef.current) {
          duplicateActiveObject(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      }}
      onDelete={() => {
        if (fabricCanvasRef.current) {
          deleteActiveObject(fabricCanvasRef.current);
          updateLayersList();
          recordHistory();
        }
      }}
      onToggleLock={() => {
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
        canvas.requestRenderAll();
        setActiveProperties((p) => (p ? { ...p, lockMovementX: next } : null));
        updateLayersList();
        recordHistory();
      }}
      onApplyImageFilter={handleApplyImageFilter}
      onResizeCanvas={handleResizeCanvas}
      onResizeCarton={packaging ? handleCartonResize : undefined}
      onOpenCartonResizeModal={
        packaging
          ? (u) => {
              setResizeModalUnit(u);
              setIsPackagingOpen(true);
            }
          : undefined
      }
      onSetBackgroundColor={handleSetBackgroundColor}
      onSetBackgroundGradient={handleSetBackgroundGradient}
      onDeselect={() => {
        if (fabricCanvasRef.current) {
          fabricCanvasRef.current.discardActiveObject();
          fabricCanvasRef.current.requestRenderAll();
          setActiveProperties(null);
        }
      }}
      onResetTextFormatting={() => {
        const canvas = fabricCanvasRef.current;
        const active = canvas?.getActiveObject();
        if (!canvas || !active || !['text', 'textbox', 'i-text'].includes(active.type || '')) return;
        clearFormatting(active, canvas.backgroundColor);
        canvas.fire('object:modified', { target: active });
        canvas.requestRenderAll();
      }}
      onClosePanel={() => setIsPropertiesOpen(false)}
    />
  );

  return (
    <div
      id="editor-layout"
      dir="ltr"
      className="h-screen w-screen bg-[#1e1e1e] flex flex-col overflow-hidden select-none font-sans"
    >
      {/* 1. Top Bar */}
      <TopBar
        title={projectTitle}
        onUpdateTitle={setProjectTitle}
        onBackToDashboard={onBackToDashboard}
        canUndo={historyIndexRef.current > 0}
        canRedo={historyIndexRef.current < historyStackRef.current.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(MAX_CANVAS_ZOOM, +(z * CANVAS_ZOOM_STEP).toFixed(3)))}
        onZoomOut={() => setZoom((z) => Math.max(MIN_CANVAS_ZOOM, +(z / CANVAS_ZOOM_STEP).toFixed(3)))}
        onResetZoom={() => setZoom(1)}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid(!showGrid)}
        onOpenPreview={handleOpenPreview}
        onOpenExport={handleOpenExport}
        onSave={handleSaveProject}
        onQuickDownload={handleQuickExportPng}
        onOpenShortcuts={() => setIsShortcutsModalOpen(true)}
        isSaving={isSaving}
        width={Math.round(canvasWidth)}
        height={Math.round(canvasHeight)}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isPropertiesOpen={isPropertiesOpen}
        onToggleProperties={() => { setIsPropertiesOpen(!isPropertiesOpen); if (window.innerWidth < 1100) setIsSidebarOpen(false); }}
        isPanMode={isPanMode}
        onTogglePanMode={() => setIsPanMode(!isPanMode)}
        tabs={tabs}
        activeTabId={activeTabId}
        onSwitchTab={onSelectTab}
        onCloseTab={onCloseTab}
        onNewTab={onNewTab}
        packagingSize={packaging ? packaging.size : null}
        onOpenResizeCarton={packaging ? () => { setResizeModalUnit('mm'); setIsPackagingOpen(true); } : undefined}
        onOpenCarton3D={packaging ? () => setIsCarton3DOpen(true) : undefined}
        onOpenPrintExport={packaging ? () => setIsPrintOpen(true) : undefined}
      />

      {/* 2. Workspace Body: Rail + Drawer + Canvas Area + Properties Panel */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Leftmost Sidebar Icon Rail (Desktop only) */}
        <SidebarTabs
          activeTab={isSidebarOpen ? activeSidebarTab : null}
          onSelectTab={handleSelectSidebarTab}
          isPackaging={!!packaging}
          variant="rail"
          hasSelection={!!activeProperties}
          isPropertiesOpen={isPropertiesOpen}
          onToggleProperties={() => {
            setIsPropertiesOpen(!isPropertiesOpen);
            if (window.innerWidth < 1100) setIsSidebarOpen(false);
          }}
        />

        {/* Desktop Sidebar Expanded Drawer Panel */}
        {isSidebarOpen && (
          <div
            id="dc-sidebar-drawer"
            className="hidden md:flex flex-col w-[240px] bg-[#2c2c2c] border-r border-[#3e3e3e] shrink-0 h-full overflow-hidden"
          >
            <div
              id="dc-sidebar-drawer-header"
              className="px-2.5 py-1.5 bg-[#2c2c2c] border-b border-[#3e3e3e] flex items-center justify-between"
            >
              <span className="text-[11px] font-bold text-white truncate">
                {getTabTitle(activeSidebarTab)}
              </span>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                aria-label={t.close}
                title={t.close}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-[#383838] transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="dc-scrollbar-right min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
              {renderSidebarContent()}
            </div>
          </div>
        )}

        {/* Canvas Workspace Center */}
        <div id="canvas-wrapper-area" className="flex-1 overflow-hidden relative flex bg-[#1e1e1e]" onContextMenu={handleContextMenu}>
          <ContextMenu
            options={contextMenu}
            onClose={() => setContextMenu(prev => ({ ...prev, visible: false }))}
            onCopy={handleCopy}
            onCut={handleCut}
            onPaste={handlePaste}
            onCopyStyle={handleCopyStyle}
            onPasteStyle={handlePasteStyle}
            onDuplicate={() => {
              if (fabricCanvasRef.current) {
                duplicateActiveObject(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
            onDelete={() => {
              if (fabricCanvasRef.current) {
                deleteActiveObject(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
            onBringToFront={() => {
              if (fabricCanvasRef.current) {
                bringToFront(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
            onSendToBack={() => {
              if (fabricCanvasRef.current) {
                sendToBack(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
            onBringForward={() => {
              if (fabricCanvasRef.current) {
                bringForward(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
            onSendBackward={() => {
              if (fabricCanvasRef.current) {
                sendBackwards(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
          />
          <CanvasArea
            cropRequest={cropRequest}
            onApplyCrop={handleCropImage}
            overlays={canvasOverlaysNode}
            topToolbar={
              isMultiFrameEnabled ? (
                <FramesToolbar
                  frames={frames}
                  activeFrameId={activeFrameId}
                  onSelectFrame={(id, focus) => switchToFrame(id, { focus })}
                  onAddFrame={handleAddFrame}
                  onDuplicateFrame={handleDuplicateFrame}
                  onDeleteFrame={handleDeleteFrame}
                  onFitAllFrames={handleFitAllFrames}
                  onFocusFrame={handleFocusFrame}
                  onTidyFrames={handleTidyFrames}
                  onOpenTemplatesToAdd={() => {
                    setActiveSidebarTab('templates');
                    setIsSidebarOpen(true);
                  }}
                />
              ) : undefined
            }
            frames={isMultiFrameEnabled ? frames : undefined}
            activeFrameId={activeFrameId}
            framePreviews={framePreviews}
            dropHighlightFrameId={dropHighlightFrameId}
            isMultiFrameEnabled={isMultiFrameEnabled}
            viewportCommand={viewportCommand}
            onSelectFrame={(frameId, pt) => switchToFrame(frameId, { pointInFrame: pt })}
            onMoveFrame={handleMoveFrame}
            onRenameFrame={handleRenameFrame}
            onDuplicateFrame={handleDuplicateFrame}
            onDeleteFrame={handleDeleteFrame}
            onFocusFrame={handleFocusFrame}
            width={canvasWidth}
            height={canvasHeight}
            backgroundColor={backgroundColor}
            zoom={zoom}
            setZoom={setZoom}
            showGrid={showGrid}
            isPanMode={isPanMode}
            onPanModeChange={setIsPanMode}
            onCanvasReady={handleCanvasReady}
            onSelectionChange={handleSelectionChange}
            onLayersUpdate={updateLayersList}
            onRecordHistory={recordHistory}
            onContextMenu={handleContextMenu}
            onDuplicate={() => {
              if (fabricCanvasRef.current) {
                duplicateActiveObject(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
            onDelete={() => {
              if (fabricCanvasRef.current) {
                deleteActiveObject(fabricCanvasRef.current);
                updateLayersList();
                recordHistory();
              }
            }}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSave={handleSaveProject}
            onOpenProperties={() => { setIsPropertiesOpen(true); if (window.innerWidth < 1100) setIsSidebarOpen(false); }}
            onQuickAddText={() => {
              if (fabricCanvasRef.current) {
                addTextToCanvas(fabricCanvasRef.current, t.defaultHeading, { fontSize: 44, fontWeight: 'bold' });
                updateLayersList();
                recordHistory();
              }
            }}
            onQuickAddShape={() => {
              if (fabricCanvasRef.current) {
                addRectangleToCanvas(fabricCanvasRef.current, { fill: '#24795E', rx: 12 });
                updateLayersList();
                recordHistory();
              }
            }}
            onQuickOpenTab={(tab) => {
              setActiveSidebarTab(tab);
              setIsSidebarOpen(true);
            }}
            onQuickAddFrame={
              isMultiFrameEnabled
                ? () =>
                    handleAddFrame({
                      width: Math.round(canvasWidth),
                      height: Math.round(canvasHeight),
                      background: '#FFFFFF',
                    })
                : undefined
            }
          />
        </div>

        {/* Desktop Right Properties Panel */}
        {isPropertiesOpen && (
          <div className="hidden md:flex h-full shrink-0">
            {renderPropertiesPanelContent()}
          </div>
        )}
      </div>

      {/* 3. Mobile Bottom Navigation Bar */}
      <SidebarTabs
        activeTab={isSidebarOpen ? activeSidebarTab : null}
        onSelectTab={handleSelectSidebarTab}
        isPackaging={!!packaging}
        variant="bottom-bar"
        hasSelection={!!activeProperties}
        onToggleProperties={() => { setIsPropertiesOpen(!isPropertiesOpen); if (window.innerWidth < 1100) setIsSidebarOpen(false); }}
        isPropertiesOpen={isPropertiesOpen}
      />

      {/* 4. Mobile In-flow Sidebar Dock (matches Properties dock so Canvas stays visible while editing) */}
      {isSidebarOpen && activeSidebarTab && (
        <section
          id="mobile-sidebar-dock"
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="md:hidden shrink-0 overflow-hidden flex flex-col dc-sidebar-dock bg-[#2c2c2c]"
          aria-label={getTabTitle(activeSidebarTab)}
        >
          <div className="min-h-10 py-1.5 px-3 border-b border-[#3e3e3e] flex items-center justify-between bg-[#2c2c2c] shrink-0">
            <span className="text-xs font-bold text-white truncate">
              {getTabTitle(activeSidebarTab)}
            </span>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              aria-label={t.close}
              title={t.close}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-[#383838] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="properties-scroll dc-scrollbar-right flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3">
            {renderSidebarContent()}
          </div>
        </section>
      )}

      {/* In-flow inspector: reserve canvas space instead of covering the preview. */}
      {isPropertiesOpen && (
        <section id="mobile-properties-dock" className="md:hidden shrink-0 overflow-hidden" aria-label={t.propsElement}>
          {renderPropertiesPanelContent()}
        </section>
      )}

      {/* Modals */}
      {isCarton3DOpen && packaging && fabricCanvasRef.current && <React.Suspense fallback={<div role="status">{lang === 'ar' ? 'جاري تحميل المعاينة…' : 'Loading preview…'}</div>}><Carton3DDialog canvas={fabricCanvasRef.current} size={packaging.size} width={canvasWidth} height={canvasHeight} onClose={()=>setIsCarton3DOpen(false)}/></React.Suspense>}
      {isPrintOpen && packaging && fabricCanvasRef.current && <PackagingPrintDialog canvas={fabricCanvasRef.current} size={packaging.size} width={canvasWidth} height={canvasHeight} bleedMm={studioSettings.bleedMm} onClose={()=>setIsPrintOpen(false)}/>}
      {isPackagingOpen && packaging && <CartonResizeDialog size={packaging.size} initialUnit={resizeModalUnit} onClose={()=>setIsPackagingOpen(false)} onApply={handleCartonResize}/>}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        isPackaging={!!packaging}
        framesCount={isMultiFrameEnabled ? frames.length : 1}
        selectedCount={fabricCanvasRef.current?.getActiveObjects().length || 0}
        activeFrameTitle={frames.find((f) => f.id === activeFrameId)?.title || projectTitle}
        googlePlayFrames={googlePlayAssetFrames}
        onExportGooglePlayZip={async (format, title) => {
          const latest = snapshotLiveFrame();
          await exportGooglePlayAssetsZip(latest, format, title);
        }}
        onAddGooglePlayStarterSet={isMultiFrameEnabled ? handleAddGooglePlayStarterSet : undefined}
        onExportAllZip={async (format, quality, multiplier, title) => {
          const latest = snapshotLiveFrame();
          await exportAllFramesZip(latest, format, quality, multiplier, title);
        }}
        onExportAllPdf={async (title) => {
          const latest = snapshotLiveFrame();
          await exportAllFramesPdf(latest, title);
        }}
        onExportCompositeBlob={async (format, quality, multiplier) => {
          const latest = snapshotLiveFrame();
          return exportCompositeBoardBlob(latest, format, quality, multiplier);
        }}
        onExportSelectionZip={async (format, multiplier, title) => {
          const canvas = fabricCanvasRef.current;
          if (!canvas) throw Error('NO_CANVAS');
          await exportSelectedObjectsZip(canvas, format, multiplier, title);
        }}
        onExportProject={async()=>{
          const canvas=fabricCanvasRef.current;
          if(!canvas)throw Error('NO_CANVAS');
          const latestFrames = isMultiFrameEnabled ? snapshotLiveFrame() : framesRef.current;
          const exportedProj = syncFramesToProject(
            {
              ...initialProject,
              title: projectTitle,
              width: canvasWidth,
              height: canvasHeight,
              studio: studioSettings,
              packaging: packagingRef.current,
              canvasData: withCartonPrecision(()=>canvas.toJSON(EXTRA_PROPS)),
              pages: isMultiFrameEnabled ? latestFrames : undefined,
            },
            latestFrames,
            activeFrameIdRef.current
          );
          return portableProject(exportedProj, canvas, isMultiFrameEnabled ? activeFrameIdRef.current : undefined);
        }}
        onExportBlob={(format, quality, multiplier, guides=true) => {
          const canvas = fabricCanvasRef.current;
          if (!canvas) return Promise.reject(Error('NO_CANVAS'));
          return withoutGuides(canvas, !!packaging && !guides, () => exportCanvasBlob(canvas, format, quality, multiplier, canvasWidth, canvasHeight));
        }}
        onExport={(format, quality, multiplier, guides=true) => {
          if (!fabricCanvasRef.current) return '';
          return withoutGuides(fabricCanvasRef.current,!!packaging&&!guides,()=>exportCanvasImage(fabricCanvasRef.current!,format,quality,multiplier,canvasWidth,canvasHeight));
        }}
        onExportSvg={(guides=true) => {
          if (!fabricCanvasRef.current) return '';
          const svg=withoutGuides(fabricCanvasRef.current,!!packaging&&!guides,()=>withCartonPrecision(()=>exportCanvasSvg(fabricCanvasRef.current!, canvasWidth, canvasHeight)));
          return packaging ? physicalCartonSvg(svg,packaging.size,canvasWidth,canvasHeight):svg;
        }}
        onExportPdf={async (filename,guides=true) => {
          if (!fabricCanvasRef.current) return;
          if(packaging){
            await document.fonts.ready;
            const blob=await packagingPrint(fabricCanvasRef.current,packaging.size,canvasWidth,canvasHeight,'pdf',300,guides);downloadFile(blob,`${filename}.pdf`);
          }else await exportCanvasPdf(fabricCanvasRef.current, filename, canvasWidth, canvasHeight);
        }}
        defaultTitle={projectTitle}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        onShowToast={onShowToast}
      />

      <PreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        previewUrl={previewUrl}
        title={
          isMultiFrameEnabled && frames.length > 1
            ? `${projectTitle} — ${frames.find((f) => f.id === (previewFrameId || activeFrameId))?.title || ''}`
            : projectTitle
        }
        width={frames.find((f) => f.id === (previewFrameId || activeFrameId))?.width || canvasWidth}
        height={frames.find((f) => f.id === (previewFrameId || activeFrameId))?.height || canvasHeight}
        frames={isMultiFrameEnabled && frames.length > 1 ? frames.map((f) => ({ id: f.id, title: f.title, width: f.width, height: f.height })) : undefined}
        activeFrameId={previewFrameId || activeFrameId}
        onSelectPreviewFrame={handleSelectPreviewFrame}
        onOpenExport={() => {
          setIsPreviewModalOpen(false);
          handleOpenExport();
        }}
      />

      <ShortcutsModal
        isOpen={isShortcutsModalOpen}
        onClose={() => setIsShortcutsModalOpen(false)}
      />

      <PexelsSearchModal
        isOpen={isPexelsModalOpen}
        onClose={() => setIsPexelsModalOpen(false)}
        onSelectImage={async (url) => {
          const canvas = fabricCanvasRef.current;
          if (!canvas) return;
          const preparedSrc = await addImageToCanvas(canvas, url);
          if (!preparedSrc) {
            onShowToast(
              lang === 'ar' ? 'تعذر إضافة الصورة' : 'Could not add image',
              lang === 'ar' ? 'تعذر تجهيز الصورة المحددة. اختر صورة أخرى.' : 'The selected image could not be prepared. Try another image.',
              'error',
            );
            return;
          }
          updateLayersList();
          recordHistory();
          setIsPexelsModalOpen(false);
          if (window.innerWidth < 768) setIsSidebarOpen(false);
          setTimeout(() => {
            document.getElementById('canvas-area-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 100);
          onShowToast(t.elImageInsertedTitle, t.elImageInsertedMsg, 'success');
        }}
      />

      <ShapesModal
        isOpen={isShapesModalOpen}
        initialTab={shapesModalTab}
        onClose={() => setIsShapesModalOpen(false)}
        onSelectPattern={(patternItem) => {
          handleSetBackgroundPattern(patternItem);
          if (window.innerWidth < 1100) setIsSidebarOpen(false);
        }}
        onSelectShape={(shape, style) => {
          const canvas = fabricCanvasRef.current;
          if (!canvas) return;
          const fill = style.fill === 'none' ? 'transparent' : style.fill;
          const customStroke = style.strokeMode === 'custom'
            ? { stroke: style.stroke, strokeWidth: style.strokeWidth }
            : style.strokeMode === 'none'
              ? { stroke: 'transparent', strokeWidth: 0 }
              : {};

          if (shape.svgPath) {
            const stroke = style.strokeMode === 'custom'
              ? style.stroke
              : style.strokeMode === 'none'
                ? ''
                : shape.defaultStroke || '';
            const strokeWidth = style.strokeMode === 'custom'
              ? style.strokeWidth
              : style.strokeMode === 'none'
                ? 0
                : shape.defaultStrokeWidth || 0;
            addSvgShapeToCanvas(
              canvas,
              shape.svgPath,
              shape.viewBox,
              style.fill,
              stroke,
              strokeWidth,
            );
          } else if (shape.type === 'rect') {
            addRectangleToCanvas(canvas, { fill, rx: 0, width: shape.defaultWidth, height: shape.defaultHeight, ...customStroke });
          } else if (shape.type === 'circle') {
            addCircleToCanvas(canvas, { fill, radius: shape.defaultWidth ? shape.defaultWidth / 2 : undefined, ...customStroke });
          } else if (shape.type === 'triangle') {
            addTriangleToCanvas(canvas, { fill, width: shape.defaultWidth, height: shape.defaultHeight, ...customStroke });
          } else if (shape.type === 'star') {
            addStarToCanvas(canvas, { fill, width: shape.defaultWidth, height: shape.defaultHeight, ...customStroke });
          } else if (shape.type === 'polygon' && shape.points?.length) {
            const canvasZoom = canvas.getZoom() || 1;
            const polygon = new fabric.Polygon(shape.points, {
              left: canvas.getWidth() / canvasZoom / 2,
              top: canvas.getHeight() / canvasZoom / 2,
              originX: 'center',
              originY: 'center',
              fill,
              ...customStroke,
            });
            canvas.add(polygon);
            canvas.setActiveObject(polygon);
            canvas.requestRenderAll();
          } else if (shape.type === 'badge') {
            addBadgeToCanvas(canvas, { fill, ...customStroke });
          } else if (shape.type === 'arrow') {
            const arrowColor = style.strokeMode === 'custom' ? style.stroke : style.strokeMode === 'none' ? 'transparent' : '#24795E';
            addArrowToCanvas(canvas, arrowColor);
          }

          updateLayersList();
          recordHistory();
          onShowToast(t.elShapeTitle, `${t.elShapeAdded} ${shape.nameAr} ${t.elToBoard}`, 'success');
        }}
      />

      <IconsModal
        isOpen={isIconsModalOpen}
        onClose={() => setIsIconsModalOpen(false)}
        onSelectIcon={(iconName, color) => {
          if (fabricCanvasRef.current) {
            addIconToCanvas(fabricCanvasRef.current, iconName, color);
            updateLayersList();
            recordHistory();
            onShowToast(t.elIconTitle, `${t.elIconAdded} ${iconName} ${t.elToBoard}`, 'success');
          }
        }}
      />
    </div>
  );
});
