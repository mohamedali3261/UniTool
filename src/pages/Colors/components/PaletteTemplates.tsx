import { ArrowUpLeft, ExternalLink, Palette } from "lucide-react";
import { BRAND_PRESETS, copy, PRESETS, type Lang, type PalettePreset } from "../data";
import type { PaletteStudio } from "../usePaletteStudio";

function TemplateGrid({ presets, studio, lang, notify }: { presets: PalettePreset[]; studio: PaletteStudio; lang: Lang; notify: (message: string) => void }) {
  const t = copy[lang];
  return <div className="template-grid" data-color-preview>{presets.map((preset, index) => {
    const name = lang === "ar" ? preset.nameAr : preset.nameEn;
    return <article className="template-card" key={preset.id}>
      <div className="template-colors">{preset.colors.map((color, colorIndex) => <button type="button" key={`${color}-${colorIndex}`} data-color={color} data-copy-color={color} title={color} aria-label={`${lang === "ar" ? "انسخ" : "Copy"} ${color}`} style={{ backgroundColor: color }} />)}</div>
      <div className="template-card-info"><span>{String(index + 1).padStart(2, "0")}</span><h3>{name}</h3>{preset.provenance && <span className={`template-provenance ${preset.provenance}`}>{preset.provenance === "official" ? t.officialSource : t.thirdPartySource}</span>}</div>
      {preset.sourceUrl && <a className="template-source" href={preset.sourceUrl} target="_blank" rel="noreferrer" title={preset.sourceLabel?.[lang] || t.sourceLabel}><ExternalLink size={12} /><span>{preset.sourceLabel?.[lang] || t.sourceLabel}</span></a>}
      <button type="button" onClick={() => { studio.applyPreset(preset.colors); notify(t.templateApplied); }}>{t.useTemplate}<ArrowUpLeft size={13} /></button>
    </article>;
  })}</div>;
}

export function PaletteTemplates({ studio, lang, notify }: { studio: PaletteStudio; lang: Lang; notify: (message: string) => void }) {
  const t = copy[lang];
  return <section className="templates-section section-shell" id="palette-templates" aria-labelledby="templates-title">
    <div className="section-heading-row"><div><span className="section-kicker"><Palette size={14} />{t.templatesEyebrow}</span><h2 id="templates-title">{t.templatesTitle}</h2><p>{t.templatesDescription}</p></div></div>
    <TemplateGrid presets={BRAND_PRESETS} studio={studio} lang={lang} notify={notify} />
    <div className="section-heading-row original-library-heading"><div><h3>{t.originalLibraryTitle}</h3><p>{t.originalLibraryDescription}</p></div></div>
    <TemplateGrid presets={PRESETS} studio={studio} lang={lang} notify={notify} />
  </section>;
}
