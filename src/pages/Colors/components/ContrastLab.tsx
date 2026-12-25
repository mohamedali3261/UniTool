import { useEffect, useState, type CSSProperties } from "react";
import { ArrowLeftRight, Check, ShieldCheck, Sparkles, X } from "lucide-react";
import { contrastRatio, normalizeHex } from "../colorUtils";
import { copy, type Lang } from "../data";
import type { PaletteStudio } from "../usePaletteStudio";

function ColorSelect({
  id, label, value, colors, onChange,
}: {
  id: string; label: string; value: string; colors: string[]; onChange: (color: string) => void;
}) {
  return (
    <label className="contrast-field" htmlFor={id} data-color={value}>
      <span>{label}</span>
      <div className="contrast-select-wrap">
        <i data-color={value} style={{ backgroundColor: value }} />
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {colors.map((color, index) => <option key={`${color}-${index}`} value={color}>{color}</option>)}
          {!colors.includes(value) && <option value={value}>{value}</option>}
        </select>
      </div>
    </label>
  );
}

function CustomHex({
  label, pickerLabel, hexLabel, value, onChange,
}: {
  label: string; pickerLabel: string; hexLabel: string; value: string; onChange: (color: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <label className="custom-hex-field" data-color={value}>
      <span>{label}</span>
      <div>
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} aria-label={pickerLabel} />
        <input
          type="text"
          value={draft}
          dir="ltr"
          onChange={(event) => {
            setDraft(event.target.value);
            const color = normalizeHex(event.target.value);
            if (color) onChange(color);
          }}
          onBlur={() => setDraft(value)}
          data-copy-color={value}
          aria-label={hexLabel}
        />
      </div>
    </label>
  );
}

export function ContrastLab({ studio, lang }: { studio: PaletteStudio; lang: Lang }) {
  const t = copy[lang];
  const { palette, textColor, backgroundColor, setTextColor, setBackgroundColor, swapContrast, autoContrast } = studio;
  const ratio = contrastRatio(textColor, backgroundColor);
  const checks = [
    { label: t.aaNormal, threshold: 4.5 },
    { label: t.aaLarge, threshold: 3 },
    { label: t.aaaNormal, threshold: 7 },
    { label: t.aaaLarge, threshold: 4.5 },
  ];
  const colors = Array.from(new Set([...palette, textColor, backgroundColor]));

  return (
    <section className="contrast-section section-shell" id="contrast" aria-labelledby="contrast-title">
      <div className="section-heading-row">
        <div><span className="section-kicker">{t.contrastEyebrow}</span><h2 id="contrast-title">{t.contrastTitle}</h2><p>{t.contrastDescription}</p></div>
        <span className="section-icon"><ShieldCheck size={23} /></span>
      </div>
      <div className="contrast-layout">
        <div className="contrast-controls">
          <ColorSelect id="contrast-text-select" label={t.textColor} value={textColor} colors={colors} onChange={setTextColor} />
          <button className="swap-button" type="button" onClick={swapContrast} aria-label={t.swap} title={t.swap}><ArrowLeftRight size={18} /></button>
          <ColorSelect id="contrast-background-select" label={t.backgroundColor} value={backgroundColor} colors={colors} onChange={setBackgroundColor} />
          <div className="custom-hex-grid">
            <CustomHex label={t.textColor} pickerLabel={`${t.textColor} · ${t.editColor}`} hexLabel={`${t.textColor} · ${t.customColor}`} value={textColor} onChange={setTextColor} />
            <CustomHex label={t.backgroundColor} pickerLabel={`${t.backgroundColor} · ${t.editColor}`} hexLabel={`${t.backgroundColor} · ${t.customColor}`} value={backgroundColor} onChange={setBackgroundColor} />
          </div>
          <button className="studio-button secondary suggest-button" type="button" onClick={autoContrast}><Sparkles size={16} />{t.suggest}</button>
        </div>
        <div className="contrast-preview" data-color={backgroundColor} style={{ backgroundColor, color: textColor, "--preview-fg": textColor, "--preview-bg": backgroundColor } as CSSProperties}>
          <div className="preview-toolbar"><span>{t.preview}</span><span dir="ltr">{ratio.toFixed(2)}:1</span></div>
          <div className="preview-copy"><h3>{t.previewTitle}</h3><p>{t.previewBody}</p></div>
          <div className="preview-actions"><span className="preview-primary">{t.previewButton}</span><span className="preview-secondary">{t.previewSecondary}</span></div>
        </div>
      </div>
      <div className="contrast-result" aria-live="polite">
        <div className="ratio-block"><span>{t.ratio}</span><strong dir="ltr">{ratio.toFixed(2)}<small>:1</small></strong></div>
        <div className="wcag-grid">
          {checks.map((check) => {
            const passed = ratio >= check.threshold;
            return <div className={`wcag-item ${passed ? "is-pass" : "is-fail"}`} key={check.label}><span>{check.label}</span><b>{passed ? <Check size={13} /> : <X size={13} />}{passed ? t.pass : t.fail}</b></div>;
          })}
        </div>
      </div>
      <p className="wcag-note">{t.wcagNote}</p>
    </section>
  );
}
