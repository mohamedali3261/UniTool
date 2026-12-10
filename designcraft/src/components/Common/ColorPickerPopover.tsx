import { FloatingPopover } from './FloatingPopover';
import React, { useEffect, useRef, useState } from 'react';
import { COLOR_PALETTES } from '../../data/presets';
import { useDcLang } from '../../hooks/useDcLang';
import { Check, Pipette } from 'lucide-react';

interface ColorPickerPopoverProps {
  label: string;
  color: string;
  onChange: (color: string) => void;
  allowTransparent?: boolean;
  /** When provided, gradient swatches apply a real gradient instead of its first stop. */
  onApplyGradient?: (stops: string[]) => void;
}

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const isValidColor = (value: string) =>
  value === 'transparent' || HEX_RE.test(value);

export const ColorPickerPopover: React.FC<ColorPickerPopoverProps> = ({
  label,
  color,
  onChange,
  allowTransparent = true,
  onApplyGradient
}) => {
  const { lang, t } = useDcLang();
  const trigger = useRef<HTMLButtonElement>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const readRecent = () => { try { const values = JSON.parse(localStorage.getItem('designcraft-recent-colors') || '[]'); return Array.isArray(values) ? values.filter((c: unknown) => typeof c === 'string' && HEX_RE.test(c)).slice(0, 8) : []; } catch { return []; } };
  const remember = (value: string) => {
    if (!HEX_RE.test(value)) return;
    const next = [value, ...readRecent().filter(c => c.toLowerCase() !== value.toLowerCase())].slice(0, 8);
    setRecent(next);
    try { localStorage.setItem('designcraft-recent-colors', JSON.stringify(next)); } catch { /* editing still works without storage */ }
  };
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(color || '');
  const [invalid, setInvalid] = useState(false);

  const isTransparent = !color || color === 'transparent';

  useEffect(() => {
    if (!isOpen) setDraft(color || '');
  }, [color, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDraft(color || '');
        setInvalid(false);
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, color]);

  const open = () => {
    setRecent(readRecent());
    setDraft(color || '');
    setInvalid(false);
    setIsOpen((prev) => !prev);
  };

  const close = () => {
    setDraft(color || '');
    setInvalid(false);
    setIsOpen(false);
  };

  const commitDraft = () => {
    const next = draft.trim();
    if (!isValidColor(next) || (next === 'transparent' && !allowTransparent)) {
      setInvalid(true);
      return;
    }
    remember(next);
    onChange(next);
    setIsOpen(false);
    trigger.current?.focus();
  };

  const pick = (nextColor: string) => {
    remember(nextColor);
    onChange(nextColor);
    close();
    trigger.current?.focus();
  };

  const applyGradient = (stops: string[]) => {
    if (onApplyGradient) {
      onApplyGradient(stops);
    } else {
      onChange(stops[0]);
    }
    stops.forEach(remember);
    close();
    trigger.current?.focus();
  };

  return (
    <div className="relative min-w-0">
      <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5 font-medium">
        <span className="min-w-0 truncate">{label}</span>
        <span className="font-mono uppercase text-[11px] text-slate-400">
          {isTransparent ? t.colorTransparent : color}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          ref={trigger}
          onClick={open}
          aria-expanded={isOpen}
          aria-label={label}
          className="min-w-0 flex-1 flex items-center gap-2 px-2 py-1.5 bg-[var(--fg-subtle,#383838)] border border-[var(--fg-border,#3e3e3e)] hover:border-[#438c6f] rounded-md transition text-left text-[11px]"
        >
          <div
            className="w-4 h-4 rounded border border-white/20 shadow-inner shrink-0"
            style={{
              backgroundColor: isTransparent ? 'transparent' : color,
              backgroundImage: isTransparent
                ? 'repeating-conic-gradient(#525252 0% 25%, #2e2e2e 0% 50%) 50% / 8px 8px'
                : 'none'
            }}
          />
          <span className="truncate text-[var(--fg-ink,#ffffff)] font-mono">
            {isTransparent ? t.colorTransparent : color}
          </span>
        </button>

        <label
          className="relative p-1.5 bg-[var(--fg-subtle,#383838)] border border-[var(--fg-border,#3e3e3e)] hover:border-[#438c6f] rounded-md cursor-pointer transition text-[var(--fg-muted,#b3b3b3)] hover:text-[#85ccac] shrink-0"
          title={label}
        >
          <Pipette className="w-3.5 h-3.5" strokeWidth={1.5} />
          <input
            type="color"
            aria-label={`${label} — ${lang === 'ar' ? 'منتقي النظام' : 'System picker'}`}
            value={/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color) ? color.slice(0, 7) : /^#[0-9a-f]{3}$/i.test(color) ? '#' + color.slice(1).split('').map(c => c + c).join('') : '#24795E'}
            onChange={(e) => { remember(e.target.value); onChange(e.target.value); }}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>
      </div>

      {isOpen && (
        <FloatingPopover anchor={trigger} label={`${lang === 'ar' ? 'اختيار اللون' : 'Choose color'}: ${label}`} onClose={close} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2"><h4 className="min-w-0 truncate text-sm font-semibold">{label}</h4><button type="button" onClick={() => { close(); trigger.current?.focus(); }} className="rounded-lg bg-[#383838] px-2 py-1 text-xs">{lang === 'ar' ? 'إغلاق' : 'Close'}</button></div>
            {recent.length > 0 && <div><p className="mb-2 text-xs text-slate-300">{lang === 'ar' ? 'ألوان استخدمتها مؤخرًا' : 'Recently used colors'}</p><div className="flex flex-wrap gap-2">{recent.map(c => <button type="button" key={c} title={c} aria-label={`${lang === 'ar' ? 'لون سابق' : 'Recent color'} ${c}`} onClick={() => pick(c)} style={{ backgroundColor: c }} className="h-6 w-6 rounded-md border border-white/30" />)}</div></div>}
            <div className="text-xs font-semibold text-slate-300">{t.colorPaletteQuick}</div>

            <div className="grid grid-cols-8 gap-1.5 max-h-36 overflow-y-auto pr-1 no-scrollbar">
              {allowTransparent && (
                <button
                  type="button"
                  title={t.colorTransparent}
                  aria-label={t.colorTransparent}
                  onClick={() => pick('transparent')}
                  className={`w-6 h-6 rounded-md border transition relative overflow-hidden ${
                    color === 'transparent'
                      ? 'ring-2 ring-[#438c6f] border-white'
                      : 'border-slate-600'
                  }`}
                  style={{
                    backgroundImage:
                      'repeating-conic-gradient(#525252 0% 25%, #2e2e2e 0% 50%) 50% / 6px 6px'
                  }}
                />
              )}
              {COLOR_PALETTES.solids.map((c) => {
                const isSelected = color?.toLowerCase() === c.toLowerCase();
                return (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    aria-label={c}
                    onClick={() => pick(c)}
                    className={`w-6 h-6 rounded-md border transition flex items-center justify-center ${
                      isSelected
                        ? 'ring-2 ring-[#438c6f] scale-110 border-white shadow-lg'
                        : 'border-black/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3 h-3 stroke-[3] ${
                          c.toUpperCase() === '#FFFFFF' ? 'text-slate-900' : 'text-white'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-300">
                {t.colorGradientsTitle}
              </div>
              <div className="grid grid-cols-6 gap-1.5 max-h-24 overflow-y-auto no-scrollbar">
                {COLOR_PALETTES.gradients.map((g) => {
                  const name = lang === 'ar' ? g.nameAr : g.name;
                  return (
                    <button
                      key={g.name}
                      type="button"
                      title={`${name} — ${stopsLabel(g.stops)}`}
                      aria-label={name}
                      onClick={() => applyGradient(g.stops)}
                      className="w-full h-6 rounded-md border border-white/15 hover:scale-105 transition shadow-xs"
                      style={{ background: g.gradient }}
                    />
                  );
                })}
              </div>
              <p className="text-[9px] text-slate-400">{onApplyGradient ? (lang === 'ar' ? 'اختر تدرجًا لتطبيق جميع ألوانه.' : 'Choose a gradient to apply all of its colors.') : t.colorGradientHint}</p>
            </div>

            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <input
                type="text"
                dir="ltr"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setInvalid(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitDraft();
                  } else if (e.key === 'Escape') {
                    close();
                  }
                }}
                placeholder="#000000"
                aria-label={`${label} HEX`}
                aria-invalid={invalid}
                className={`w-full bg-[#1e1e1e] border rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono text-left focus:outline-none transition ${
                  invalid
                    ? 'border-rose-500 focus:border-rose-400'
                    : 'border-[#3e3e3e] focus:border-[#438c6f]'
                }`}
              />
              <div className="flex items-center gap-2">
                {invalid && (
                  <span role="alert" className="min-w-0 flex-1 text-[11px] text-rose-300">{t.colorInvalid}</span>
                )}
                <button
                  type="button"
                  onClick={commitDraft}
                  className="ms-auto px-3 py-1.5 bg-[#24795e] hover:bg-[#1d634b] text-white rounded-lg text-xs font-medium transition"
                >
                  {t.colorApply}
                </button>
              </div>
            </div>
          </div>
        </FloatingPopover>
      )}
    </div>
  );
};

function stopsLabel(stops: string[]) {
  return stops.join(' → ');
}
