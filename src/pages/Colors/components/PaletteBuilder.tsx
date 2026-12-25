import type { CSSProperties } from "react";
import { Copy, Lock, LockOpen, Palette, Plus, RotateCcw } from "lucide-react";
import { copyText } from "../exportUtils";
import { hexToRgb, readableInk } from "../colorUtils";
import { BRAND_PRESETS, copy, type Lang } from "../data";
import type { PaletteStudio } from "../usePaletteStudio";
import { StudioHero } from "./StudioHero";

export function PaletteBuilder({ studio, lang, notify }: { studio: PaletteStudio; lang: Lang; notify: (message: string) => void }) {
  const t = copy[lang];
  const {
    palette, count, locked, selectedIndex, changeCount, updateColor, toggleLock,
    setSelectedIndex, applyPreset, reset, setTextColor, setBackgroundColor,
  } = studio;

  const copyValue = async (value: string) => {
    const copied = await copyText(value);
    notify(copied ? t.copied : t.copyFailed);
  };
  const presetLabel = (preset: (typeof BRAND_PRESETS)[number]) => lang === "ar" ? preset.nameAr : preset.nameEn;

  return <section className="palette-builder section-shell" aria-labelledby="palette-title">
    <StudioHero palette={palette} lang={lang} />

    <div className="studio-toolbar curated-toolbar" aria-label={t.presets}>
      <label className="toolbar-field curated-field">
        <span>{t.presets}</span>
        <select value="" onChange={(event) => { const preset = BRAND_PRESETS.find((item) => item.id === event.target.value); if (preset) applyPreset(preset.colors); }} aria-label={t.presets}>
          <option value="">{t.presets}</option>
          {BRAND_PRESETS.map((preset) => <option key={preset.id} value={preset.id}>{presetLabel(preset)}</option>)}
        </select>
      </label>
      <label className="toolbar-field compact-field">
        <span>{t.sizeLabel}</span>
        <select value={count} onChange={(event) => changeCount(Number(event.target.value))}>
          {[3, 4, 5, 6, 7, 8].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
      <p className="curated-toolbar-note">{t.templatesDescription}</p>
    </div>

    <div className="palette-section-heading">
      <div><span className="section-kicker">{t.yourPalette}</span><h2>{t.paletteHint}</h2></div>
      <div className="palette-heading-actions">
        <button className="studio-button secondary" type="button" onClick={() => void copyValue(palette.join("\n"))}><Copy size={15} />{t.copyPalette}</button>
        <button className="icon-button" type="button" onClick={reset} aria-label={t.reset} title={t.reset}><RotateCcw size={17} /></button>
      </div>
    </div>

    <div className="preset-row" data-color-preview aria-label={t.presets}>
      <span>{t.presets}</span>
      {BRAND_PRESETS.slice(0, 3).map((preset) => <button type="button" key={preset.id} onClick={() => applyPreset(preset.colors)} className="preset-button">
        <span className="preset-dots">{preset.colors.slice(0, 3).map((color) => <i key={color} data-color={color} style={{ backgroundColor: color }} />)}</span>
        {presetLabel(preset)}
      </button>)}
      <a className="preset-view-all" href="#palette-templates">{t.viewAllTemplates}</a>
    </div>

    <div className="palette-grid" data-color-preview style={{ "--palette-count": palette.length } as CSSProperties}>
      {palette.map((color, index) => {
        const rgb = hexToRgb(color);
        const isLocked = Boolean(locked[index]);
        return <article className={`palette-swatch ${selectedIndex === index ? "is-selected" : ""}`} key={index}>
          <div className="swatch-visual" data-color={color} style={{ backgroundColor: color, color: readableInk(color) }}>
            <button type="button" className="swatch-select" onClick={() => setSelectedIndex(index)} aria-label={`${t.editColor}: ${color}`} aria-pressed={selectedIndex === index}>
              <span className="swatch-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="swatch-hex" data-copy-color={color} dir="ltr">{color}</span>
            </button>
            <button type="button" className={`swatch-lock ${isLocked ? "is-locked" : ""}`} onClick={() => toggleLock(index)} aria-label={isLocked ? t.unlockColor : t.lockColor} aria-pressed={isLocked} title={isLocked ? t.unlock : t.lockColor}>{isLocked ? <Lock size={15} /> : <LockOpen size={15} />}</button>
          </div>
          <div className="swatch-details">
            <div><strong data-copy-color={color} dir="ltr">{color}</strong><span dir="ltr">rgb({rgb.r}, {rgb.g}, {rgb.b})</span></div>
            <div className="swatch-actions">
              <label className="swatch-edit" title={t.editColor}><input type="color" value={color} onChange={(event) => updateColor(index, event.target.value)} aria-label={`${t.editColor} ${color}`} /><Palette size={15} /></label>
              <button type="button" onClick={() => void copyValue(color)} aria-label={`${t.copy} ${color}`} title={t.copy}><Copy size={15} /></button>
            </div>
          </div>
          <div className="swatch-use"><button type="button" onClick={() => setTextColor(color)}>{t.useText}</button><button type="button" onClick={() => setBackgroundColor(color)}>{t.useBackground}</button></div>
        </article>;
      })}
    </div>
    <div className="palette-footnote"><Lock size={13} />{t.paletteHint}<span><Plus size={13} />{t.colorRange}</span></div>
  </section>;
}
