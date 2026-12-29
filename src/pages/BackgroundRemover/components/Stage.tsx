import { useEffect, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { applyAlpha } from '../utils/alpha';
import type { Decoded } from '../utils/remove';
import type { BgChoice, BrushMode, Phase } from './Controls';

interface StageProps {
  ar: boolean;
  srcUrl: string | null;
  decoded: Decoded | null;
  alpha: Uint8ClampedArray | null;
  showResult: boolean;
  bg: BgChoice;
  bgColor: string;
  compare: number;
  brush: BrushMode;
  busy: boolean;
  phase: Phase;
  ratio: number;
  canvasRef: MutableRefObject<HTMLCanvasElement | null>;
  onBeginStroke: () => void;
  onStamp: (from: { x: number; y: number }, to: { x: number; y: number }) => void;
}

/**
 * The preview. Shows the original photo while the model runs, then the cut-out
 * with a before/after divider. With a brush active, the cut-out is shown
 * full-size and strokes paint on it in image pixels.
 */
export function Stage({
  ar, srcUrl, decoded, alpha, showResult, bg, bgColor, compare, brush, busy, phase, ratio,
  canvasRef, onBeginStroke, onStamp,
}: StageProps) {
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const strokingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);

  if (!offscreenRef.current && typeof document !== 'undefined') {
    offscreenRef.current = document.createElement('canvas');
  }

  // Redraw the cut-out whenever the mask, background, or image changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    const off = offscreenRef.current;
    if (!canvas || !off || !decoded || !alpha || !showResult) return;
    const { width: w, height: h } = decoded.data;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (off.width !== w || off.height !== h) { off.width = w; off.height = h; }
    const out = new ImageData(w, h);
    applyAlpha(decoded.data.data, alpha, out.data);
    const offCtx = off.getContext('2d');
    if (!offCtx) return;
    offCtx.putImageData(out, 0, 0);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    if (bg !== 'transparent') {
      ctx.fillStyle = bg === 'custom' ? bgColor : bg === 'white' ? '#ffffff' : '#000000';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(off, 0, 0);
  }, [alpha, decoded, showResult, bg, bgColor, canvasRef]);

  const toImagePoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (brush === 'off') return;
    const p = toImagePoint(e);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    strokingRef.current = true;
    onBeginStroke();
    lastRef.current = p;
    onStamp(p, p);
  };

  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!strokingRef.current || !lastRef.current) return;
    const p = toImagePoint(e);
    if (!p) return;
    onStamp(lastRef.current, p);
    lastRef.current = p;
  };

  const onUp = () => {
    strokingRef.current = false;
    lastRef.current = null;
  };

  const w = decoded?.data.width ?? 4;
  const h = decoded?.data.height ?? 3;
  const compareMode = showResult && brush === 'off';
  const percent = Math.max(0, Math.min(100, compare));

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`relative max-w-full overflow-hidden rounded-xl border border-[#2D3139] ${bg === 'transparent' && showResult ? 'bgr-checker' : 'bg-[#0F1115]'}`}
        style={{
          aspectRatio: `${w} / ${h}`,
          width: `min(100%, calc(62vh * ${w} / ${h}))`,
        }}
      >
        {srcUrl && (
          <img
            src={srcUrl}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain select-none"
            style={compareMode ? { clipPath: `inset(0 ${100 - percent}% 0 0)` } : undefined}
          />
        )}

        <canvas
          ref={canvasRef}
          aria-label={ar ? 'الصورة بعد إزالة الخلفية' : 'Image with background removed'}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className={`absolute inset-0 w-full h-full object-contain touch-none ${showResult ? '' : 'opacity-0 pointer-events-none'} ${brush !== 'off' ? 'cursor-crosshair' : ''}`}
        />

        {compareMode && (
          <div aria-hidden="true" className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow pointer-events-none" style={{ left: `${percent}%` }} />
        )}

        {busy && (
          <div className="absolute inset-0 bg-[#0F1115]/70 backdrop-blur-sm flex items-center justify-center p-6">
            <div className="w-full max-w-xs space-y-3 text-center">
              <Loader2 size={20} className="mx-auto text-emerald-300 animate-spin" />
              <p className="text-[11px] font-semibold text-gray-100">
                {phase === 'decoding' && (ar ? 'جارٍ تجهيز الصورة…' : 'Preparing the image…')}
                {phase === 'download' && (ar ? 'جارٍ تحميل النموذج (مرة واحدة فقط)…' : 'Loading the model (first time only)…')}
                {phase === 'compute' && (ar ? 'جارٍ فصل الشخصية عن الخلفية…' : 'Separating the subject from the background…')}
              </p>
              {phase !== 'decoding' && (
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden" dir="ltr">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-[width] duration-300" style={{ width: `${Math.round(ratio * 100)}%` }} />
                </div>
              )}
              {phase !== 'decoding' && <p className="text-[9px] font-mono text-gray-400" dir="ltr">{Math.round(ratio * 100)}%</p>}
            </div>
          </div>
        )}
      </div>

      {showResult && (
        <p className="text-[9px] font-mono text-gray-500">
          {brush !== 'off'
            ? (ar ? 'ارسم فوق الصورة: امسح لإزالة جزء، أو استعد لإرجاعه' : 'Paint on the image: erase to remove, restore to bring back')
            : (ar ? 'قارن قبل وبعد باستخدام شريط المقارنة' : 'Compare before and after with the slider')}
        </p>
      )}
    </div>
  );
}
