import { useEffect, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { BgChoice } from './Toolbar';
import { applyAlpha } from '../utils/alpha';
import type { Decoded } from '../utils/remove';
import './bgr.css';

export type BrushMode = 'off' | 'erase' | 'restore';

interface StageProps {
  ar: boolean;
  srcUrl: string;
  ready: boolean;
  decoded: Decoded | null;
  alpha: Uint8ClampedArray | null;
  showMask: boolean;
  busy: boolean;
  width: number;
  height: number;
  bg: BgChoice;
  compare: number;
  onCompare: (v: number) => void;
  brush: BrushMode;
  canvasRef: MutableRefObject<HTMLCanvasElement | null>;
  onBeginStroke: () => void;
  onStamp: (from: { x: number; y: number }, to: { x: number; y: number }) => void;
}

/**
 * Before/after stage. The original photo is clipped to the left of the divider
 * and the cut-out is clipped to the right, so both sides are exact. Dragging
 * anywhere moves the divider. With the brush on, the cut-out fills the frame
 * and strokes paint on it in image pixels.
 */
export function Stage({
  ar, srcUrl, ready, decoded, alpha, showMask, busy, width, height, bg, compare, onCompare, brush, canvasRef,
  onBeginStroke, onStamp,
}: StageProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const offRef = useRef<HTMLCanvasElement | null>(null);

  // Compose the cut-out: photo pixels with the refined mask, over the chosen background.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !decoded || !alpha) return;
    const { width: w, height: h } = decoded.data;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (!offRef.current) offRef.current = document.createElement('canvas');
    const off = offRef.current;
    if (off.width !== w || off.height !== h) { off.width = w; off.height = h; }
    const out = new ImageData(w, h);
    if (showMask) {
      // Mask view: the alpha as grey on black, to check edges precisely.
      for (let i = 0, p = 0; i < alpha.length; i++, p += 4) {
        out.data[p] = out.data[p + 1] = out.data[p + 2] = alpha[i];
        out.data[p + 3] = 255;
      }
    } else {
      applyAlpha(decoded.data.data, alpha, out.data);
    }
    off.getContext('2d')?.putImageData(out, 0, 0);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    if (bg !== 'transparent' && !showMask) {
      ctx.fillStyle = bg === 'white' ? '#ffffff' : '#000000';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(off, 0, 0);
  }, [alpha, decoded, bg, canvasRef, showMask]);
  const strokingRef = useRef(false);
  const draggingDivider = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const brushOn = brush !== 'off' && ready;
  const pct = Math.max(0, Math.min(100, compare));

  const toImagePoint = (e: ReactPointerEvent<HTMLElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const setFromPointer = (clientX: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    onCompare(Math.round(((clientX - rect.left) / rect.width) * 100));
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (brushOn) {
      const p = toImagePoint(e);
      if (!p) return;
      strokingRef.current = true;
      onBeginStroke();
      lastRef.current = p;
      onStamp(p, p);
    } else {
      draggingDivider.current = true;
      setFromPointer(e.clientX);
    }
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingDivider.current) { setFromPointer(e.clientX); return; }
    if (!strokingRef.current || !lastRef.current) return;
    const p = toImagePoint(e);
    if (!p) return;
    onStamp(lastRef.current, p);
    lastRef.current = p;
  };

  const onUp = () => {
    strokingRef.current = false;
    draggingDivider.current = false;
    lastRef.current = null;
  };

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!ready || brushOn) return;
    if (e.key === 'ArrowLeft') { onCompare(Math.max(0, pct - 5)); e.preventDefault(); }
    if (e.key === 'ArrowRight') { onCompare(Math.min(100, pct + 5)); e.preventDefault(); }
  };

  return (
    <div
      ref={wrapRef}
      role={ready && !brushOn ? 'slider' : undefined}
      aria-label={ar ? 'قبل وبعد' : 'Before and after'}
      aria-valuenow={ready && !brushOn ? pct : undefined}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={ready && !brushOn ? 0 : -1}
      onKeyDown={onKey}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      className={cn(
        'bgr-stage relative mx-auto overflow-hidden rounded-2xl border border-[#2D3139] select-none',
        bg === 'transparent' && ready ? 'bgr-checker' : 'bg-[#0F1115]',
        ready && !brushOn ? 'cursor-ew-resize' : '',
      )}
      style={{ aspectRatio: `${width} / ${height}`, width: `min(100%, calc(72vh * ${width} / ${height}))` }}
    >
      {/* Original, on the left of the divider. Blurred while processing. */}
      <img
        src={srcUrl}
        alt=""
        draggable={false}
        hidden={showMask}
        className={cn(
          'bgr-layer absolute inset-0 w-full h-full object-contain pointer-events-none transition-[filter] duration-500',
          busy && 'bgr-blur',
        )}
        style={ready && !brushOn ? { clipPath: `inset(0 ${100 - pct}% 0 0)` } : undefined}
      />

      {/* Cut-out, on the right of the divider. */}
      <canvas
        ref={canvasRef}
        aria-label={ar ? 'الصورة بعد إزالة الخلفية' : 'Image with background removed'}
        className={cn(
          'bgr-layer absolute inset-0 w-full h-full object-contain',
          !ready && 'opacity-0',
          brushOn ? 'cursor-crosshair touch-none' : 'pointer-events-none',
        )}
        style={ready && !brushOn ? { clipPath: `inset(0 0 0 ${pct}%)` } : undefined}
      />

      {ready && !brushOn && (
        <>
          <div aria-hidden="true" className="bgr-divider" style={{ left: `${pct}%` }}>
            <span className="bgr-knob">
              <span className="bgr-knob-arrows" aria-hidden="true">‹ ›</span>
            </span>
          </div>
          <span className="bgr-tag bgr-tag-before" style={{ left: 10 }}>{ar ? 'قبل' : 'Before'}</span>
          <span className="bgr-tag bgr-tag-after" style={{ right: 10 }}>{ar ? 'بعد' : 'After'}</span>
        </>
      )}

      {busy && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/10">
          <span className="w-10 h-10 rounded-full bg-[#0F1115]/80 flex items-center justify-center shadow-lg">
            <Loader2 size={18} className="text-emerald-300 animate-spin" />
          </span>
        </div>
      )}
    </div>
  );
}
