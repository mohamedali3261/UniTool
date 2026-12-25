import { ArrowUpLeft, Copy } from "lucide-react";
import { CURATED_PRESETS } from "../../Colors/data";
import { copyText } from "../../Colors/exportUtils";
import type { PaletteStudio } from "../../Colors/usePaletteStudio";
import { copy, type Lang } from "../data";

export function PaletteControls({ studio, lang }: { studio: PaletteStudio; lang: Lang }) {
  const t = copy[lang];
  const previewHref = `/palette-preview.html?palette=${encodeURIComponent(studio.palette.join(","))}&lang=${lang}`;
  const fields = studio.palette.map((_, index) => ({ index, label: index === 0 ? t.primaryColor : index === 1 ? t.secondaryColor : index === 2 ? t.accentColor : `${t.colorLabel} ${index + 1}` }));
  const presetLabel = (preset: (typeof CURATED_PRESETS)[number]) => {
    const name = lang === "ar" ? preset.nameAr : preset.nameEn;
    if (!preset.provenance) return name;
    const provenance = preset.provenance === "official" ? (lang === "ar" ? "رسمي" : "official") : (lang === "ar" ? "مرجع ثالث" : "third-party");
    return `${name} · ${provenance}`;
  };
  return <div className="pf-palette-controls" id="palette-lab" data-color-preview>
    <div className="pf-palette-heading"><div><span>{t.paletteTitle}</span><p>{t.paletteDescription}</p></div><div className="pf-palette-swatches">{studio.palette.map((color, index) => <i key={`${color}-${index}`} data-color={color} style={{ backgroundColor: color }} />)}</div></div>
    <div className="pf-color-fields">{fields.map((field) => <label key={field.index} data-color={studio.palette[field.index]}><span>{field.label}</span><div><input type="color" value={studio.palette[field.index]} onChange={(event) => studio.updateColor(field.index, event.target.value)} aria-label={field.label} /><code data-copy-color={studio.palette[field.index]} dir="ltr">{studio.palette[field.index]}</code><button type="button" className="pf-copy-color" aria-label={`${lang === "ar" ? "انسخ" : "Copy"} ${studio.palette[field.index]}`} title={lang === "ar" ? "انسخ HEX" : "Copy HEX"} onClick={(event) => { event.preventDefault(); event.stopPropagation(); void copyText(studio.palette[field.index]); }}><Copy size={11} /></button></div></label>)}</div>
    <div className="pf-palette-actions"><select aria-label={t.paletteTitle} value="" onChange={(event) => { const preset = CURATED_PRESETS.find((item) => item.id === event.target.value); if (preset) studio.applyPreset(preset.colors); }}><option value="">{t.paletteTitle}</option>{CURATED_PRESETS.map((preset) => <option key={preset.id} value={preset.id} title={preset.sourceLabel?.[lang]}>{presetLabel(preset)}</option>)}</select><a className="pf-preview-page-link" href={previewHref}>{t.openPreviewPage}<ArrowUpLeft size={13} /></a><a href="/colors.html#palette-templates">{t.openColorStudio}<ArrowUpLeft size={13} /></a></div>
  </div>;
}
