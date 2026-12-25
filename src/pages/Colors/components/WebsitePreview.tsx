import { useState, type CSSProperties } from "react";
import { ArrowUpLeft, Monitor, Moon, Smartphone, Sparkles, Sun, Tablet } from "lucide-react";
import { readableInk } from "../colorUtils";
import { copy, WEBSITE_TEMPLATES, type Lang, type WebsiteTemplateId } from "../data";
import { getWebsiteTheme, type WebsiteMode } from "../websiteUtils";
import type { PaletteStudio } from "../usePaletteStudio";
import { StudioLayout } from "./website/StudioLayout";
import { EditorialLayout } from "./website/EditorialLayout";
import { StoreLayout } from "./website/StoreLayout";

type Device = "desktop" | "tablet" | "mobile";

interface WebsitePreviewProps {
  studio: PaletteStudio;
  lang: Lang;
  standalone?: boolean;
  initialTemplate?: WebsiteTemplateId;
  initialMode?: WebsiteMode;
  initialDevice?: Device;
  direction?: "ltr" | "rtl";
}

export function WebsitePreview({ studio, lang, standalone = false, initialTemplate = "studio", initialMode = "light", initialDevice = "desktop", direction }: WebsitePreviewProps) {
  const t = copy[lang];
  const [device, setDevice] = useState<Device>(initialDevice);
  const [mode, setMode] = useState<WebsiteMode>(initialMode);
  const [template, setTemplate] = useState<WebsiteTemplateId>(initialTemplate);
  const theme = getWebsiteTheme(studio.palette, mode);
  const previewHref = `/palette-preview.html?palette=${encodeURIComponent(studio.palette.join(","))}&lang=${lang}&template=${template}&mode=${mode}&device=${device}&dir=${direction || (lang === "ar" ? "rtl" : "ltr")}`;
  const variables = {
    "--web-primary": theme.primary,
    "--web-secondary": theme.secondary,
    "--web-background": theme.background,
    "--web-surface": theme.surface,
    "--web-text": theme.text,
    "--web-on-primary": theme.onPrimary,
    "--web-on-secondary": readableInk(theme.secondary),
    "--web-on-surface": theme.onSurface,
  } as CSSProperties;
  const renderLayout = () => {
    const layoutDirection = direction || (lang === "ar" ? "rtl" : "ltr");
    if (template === "studio") return <StudioLayout theme={theme} lang={lang} direction={layoutDirection} />;
    if (template === "store" || template === "marketplace") return <StoreLayout theme={theme} lang={lang} variant={template} direction={layoutDirection} />;
    return <EditorialLayout theme={theme} lang={lang} variant={template} direction={layoutDirection} />;
  };

  return (
    <section className="website-section section-shell" id="website-preview" aria-labelledby="website-title">
      <div className="section-heading-row website-heading">
        <div><span className="section-kicker">{t.websiteEyebrow}</span><h2 id="website-title">{t.websiteTitle}</h2><p>{t.websiteDescription}</p></div>
        <div className="website-preview-tools">
          {!standalone && <a className="studio-button secondary preview-page-link" href={previewHref}><Monitor size={15} />{t.openPreviewPage}</a>}
          <div className="device-switch" role="group" aria-label={t.websiteDeviceLabel}>
            {(["desktop", "tablet", "mobile"] as Device[]).map((item) => {
              const Icon = item === "desktop" ? Monitor : item === "tablet" ? Tablet : Smartphone;
              const label = item === "desktop" ? t.websiteDesktop : item === "tablet" ? t.websiteTablet : t.websiteMobile;
              return <button type="button" key={item} className={device === item ? "is-active" : ""} onClick={() => setDevice(item)} aria-label={label} aria-pressed={device === item} title={label}><Icon size={16} /><span>{label}</span></button>;
            })}
          </div>
          <div className="preview-mode-switch" role="group" aria-label={t.websiteModeLabel}>
            <button type="button" className={mode === "light" ? "is-active" : ""} onClick={() => setMode("light")} aria-pressed={mode === "light"}><Sun size={14} />{t.websiteLight}</button>
            <button type="button" className={mode === "dark" ? "is-active" : ""} onClick={() => setMode("dark")} aria-pressed={mode === "dark"}><Moon size={14} />{t.websiteDark}</button>
          </div>
        </div>
      </div>
      <div className="website-template-picker"><span>{t.websiteTemplateLabel}</span><div className="website-template-tabs" role="group" aria-label={t.websiteTemplateLabel}>{WEBSITE_TEMPLATES.map((item) => <button type="button" key={item.id} className={template === item.id ? "is-active" : ""} onClick={() => setTemplate(item.id)} aria-pressed={template === item.id}>{lang === "ar" ? item.nameAr : item.nameEn}</button>)}</div></div>
      <div className={`browser-frame device-${device} template-${template}`} data-color-preview dir={direction || (lang === "ar" ? "rtl" : "ltr")} style={variables}>
        <div className="browser-chrome"><div className="browser-dots">{studio.palette.slice(0, 3).map((color, index) => <i key={`${color}-${index}`} data-color={color} style={{ backgroundColor: color }} />)}</div><div className="browser-address" dir="ltr">https://your-site.com</div><span className="browser-live"><i />{t.websiteLive}</span></div>
        {renderLayout()}
      </div>
      <div className="website-preview-note"><Sparkles size={14} /><span>{t.websitePreviewHint}</span><a href={standalone ? `/colors.html?lang=${lang}#export` : "#export-title"}>{t.websiteCodeLink}<ArrowUpLeft size={13} /></a></div>
    </section>
  );
}
