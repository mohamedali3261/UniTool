import { useEffect, useRef, useState } from 'react';
import { Eraser, Upload, X, Check, AlertTriangle, Plus, Archive } from 'lucide-react';
import JSZip from 'jszip';
import { cn } from '../../lib/utils';
import { downloadBlob } from '../../utils/download';
import { applyAlpha, brushStamp, cleanAlpha, guidedAlpha, keepLargestComponents, luminance } from './utils/alpha';
import { canvasToBlob, decodeImage, segment, type Decoded } from './utils/remove';
import { Stage, type BrushMode } from './components/Stage';
import { Toolbar, type BgChoice, type BrushTool } from './components/Toolbar';
import { ScanStatus } from './components/ScanStatus';

interface BgRemoverProps {
  lang: 'ar' | 'en';
}

type Status = 'queued' | 'processing' | 'ready' | 'error';
type Format = 'png' | 'webp';

interface Item {
  id: string;
  name: string;
  file: File;
  url: string;
  status: Status;
  w: number;
  h: number;
  scaled: boolean;
  /** Refined mask, including brush edits. Only set when ready. */
  alpha: Uint8ClampedArray | null;
  /** Refined mask before any brush edits, used by Restore and Reset. */
  base: Uint8ClampedArray | null;
}

// Best-quality defaults. The page exposes no sliders.
const MODEL = 'precise' as const;
const HALO_CLEANUP = 12;
const BRUSH_PCT = 3;
const HISTORY_LIMIT = 25;
const MAX_ITEMS = 5;
const WEBP_QUALITY = 0.92;
const ACCEPT = 'image/png,image/jpeg,image/webp,image/avif';

let idCounter = 0;

/** Composes a cut-out from the photo pixels and a mask, and encodes it. */
async function encodeCutout(src: ImageData, alpha: Uint8ClampedArray, bg: BgChoice, format: Format): Promise<Blob> {
  const { width: w, height: h } = src;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-unavailable');
  const out = new ImageData(w, h);
  applyAlpha(src.data, alpha, out.data);
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  tmp.getContext('2d')?.putImageData(out, 0, 0);
  if (bg !== 'transparent') {
    ctx.fillStyle = bg === 'white' ? '#ffffff' : '#000000';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(tmp, 0, 0);
  return format === 'png'
    ? canvasToBlob(canvas, 'image/png')
    : canvasToBlob(canvas, 'image/webp', WEBP_QUALITY);
}

const fileBase = (name: string) => name.replace(/\.[^.]+$/, '');
const extOf = (format: Format) => (format === 'png' ? 'png' : 'webp');

export function BackgroundRemover({ lang }: BgRemoverProps) {
  const ar = lang === 'ar';
  const [items, setItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decoded, setDecoded] = useState<Decoded | null>(null);
  const [edited, setEdited] = useState<Uint8ClampedArray | null>(null);
  const [editVersion, setEditVersion] = useState(0);
  const [history, setHistory] = useState<Uint8ClampedArray[]>([]);
  const [redoStack, setRedoStack] = useState<Uint8ClampedArray[]>([]);
  const [loadingSelected, setLoadingSelected] = useState(false);
  const [brush, setBrush] = useState<BrushTool>('off');
  const [bg, setBg] = useState<BgChoice>('transparent');
  const [format, setFormat] = useState<Format>('png');
  const [compare, setCompare] = useState(50);
  const [showMask, setShowMask] = useState(false);
  const [queueTick, setQueueTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const processingRef = useRef(false);
  const rafRef = useRef(0);
  const selectedRef = useRef<string | null>(null);
  const editedRef = useRef<Uint8ClampedArray | null>(null);
  const itemsRef = useRef<Item[]>([]);
  selectedRef.current = selectedId;
  editedRef.current = edited;
  itemsRef.current = items;

  const selected = items.find(i => i.id === selectedId) ?? null;
  const selectedReady = !!selected && selected.status === 'ready' && !!decoded && !!edited && !loadingSelected;
  const pending = items.some(i => i.status === 'queued' || i.status === 'processing');
  const processingNow = items.some(i => i.status === 'processing');
  const readyCount = items.filter(i => i.status === 'ready').length;
  const alpha = edited;

  /** Writes the working mask back to its item so edits survive switching images. */
  const commitSelected = () => {
    const id = selectedRef.current;
    const e = editedRef.current;
    if (!id || !e) return;
    setItems(prev => prev.map(i => (i.id === id ? { ...i, alpha: e } : i)));
  };

  // Process queued items one at a time. A failure marks only that item.
  useEffect(() => {
    if (processingRef.current) return;
    const next = items.find(i => i.status === 'queued');
    if (!next) return;
    processingRef.current = true;
    setItems(prev => prev.map(i => (i.id === next.id ? { ...i, status: 'processing' } : i)));
    (async () => {
      try {
        const d = await decodeImage(next.file);
        const { width: w, height: h } = d.data;
        const raw = await segment(d.png, w, h, MODEL, () => { /* progress is not shown */ });
        await new Promise(r => setTimeout(r, 0));
        const guide = luminance(d.data.data, w, h);
        const refined = keepLargestComponents(cleanAlpha(guidedAlpha(raw, guide, w, h), HALO_CLEANUP), w, h);
        setItems(prev => prev.map(i => (i.id === next.id
          ? { ...i, status: 'ready', w, h, scaled: d.scaled, alpha: refined, base: refined }
          : i)));
      } catch (err) {
        console.error(err);
        setItems(prev => prev.map(i => (i.id === next.id ? { ...i, status: 'error' } : i)));
        setError(ar
          ? 'تعذّرت معالجة إحدى الصور. باقي الصور مستمرة.'
          : 'One image could not be processed. The others continue.');
      } finally {
        processingRef.current = false;
        setQueueTick(t => t + 1);
      }
    })();
    // queueTick re-runs this after each item so the next queued one starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, queueTick]);

  /** Loads the pixels and mask of the selected item into the working state. */
  const selectItem = async (id: string) => {
    commitSelected();
    setSelectedId(id);
    setHistory([]);
    setRedoStack([]);
    setError(null);
    const item = itemsRef.current.find(i => i.id === id);
    if (!item || item.status !== 'ready' || !item.alpha) {
      setDecoded(null);
      setEdited(null);
      return;
    }
    setLoadingSelected(true);
    try {
      const d = await decodeImage(item.file);
      // Ignore the result if the user moved on while decoding.
      if (selectedRef.current !== id) return;
      setDecoded(d);
      setEdited(item.alpha);
      setEditVersion(v => v + 1);
    } catch (err) {
      console.error(err);
      setError(ar ? 'تعذّر فتح الصورة.' : 'Could not open the image.');
    } finally {
      if (selectedRef.current === id) setLoadingSelected(false);
    }
  };

  // Auto-select the first finished image when nothing is selected.
  useEffect(() => {
    if (selectedId) return;
    const first = items.find(i => i.status === 'ready');
    if (first) void selectItem(first.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, selectedId]);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    itemsRef.current.forEach(i => URL.revokeObjectURL(i.url));
  }, []);

  const addFiles = (files: File[]) => {
    const images = files.filter(f => f.type.startsWith('image/'));
    if (!images.length) {
      setError(ar ? 'اختر ملف صورة (PNG أو JPG أو WebP)' : 'Choose an image file (PNG, JPG or WebP)');
      return;
    }
    const room = MAX_ITEMS - items.length;
    if (room <= 0) {
      setError(ar ? 'وصلت للحد الأقصى: 5 صور.' : 'Limit reached: 5 images.');
      return;
    }
    const accepted = images.slice(0, room);
    setError(images.length > room
      ? (ar ? `أضفت ${room} صور فقط، الحد الأقصى 5.` : `Added ${room} images only, the limit is 5.`)
      : null);
    const fresh: Item[] = accepted.map(f => ({
      id: `img-${++idCounter}`,
      name: f.name,
      file: f,
      url: URL.createObjectURL(f),
      status: 'queued',
      w: 4,
      h: 3,
      scaled: false,
      alpha: null,
      base: null,
    }));
    setItems(prev => [...prev, ...fresh]);
  };

  const removeItem = (id: string) => {
    const item = items.find(i => i.id === id);
    if (item) URL.revokeObjectURL(item.url);
    const rest = items.filter(i => i.id !== id);
    setItems(rest);
    if (selectedId === id) {
      setSelectedId(null);
      setDecoded(null);
      setEdited(null);
      setHistory([]);
      setRedoStack([]);
    }
  };

  // ---- Editing the selected image -------------------------------------------

  const scheduleRender = () => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => { rafRef.current = 0; setEditVersion(v => v + 1); });
  };

  const reset = () => {
    if (!selected?.base) return;
    setEdited(Uint8ClampedArray.from(selected.base));
    setEditVersion(v => v + 1);
    setHistory([]);
    setRedoStack([]);
  };

  const undo = () => {
    if (!history.length || !edited) return;
    const snapshot = history[history.length - 1];
    setRedoStack(r => [...r.slice(-(HISTORY_LIMIT - 1)), Uint8ClampedArray.from(edited)]);
    setHistory(prev => prev.slice(0, -1));
    setEdited(snapshot);
    setEditVersion(v => v + 1);
  };

  const redo = () => {
    if (!redoStack.length || !edited) return;
    const snapshot = redoStack[redoStack.length - 1];
    setHistory(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), Uint8ClampedArray.from(edited)]);
    setRedoStack(prev => prev.slice(0, -1));
    setEdited(snapshot);
    setEditVersion(v => v + 1);
  };

  // Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z or Ctrl+Y redoes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** Called by the stage at the start of a stroke so it can be undone. */
  const beginStroke = () => {
    if (!edited) return;
    setHistory(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), Uint8ClampedArray.from(edited)]);
    setRedoStack([]);
  };

  /** Stamps the brush between two image-pixel points so fast strokes stay continuous. */
  const stamp = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    if (!edited || !selected?.base || !decoded || brush === 'off') return;
    const mode: 'erase' | 'restore' = brush;
    const { width: w, height: h } = decoded.data;
    const radius = Math.max(2, Math.round((Math.min(w, h) * BRUSH_PCT) / 100));
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const step = Math.max(1, radius / 3);
    const n = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      brushStamp(edited, selected.base, w, h, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, radius, mode, 0.6);
    }
    scheduleRender();
  };

  // ---- Downloads -------------------------------------------------------------

  /** Encodes one ready item at full processed size, in the chosen format. */
  const exportItem = async (item: Item, fmt: Format): Promise<Blob> => {
    const isSelected = item.id === selectedRef.current && decoded && editedRef.current;
    if (isSelected) {
      return encodeCutout(decoded!.data, editedRef.current!, bg, fmt);
    }
    const d = await decodeImage(item.file);
    return encodeCutout(d.data, item.alpha!, bg, fmt);
  };

  const downloadOne = async (item: Item) => {
    if (item.status !== 'ready') return;
    try {
      const blob = await exportItem(item, format);
      downloadBlob(blob, `${fileBase(item.name)}-no-bg.${extOf(format)}`);
    } catch (err) {
      console.error(err);
      setError(ar ? 'تعذّر تجهيز الملف للتحميل.' : 'Could not prepare the download.');
    }
  };

  const downloadAll = async () => {
    const ready = items.filter(i => i.status === 'ready');
    if (!ready.length || zipBusy) return;
    setZipBusy(true);
    try {
      const zip = new JSZip();
      const used = new Set<string>();
      for (const item of ready) {
        const blob = await exportItem(item, format);
        let name = `${fileBase(item.name)}-no-bg.${extOf(format)}`;
        for (let n = 2; used.has(name); n++) name = `${fileBase(item.name)}-no-bg-${n}.${extOf(format)}`;
        used.add(name);
        zip.file(name, blob);
      }
      const out = await zip.generateAsync({ type: 'blob' });
      downloadBlob(out, `unitool-backgrounds-${format}.zip`);
    } catch (err) {
      console.error(err);
      setError(ar ? 'تعذّر إنشاء الملف المضغوط.' : 'Could not create the ZIP file.');
    } finally {
      setZipBusy(false);
    }
  };

  // Paste and drop work anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter(x => x.type.startsWith('image/'));
      if (files.length) { e.preventDefault(); addFiles(files); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // addFiles reads the latest items through its closure on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ar]);

  const onDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length) addFiles(files);
  };

  const hasItems = items.length > 0;
  const canAdd = items.length < MAX_ITEMS;

  return (
    <div
      className="flex flex-col flex-1 min-h-0 overflow-y-auto settings-scroll relative"
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={e => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={onDropFiles}
    >
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Eraser size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'إزالة الخلفية' : 'Remove Background'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'حتى 5 صور، تعمل داخل متصفحك، والصور لا تُرفع لأي مكان' : 'Up to 5 images, runs in your browser, nothing is uploaded'}
          </p>
        </div>
        {hasItems && canAdd && (
          <button type="button" onClick={() => inputRef.current?.click()}
            className="ms-auto px-3 py-1.5 rounded-lg border border-[#2D3139] text-[10px] text-gray-300 hover:border-emerald-500/50 flex items-center gap-1.5">
            <Plus size={12} />{ar ? 'إضافة صور' : 'Add images'}
          </button>
        )}
        <input ref={inputRef} type="file" accept={ACCEPT} multiple className="hidden" onChange={pick} />
      </div>

      <main className="flex-1 min-w-0 p-3 sm:p-6 flex flex-col gap-4">
        {!hasItems ? (
          <label
            className={cn(
              'max-w-2xl w-full mx-auto flex flex-col items-center justify-center gap-3 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-colors',
              dragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#2D3139] bg-[#0F1115] hover:border-emerald-500/50',
            )}
          >
            <span className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
              <Upload size={18} className="text-emerald-300" />
            </span>
            <span className="text-xs text-gray-200 font-medium text-center">
              {ar ? 'اسحب حتى 5 صور هنا أو اضغط للاختيار (أو الصق بـ Ctrl+V)' : 'Drop up to 5 images here, click to choose, or paste with Ctrl+V'}
            </span>
            <span className="text-[9px] text-gray-500 font-mono">PNG · JPG · WebP · AVIF</span>
            <input type="file" accept={ACCEPT} multiple className="hidden" onChange={pick} />
          </label>
        ) : (
          <>
            <div className="w-full max-w-4xl mx-auto flex flex-wrap gap-2 justify-center" role="list" aria-label={ar ? 'الصور' : 'Images'}>
              {items.map((item, idx) => (
                <div key={item.id} role="listitem" className="relative">
                  <button type="button" onClick={() => item.status === 'ready' && selectedId !== item.id && void selectItem(item.id)}
                    disabled={item.status !== 'ready'}
                    aria-current={selectedId === item.id}
                    title={item.name}
                    className={cn(
                      'relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 bg-[#0F1115] transition-colors disabled:cursor-default',
                      selectedId === item.id ? 'border-emerald-400' : 'border-[#2D3139] hover:border-emerald-500/50',
                    )}>
                    <img src={item.url} alt="" draggable={false} className={cn('w-full h-full object-cover', item.status !== 'ready' && 'opacity-50 blur-[1px]')} />
                    <span className="absolute bottom-1 start-1 text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/60 text-white">{idx + 1}</span>
                    {item.status === 'processing' && <span className="bgr-thumb-sweep" aria-hidden="true" />}
                    {item.status === 'queued' && (
                      <span className="absolute inset-0 flex items-center justify-center text-[9px] text-gray-200 bg-black/30">{ar ? 'انتظار' : 'Queued'}</span>
                    )}
                    {item.status === 'ready' && (
                      <span className="absolute top-1 end-1 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center"><Check size={10} className="text-white" /></span>
                    )}
                    {item.status === 'error' && (
                      <span className="absolute inset-0 flex items-center justify-center bg-red-950/70"><AlertTriangle size={16} className="text-red-300" /></span>
                    )}
                  </button>
                  <button type="button" onClick={() => removeItem(item.id)} aria-label={ar ? 'حذف الصورة' : 'Remove image'}
                    className="absolute -top-1.5 -end-1.5 w-5 h-5 rounded-full bg-[#1f2329] border border-[#2D3139] text-gray-300 hover:text-red-300 flex items-center justify-center">
                    <X size={10} />
                  </button>
                </div>
              ))}
              {canAdd && (
                <button type="button" onClick={() => inputRef.current?.click()}
                  className="h-16 sm:h-20 px-4 rounded-xl border-2 border-dashed border-emerald-500/40 bg-emerald-500/5 text-xs font-semibold text-emerald-200 hover:border-emerald-400 hover:bg-emerald-500/10 flex items-center gap-2">
                  <Plus size={16} />
                  {ar ? `إضافة صور (${items.length}/${MAX_ITEMS})` : `Add images (${items.length}/${MAX_ITEMS})`}
                </button>
              )}
            </div>

            {selected && (
              <div className="w-full max-w-6xl mx-auto">
                <Stage
                  ar={ar}
                  srcUrl={selected.url}
                  ready={selectedReady}
                  decoded={decoded}
                  alpha={alpha}
                  version={editVersion}
                  busy={selected.status === 'processing' || loadingSelected}
                  showMask={showMask}
                  width={decoded?.data.width ?? selected.w}
                  height={decoded?.data.height ?? selected.h}
                  bg={bg}
                  compare={compare}
                  onCompare={setCompare}
                  brush={brush as BrushMode}
                  canvasRef={resultCanvasRef}
                  onBeginStroke={beginStroke}
                  onStamp={stamp}
                />
              </div>
            )}

            {selectedReady && (
              <p className="text-center text-[10px] text-gray-500">
                {brush !== 'off'
                  ? (ar ? 'ارسم فوق الصورة: امسح لإزالة جزء، أو استعد لإرجاعه' : 'Paint on the image: erase to remove, restore to bring back')
                  : (ar ? 'اسحب الخط الفاصل للمقارنة بين قبل وبعد' : 'Drag the divider to compare before and after')}
              </p>
            )}

            <Toolbar
              ar={ar}
              enabled={selectedReady}
              brush={brush}
              onBrush={setBrush}
              canUndo={history.length > 0}
              onUndo={undo}
              canRedo={redoStack.length > 0}
              onRedo={redo}
              showMask={showMask}
              onToggleMask={() => setShowMask(v => !v)}
              onReset={reset}
              bg={bg}
              onBg={setBg}
              onDownload={() => selected && void downloadOne(selected)}
            />

            <div className="flex flex-wrap items-center justify-center gap-2">
              <div role="radiogroup" aria-label={ar ? 'جودة التحميل' : 'Download quality'} className="inline-flex rounded-lg border border-[#2D3139] p-0.5 bg-[#0F1115]">
                {([
                  { id: 'png' as Format, label: ar ? 'أعلى جودة · PNG' : 'Best quality · PNG' },
                  { id: 'webp' as Format, label: ar ? 'حجم أصغر · WebP' : 'Smaller · WebP' },
                ]).map(o => (
                  <button key={o.id} type="button" role="radio" aria-checked={format === o.id} onClick={() => setFormat(o.id)}
                    className={cn('px-3 py-1.5 rounded-md text-[10px] font-semibold transition-colors',
                      format === o.id ? 'bg-emerald-600/25 text-emerald-200' : 'text-gray-400 hover:text-gray-200')}>
                    {o.label}
                  </button>
                ))}
              </div>
              {readyCount > 1 && (
                <button type="button" onClick={() => void downloadAll()} disabled={zipBusy}
                  className="px-3 py-1.5 rounded-lg border border-[#2D3139] text-[10px] text-gray-200 hover:border-emerald-500/50 flex items-center gap-1.5 disabled:opacity-40">
                  <Archive size={12} />{zipBusy ? (ar ? 'جاري التجهيز…' : 'Preparing…') : (ar ? `تحميل الكل (${readyCount}) ZIP` : `Download all (${readyCount}) ZIP`)}
                </button>
              )}
            </div>

            {pending && <ScanStatus ar={ar} label={processingNow ? undefined : (ar ? 'في الانتظار' : 'Waiting in queue')} />}

            {selected?.scaled && selectedReady && (
              <p className="text-center text-[10px] text-amber-300/90">
                {ar ? 'الصورة كبيرة جدًا، لذلك عُولجت بحجم مخفّض حفاظًا على الذاكرة.' : 'The image is very large, so it was processed at a reduced size to protect memory.'}
              </p>
            )}
          </>
        )}
        {error && <div role="alert" className="mx-auto max-w-2xl w-full p-2.5 rounded-lg bg-red-500/15 border border-red-500/40 text-[10px] font-semibold" style={{ color: 'var(--tools-ink, #fca5a5)' }}>{error}</div>}
      </main>

      {dragging && (
        <div className="pointer-events-none absolute inset-2 rounded-2xl border-2 border-dashed border-emerald-400 bg-emerald-500/10 flex items-center justify-center">
          <span className="text-xs font-semibold text-emerald-200">{ar ? 'أفلت الصور هنا' : 'Drop the images here'}</span>
        </div>
      )}
    </div>
  );
}
