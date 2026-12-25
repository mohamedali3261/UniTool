import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpLeft, Monitor } from "lucide-react";
import { ColorInspector } from "../../components/ColorInspector";
import { SiteNavbar } from "../../components/SiteNavbar";
import { SiteAppearanceToggle, useSiteAppearance } from "../../hooks/useSiteAppearance";
import { normalizeHex } from "./colorUtils";
import { copy, CURATED_PRESETS, type Lang, type WebsiteTemplateId } from "./data";
import { usePaletteStudio } from "./usePaletteStudio";
import { WebsitePreview } from "./components/WebsitePreview";
import type { WebsiteMode } from "./websiteUtils";

function initialLanguage(): Lang {
  if (typeof window === "undefined") return "en";
  const shared = new URLSearchParams(window.location.search).get("lang");
  if (shared === "ar" || shared === "en") return shared;
  try { return localStorage.getItem("unitool-lang") === "ar" ? "ar" : "en"; } catch { return "en"; }
}

function queryParams(): URLSearchParams {
  return new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
}

function validTemplate(value: string | null): WebsiteTemplateId | undefined {
  return value && ["studio", "agency", "portfolio", "blog", "store", "marketplace"].includes(value) ? value as WebsiteTemplateId : undefined;
}
function validMode(value: string | null): WebsiteMode | undefined {
  return value === "light" || value === "dark" ? value : undefined;
}
function validDevice(value: string | null): "desktop" | "tablet" | "mobile" | undefined {
  return value === "desktop" || value === "tablet" || value === "mobile" ? value : undefined;
}

export default function PalettePreviewPage() {
  const { theme, toggleTheme } = useSiteAppearance("colors");
  const [lang, setLang] = useState<Lang>(initialLanguage);
  const studio = usePaletteStudio();
  const appliedQuery = useRef(false);
  const t = copy[lang];
  const params = queryParams();
  const template = validTemplate(params.get("template"));
  const mode = validMode(params.get("mode"));
  const device = validDevice(params.get("device"));
  const direction = params.get("dir") === "rtl" ? "rtl" : params.get("dir") === "ltr" ? "ltr" : lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    if (appliedQuery.current) return;
    appliedQuery.current = true;
    const requestedPreset = CURATED_PRESETS.find((preset) => preset.id === params.get("preset"));
    if (requestedPreset) {
      studio.applyPreset(requestedPreset.colors);
      return;
    }
    const value = params.get("palette");
    if (!value) return;
    const colors = value.split(",").map((color) => normalizeHex(color)).filter((color): color is string => Boolean(color));
    if (colors.length >= 3 && colors.length <= 8) studio.applyPreset(colors);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = `${t.previewPageTitle} — UniTool`;
    try { localStorage.setItem("unitool-lang", lang); } catch { /* In-memory fallback. */ }
  }, [lang, t.previewPageTitle]);

  const paletteQuery = encodeURIComponent(studio.palette.join(","));
  const studioHref = `/colors.html?lang=${lang}`;
  const portfolioHref = `/mohamed-ali.html?palette=${paletteQuery}&lang=${lang}`;

  return <div className="colors-page palette-preview-page" dir={lang === "ar" ? "rtl" : "ltr"}>
    <a className="skip-link" href="#main">{t.skip}</a>
    <SiteNavbar lang={lang} onToggleLang={() => setLang(lang === "ar" ? "en" : "ar")} actions={<SiteAppearanceToggle theme={theme} onToggle={toggleTheme} lang={lang} />} />
    <main id="main" className="colors-main">
      <section className="preview-page-header section-shell" aria-labelledby="preview-page-title">
        <div><span className="section-kicker"><Monitor size={14} />{t.websiteEyebrow}</span><h1 id="preview-page-title">{t.previewPageTitle}</h1><p>{t.previewPageDescription}</p></div>
        <div className="preview-page-links"><a className="studio-button secondary" href={studioHref}><ArrowLeft size={15} />{t.backToColorStudio}</a><a className="studio-button secondary" href={portfolioHref}>{lang === "ar" ? "افتح البروفايل" : "Open portfolio"}<ArrowUpLeft size={15} /></a></div>
      </section>
      <section className="preview-page-palette" aria-label={t.previewPaletteLabel}>
        <div className="preview-page-palette-heading"><span>{t.previewPaletteLabel}</span><select aria-label={t.presets} value="" onChange={(event) => { const preset = CURATED_PRESETS.find((item) => item.id === event.target.value); if (preset) studio.applyPreset(preset.colors); }}><option value="">{t.presets}</option>{CURATED_PRESETS.map((preset) => <option key={preset.id} value={preset.id} title={preset.sourceLabel?.[lang]}>{lang === "ar" ? preset.nameAr : preset.nameEn}</option>)}</select></div>
        <div className="preview-page-swatches" data-color-preview>{studio.palette.map((color, index) => <button type="button" key={`${color}-${index}`} data-color={color} data-copy-color={color} title={color} aria-label={`${lang === "ar" ? "انسخ" : "Copy"} ${color}`}><span style={{ backgroundColor: color }} /><code dir="ltr">{color}</code></button>)}</div>
      </section>
      <WebsitePreview studio={studio} lang={lang} standalone initialTemplate={template} initialMode={mode} initialDevice={device} direction={direction} />
    </main>
    <footer className="colors-footer"><div><strong>UniTool</strong><span>{t.footerTagline}</span></div><nav aria-label={t.footerHome}><a href={studioHref}>{t.backToColorStudio}<ArrowUpLeft size={14} /></a><a href="/index.html">{t.footerHome}<ArrowUpLeft size={14} /></a></nav></footer>
    <ColorInspector lang={lang} />
  </div>;
}
