import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import './before-after.css';

interface Props {
  lang: 'ar' | 'en';
  original: string;
  cutout: string;
  width: number;
  height: number;
}

/**
 * Static before/after for the home page. Drag the divider, or use the arrow
 * keys. The original is on the left and the cut-out on the right, both clipped
 * to the divider so the two sides line up exactly.
 */
export function BeforeAfter({ lang, original, cutout, width, height }: Props) {
  const ar = lang === 'ar';
  const [pct, setPct] = useState(50);
  const wrap = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  const setFromX = (clientX: number) => {
    const el = wrap.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPct(Math.max(0, Math.min(100, Math.round(((clientX - r.left) / r.width) * 100))));
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    setFromX(e.clientX);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => { if (dragging.current) setFromX(e.clientX); };
  const onUp = () => { dragging.current = false; };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { setPct(p => Math.max(0, p - 5)); e.preventDefault(); }
    if (e.key === 'ArrowRight') { setPct(p => Math.min(100, p + 5)); e.preventDefault(); }
  };

  return (
    <div
      ref={wrap}
      className="ba-wrap bgr-checker"
      style={{ aspectRatio: `${width} / ${height}` }}
      role="slider"
      tabIndex={0}
      aria-label={ar ? 'قبل وبعد' : 'Before and after'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
    >
      <img src={original} alt={ar ? 'الصورة الأصلية' : 'Original photo'} draggable={false}
        className="ba-layer" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }} />
      <img src={cutout} alt={ar ? 'بعد إزالة الخلفية' : 'Background removed'} draggable={false}
        className="ba-layer" style={{ clipPath: `inset(0 0 0 ${pct}%)` }} />
      <div className="ba-divider" style={{ left: `${pct}%` }} aria-hidden="true">
        <span className="ba-knob">‹ ›</span>
      </div>
      <span className="ba-tag" style={{ left: 12 }}>{ar ? 'قبل' : 'Before'}</span>
      <span className="ba-tag" style={{ right: 12 }}>{ar ? 'بعد' : 'After'}</span>
    </div>
  );
}
