import { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Upload } from 'lucide-react';
import { cn } from '../../lib/utils';
import { downloadBlob } from '../../utils/download';
import { refineAlpha, brushStamp } from './utils/alpha';
import { decodeImage, segment, canvasToBlob, type Decoded, type ModelChoice } from './utils/remove';
import { Stage } from './components/Stage';
import { Controls, type BgChoice, type BrushMode, type Phase } from './components/Controls';
import { BgShowcase } from '../../components/BgShowcase';

interface BgRemoverProps {
  lang: 'ar' | 'en';
}

const HISTORY_LIMIT = 25;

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

  const [model, setModel] = useState<ModelChoice>('precise');
  const [feather, setFeather] = useState(1);
  const [clean, setClean] = useState(20);
  const [brush, setBrush] = useState<BrushMode>('off');
  const [brushPct, setBrushPct] = useState(3);
  const [bg, setBg] = useState<BgChoice>('transparent');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [compare, setCompare] = useState(50);

  const [phase, setPhase] = useState<Phase>('idle');
  const [ratio, setRatio] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = phase === 'decoding' || phase === 'download' || phase === 'compute';

  // Refined alpha: feather and cleanup applied on top of the edited mask.
  const alpha = useMemo(() => {
    if (!edited || !decoded) return null;
    return refineAlpha(edited, decoded.data.width, decoded.data.height, { feather, clean });
    // editVersion is a signal: the edited array is mutated in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edited, editVersion, decoded, feather, clean]);

  useEffect(() => () => { if (srcUrl) URL.revokeObjectURL(srcUrl); }, [srcUrl]);

  const runSegmentation = async (d: Decoded, m: ModelChoice) => {
    setPhase('download');
    setRatio(0);
    const alphaBase = await segment(d.png, d.data.width, d.data.height, m, p => {
      setPhase(p.stage === 'download' ? 'download' : 'compute');
      setRatio(p.ratio);
    });
    setBase(alphaBase);
    setEdited(Uint8ClampedArray.from(alphaBase));
    setEditVersion(v => v + 1);
    setHistory([]);
    setPhase('ready');
  };

  const loadFile = async (f: File) => {
    if (!f.type.startsWith('image/')) {
      setError(ar ? 'اختر ملف صورة (PNG أو JPG أو WebP)' : 'Choose an image file (PNG, JPG or WebP)');
      return;
    }
    setError(null);
    setFile(f);
    setSrcUrl(URL.createObjectURL(f));
    setBase(null);
    setEdited(null);
    setHistory([]);
    setPhase('decoding');
    try {
      const d = await decodeImage(f);
      setDecoded(d);
      await runSegmentation(d, model);
    } catch (err) {
      console.error(err);
      setPhase('error');
      setError(ar
        ? 'تعذّر تحميل النموذج أو معالجة الصورة. تأكد من اتصال الإنترنت أو جرّب صورة أصغر.'
        : 'Could not load the model or process the image. Check your connection or try a smaller image.');
    }
  };

  const changeModel = async (m: ModelChoice) => {
    setModel(m);
    if (!decoded || busy) return;
    try {
      await runSegmentation(decoded, m);
    } catch (err) {
      console.error(err);
      setPhase('error');
      setError(ar ? 'تعذّر تحميل النموذج.' : 'Could not load the model.');
    }
  };

  const reset = () => {
    if (!base) return;
    setEdited(Uint8ClampedArray.from(base));
    setEditVersion(v => v + 1);
    setHistory([]);
  };

  const undo = () => {
    setHistory(prev => {
      if (!prev.length || !edited) return prev;
      const snapshot = prev[prev.length - 1];
      setEdited(snapshot);
      setEditVersion(v => v + 1);
      return prev.slice(0, -1);
    });
  };

  // Ctrl/Cmd+Z undoes the last brush stroke.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        if (history.length) { e.preventDefault(); undo(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** Called by the stage at the start of a stroke so it can be undone. */
  const beginStroke = () => {
    if (!edited) return;
    setHistory(prev => [...prev.slice(-(HISTORY_LIMIT - 1)), Uint8ClampedArray.from(edited)]);
  };

  /** Stamps the brush between two image-pixel points so fast strokes stay continuous. */
  const stamp = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    if (!edited || !base || !decoded || brush === 'off') return;
    const { width: w, height: h } = decoded.data;
    const radius = Math.max(2, Math.round((Math.min(w, h) * brushPct) / 100));
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const step = Math.max(1, radius / 3);
    const n = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      brushStamp(edited, base, w, h, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, radius, brush, 0.6);
    }
    setEditVersion(v => v + 1);
  };

  const downloadResult = async (format: 'png' | 'jpg', canvas: HTMLCanvasElement | null) => {
    if (!canvas || !file) return;
    const blob = format === 'png'
      ? await canvasToBlob(canvas, 'image/png')
      : await canvasToBlob(canvas, 'image/jpeg', 0.95);
    const name = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${name}-no-bg.${format}`);
  };

  // The stage draws the cut-out here; export reads it back.
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const hasResult = !!decoded && !!alpha;
  const showResult = hasResult && phase === 'ready';

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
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
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void loadFile(f); }} />
      </div>

      <div className="flex flex-1 min-h-0 flex-col lg:flex-row lg:overflow-hidden">
        <main className="flex-none lg:flex-1 min-w-0 lg:min-h-0 lg:overflow-y-auto settings-scroll p-3 sm:p-5">
          {!file ? (
            <div className="space-y-5">
              <label
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) void loadFile(f); }}
                className={cn(
                  'flex flex-col items-center justify-center gap-3 p-10 rounded-xl border-2 border-dashed cursor-pointer transition-colors',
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
                <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void loadFile(f); }} />
              </label>
              <BgShowcase lang={lang} />
            </div>
          ) : (
            <Stage
              ar={ar}
              srcUrl={srcUrl}
              decoded={decoded}
              alpha={alpha}
              showResult={showResult}
              bg={bg}
              bgColor={bgColor}
              compare={compare}
              brush={brush}
              busy={busy}
              phase={phase}
              ratio={ratio}
              canvasRef={resultCanvasRef}
              onBeginStroke={beginStroke}
              onStamp={stamp}
            />
          )}
          {error && <div role="alert" className="mt-3 p-2.5 rounded-lg bg-red-500/15 border border-red-500/40 text-[10px] font-semibold text-red-700 dark:text-red-200" style={{ color: 'var(--tools-ink, #7f1d1d)' }}>{error}</div>}
        </main>

        <aside className="w-full lg:w-80 shrink-0 bg-[#14171C] border-t lg:border-t-0 lg:border-s border-[#2D3139] lg:overflow-y-auto settings-scroll p-4 space-y-5">
          <Controls
            ar={ar}
            hasImage={!!file}
            phase={phase}
            model={model}
            onModel={changeModel}
            feather={feather}
            onFeather={v => setFeather(v)}
            clean={clean}
            onClean={v => setClean(v)}
            brush={brush}
            onBrush={setBrush}
            brushPct={brushPct}
            onBrushPct={setBrushPct}
            canUndo={history.length > 0}
            onUndo={undo}
            onReset={reset}
            bg={bg}
            onBg={setBg}
            bgColor={bgColor}
            onBgColor={setBgColor}
            compare={compare}
            onCompare={setCompare}
            onDownload={format => void downloadResult(format, resultCanvasRef.current)}
            canDownload={showResult}
            canJpg={bg !== 'transparent'}
            scaled={!!decoded?.scaled}
            originalSize={decoded ? `${decoded.originalWidth}×${decoded.originalHeight}` : null}
            processedSize={decoded ? `${decoded.data.width}×${decoded.data.height}` : null}
          />
        </aside>
      </div>
    </div>
  );
}

