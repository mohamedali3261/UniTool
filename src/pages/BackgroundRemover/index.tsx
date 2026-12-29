import { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Upload } from 'lucide-react';
import { cn } from '../../lib/utils';
import { downloadBlob } from '../../utils/download';
import { brushStamp, cleanAlpha, guidedAlpha, keepLargestComponents, luminance } from './utils/alpha';
import { decodeImage, segment, canvasToBlob, type Decoded } from './utils/remove';
import { Stage, type BrushMode } from './components/Stage';
import { ScanStatus } from './components/ScanStatus';
import { Toolbar, type BgChoice, type BrushTool } from './components/Toolbar';
import { BgShowcase } from '../../components/BgShowcase';

interface BgRemoverProps {
  lang: 'ar' | 'en';
}

type Phase = 'idle' | 'decoding' | 'processing' | 'ready' | 'error';

// Best-quality defaults. The page exposes no sliders.
const MODEL = 'precise' as const;
const HALO_CLEANUP = 12;
const BRUSH_PCT = 3;
const HISTORY_LIMIT = 25;
const ACCEPT = 'image/png,image/jpeg,image/webp,image/avif';

export function BackgroundRemover({ lang }: BgRemoverProps) {
  const ar = lang === 'ar';
  const [file, setFile] = useState<File | null>(null);
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [decoded, setDecoded] = useState<Decoded | null>(null);
  /** Model alpha for the current image. Never changes after segmentation. */
  const [base, setBase] = useState<Uint8ClampedArray | null>(null);
  /** Base alpha plus manual brush strokes. Mutated in place; editVersion signals changes. */
  const [edited, setEdited] = useState<Uint8ClampedArray | null>(null);
  const [editVersion, setEditVersion] = useState(0);
  const [history, setHistory] = useState<Uint8ClampedArray[]>([]);
  const [redoStack, setRedoStack] = useState<Uint8ClampedArray[]>([]);

  const [brush, setBrush] = useState<BrushTool>('off');
  const [bg, setBg] = useState<BgChoice>('transparent');
  const [compare, setCompare] = useState(50);
  const [showMask, setShowMask] = useState(false);

  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const busy = phase === 'decoding' || phase === 'processing';
  const ready = phase === 'ready';

  // `edited` is the refined mask plus brush strokes. It is the only thing the
  // stage draws, so strokes never re-run the edge filter.
  const alpha = edited;
  const rafRef = useRef(0);
  /** Batches brush updates to one redraw per animation frame. */
  const scheduleRender = () => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => { rafRef.current = 0; setEditVersion(v => v + 1); });
  };
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  useEffect(() => () => { if (srcUrl) URL.revokeObjectURL(srcUrl); }, [srcUrl]);

  const runSegmentation = async (d: Decoded) => {
    setPhase('processing');
    const { width: w, height: h } = d.data;
    const raw = await segment(d.png, w, h, MODEL, () => { /* progress is not shown */ });
    // Let the status line paint before the heavy edge pass.
    await new Promise(r => setTimeout(r, 0));
    const guide = luminance(d.data.data, w, h);
    const refined = keepLargestComponents(cleanAlpha(guidedAlpha(raw, guide, w, h), HALO_CLEANUP), w, h);
    setBase(refined);
    setEdited(Uint8ClampedArray.from(refined));
    setEditVersion(v => v + 1);
    setHistory([]);
    setRedoStack([]);
    setPhase('ready');
  };

  const loadFile = async (f: File) => {
    if (!f.type.startsWith('image/')) {
      setError(ar ? 'اختر ملف صورة (PNG أو JPG أو WebP)' : 'Choose an image file (PNG, JPG or WebP)');
      return;
    }
    setError(null);
    setFile(f);
    setSrcUrl(prev => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(f); });
    setBase(null);
    setEdited(null);
    setHistory([]);
    setRedoStack([]);
    setBrush('off');
    setCompare(50);
    setPhase('decoding');
    try {
      const d = await decodeImage(f);
      setDecoded(d);
      await runSegmentation(d);
    } catch (err) {
      console.error(err);
      setPhase('error');
      setError(ar
        ? 'تعذّر معالجة الصورة. تأكد من اتصال الإنترنت أو جرّب صورة أصغر.'
        : 'Could not process the image. Check your connection or try a smaller image.');
    }
  };

  // Paste and drop work anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = Array.from(e.clipboardData?.files ?? []).find(x => x.type.startsWith('image/'));
      if (f) { e.preventDefault(); void loadFile(f); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // loadFile reads only stable state setters and ar, which is covered below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ar]);

  const reset = () => {
    if (!base) return;
    setEdited(Uint8ClampedArray.from(base));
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
    if (!edited || !base || !decoded || brush === 'off') return;
    const mode: 'erase' | 'restore' = brush;
    const { width: w, height: h } = decoded.data;
    const radius = Math.max(2, Math.round((Math.min(w, h) * BRUSH_PCT) / 100));
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const step = Math.max(1, radius / 3);
    const n = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      brushStamp(edited, base, w, h, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, radius, mode, 0.6);
    }
    scheduleRender();
  };

  const download = async () => {
    const canvas = resultCanvasRef.current;
    if (!canvas || !file) return;
    const blob = await canvasToBlob(canvas, 'image/png');
    const name = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${name}-no-bg.png`);
  };

  const onDropFile = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) void loadFile(f);
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) void loadFile(f);
  };

  return (
    <div
      className="flex flex-col flex-1 min-h-0 overflow-y-auto settings-scroll relative"
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={e => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={onDropFile}
    >
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Eraser size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'إزالة الخلفية' : 'Remove Background'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'دقة عالية، تعمل داخل متصفحك، والصورة لا تُرفع لأي مكان' : 'High precision, runs in your browser, your photo is never uploaded'}
          </p>
        </div>
        {file && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
            className="ms-auto px-3 py-1.5 rounded-lg border border-[#2D3139] text-[10px] text-gray-300 hover:border-emerald-500/50 disabled:opacity-40">
            {ar ? 'صورة أخرى' : 'Another image'}
          </button>
        )}
        <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={pick} />
      </div>

      <main className="flex-1 min-w-0 p-3 sm:p-6 flex flex-col gap-4">
        {!file ? (
          <div className="space-y-5 max-w-2xl w-full mx-auto">
            <label
              className={cn(
                'flex flex-col items-center justify-center gap-3 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-colors',
                dragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#2D3139] bg-[#0F1115] hover:border-emerald-500/50',
              )}
            >
              <span className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <Upload size={18} className="text-emerald-300" />
              </span>
              <span className="text-xs text-gray-200 font-medium text-center">
                {ar ? 'اسحب صورة هنا أو اضغط للاختيار (أو الصق بـ Ctrl+V)' : 'Drop an image here, click to choose, or paste with Ctrl+V'}
              </span>
              <span className="text-[9px] text-gray-500 font-mono">PNG · JPG · WebP · AVIF</span>
              <input type="file" accept={ACCEPT} className="hidden" onChange={pick} />
            </label>
            <BgShowcase lang={lang} />
          </div>
        ) : (
          <>
            <div className="w-full max-w-4xl mx-auto">
              <Stage
                ar={ar}
                srcUrl={srcUrl!}
                ready={ready}
                decoded={decoded}
                alpha={alpha}
                version={editVersion}
                showMask={showMask}
                busy={busy}
                width={decoded?.data.width ?? 4}
                height={decoded?.data.height ?? 3}
                bg={bg}
                compare={compare}
                onCompare={setCompare}
                brush={brush as BrushMode}
                canvasRef={resultCanvasRef}
                onBeginStroke={beginStroke}
                onStamp={stamp}
              />
            </div>
            {busy && <ScanStatus ar={ar} />}
            {ready && (
              <p className="text-center text-[10px] text-gray-500">
                {brush !== 'off'
                  ? (ar ? 'ارسم فوق الصورة: امسح لإزالة جزء، أو استعد لإرجاعه' : 'Paint on the image: erase to remove, restore to bring back')
                  : (ar ? 'اسحب الخط الفاصل للمقارنة بين قبل وبعد' : 'Drag the divider to compare before and after')}
              </p>
            )}
            <Toolbar
              ar={ar}
              enabled={ready}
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
              onDownload={() => void download()}
            />
            {decoded?.scaled && (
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
          <span className="text-xs font-semibold text-emerald-200">{ar ? 'أفلت الصورة هنا' : 'Drop the image here'}</span>
        </div>
      )}
    </div>
  );
}
