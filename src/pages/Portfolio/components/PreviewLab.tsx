import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Copy, Download, Monitor, Moon, Sun, X } from "lucide-react";
import { copy as colorCopy, WEBSITE_TEMPLATES, type WebsiteTemplateId } from "../../Colors/data";
import { getWebsiteTheme, type WebsiteMode } from "../../Colors/websiteUtils";
import { copyText, downloadText } from "../../Colors/exportUtils";
import type { PaletteStudio } from "../../Colors/usePaletteStudio";
import { copy, type Lang } from "../data";
import { buildPreviewDocument, type PreviewAccessibility, type PreviewDirection } from "../previewUtils";
import { previewUiCopy } from "../previewLabCopy";
import { screenshotIframe } from "../previewExport";
import { AccessibilityReport } from "./AccessibilityReport";
import { ComparisonControls } from "./ComparisonControls";
import { PreviewFrame } from "./PreviewFrame";
import { TemplateGallery } from "./TemplateGallery";

interface PreviewSettings {
  template: WebsiteTemplateId;
  viewport: number;
  mode: WebsiteMode;
  compare: boolean;
  direction: PreviewDirection;
  compareTemplate: WebsiteTemplateId;
  compareMode: WebsiteMode;
  accessibility: PreviewAccessibility;
}

const STORAGE_KEY = "unitool.portfolio.preview.v1";
const templateIds = WEBSITE_TEMPLATES.map((template) => template.id);
const fallback: PreviewSettings = { template: "studio", viewport: 1100, mode: "light", compare: false, direction: "ltr", compareTemplate: "agency", compareMode: "dark", accessibility: { accent: false, targets: false } };

function validTemplate(value: unknown): WebsiteTemplateId | null {
  return typeof value === "string" && templateIds.includes(value as WebsiteTemplateId) ? value as WebsiteTemplateId : null;
}
function validMode(value: unknown): WebsiteMode | null {
  return value === "light" || value === "dark" ? value : null;
}
function readSettings(lang: Lang): PreviewSettings {
  if (typeof window === "undefined") return { ...fallback, direction: lang === "ar" ? "rtl" : "ltr" };
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const params = new URLSearchParams(window.location.search);
    const template = validTemplate(params.get("template") || stored.template) || fallback.template;
    const mode = validMode(params.get("mode") || stored.mode) || fallback.mode;
    const compareTemplate = validTemplate(params.get("compareTemplate") || stored.compareTemplate) || (template === "agency" ? "studio" : "agency");
    const compareMode = validMode(params.get("compareMode") || stored.compareMode) || (mode === "light" ? "dark" : "light");
    const savedDirection = params.get("dir") || stored.direction;
    const direction = savedDirection ? (savedDirection === "rtl" ? "rtl" : "ltr") : (lang === "ar" ? "rtl" : "ltr");
    const viewport = Number(params.get("viewport") || stored.viewport || fallback.viewport);
    const fixAccent = params.has("fixAccent") ? params.get("fixAccent") === "1" : Boolean(stored.accessibility?.accent);
    const fixTargets = params.has("fixTargets") ? params.get("fixTargets") === "1" : Boolean(stored.accessibility?.targets);
    return {
      template,
      viewport: Number.isFinite(viewport) ? Math.min(1440, Math.max(320, Math.round(viewport))) : fallback.viewport,
      mode,
      compare: params.has("compare") ? params.get("compare") === "1" : Boolean(stored.compare),
      direction,
      compareTemplate,
      compareMode,
      accessibility: { accent: fixAccent, targets: fixTargets },
    };
  } catch {
    return { ...fallback, direction: lang === "ar" ? "rtl" : "ltr" };
  }
}

export function PreviewLab({ studio, lang, notify }: { studio: PaletteStudio; lang: Lang; notify: (message: string) => void }) {
  const t = copy[lang];
  const c = colorCopy[lang];
  const ui = previewUiCopy[lang];
  const [settings, setSettings] = useState<PreviewSettings>(() => readSettings(lang));
  const previousLang = useRef(lang);
  const [frameReady, setFrameReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const primaryFrameRef = useRef<HTMLIFrameElement>(null);
  function update<K extends keyof PreviewSettings>(key: K, value: PreviewSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* In-memory fallback. */ }
  }, [settings]);
  useEffect(() => setFrameReady(false), [settings.template, settings.mode, settings.direction, settings.accessibility, studio.palette, lang]);
  useEffect(() => {
    const previous = previousLang.current;
    if (previous === lang) return;
    previousLang.current = lang;
    const previousDefault = previous === "ar" ? "rtl" : "ltr";
    setSettings((current) => ({ ...current, direction: current.direction === previousDefault ? (lang === "ar" ? "rtl" : "ltr") : current.direction }));
  }, [lang]);

  const makeDocument = (template: WebsiteTemplateId, mode: WebsiteMode) => buildPreviewDocument({ palette: studio.palette, template, lang, mode, direction: settings.direction, accessibility: settings.accessibility });
  const primaryDocument = useMemo(() => makeDocument(settings.template, settings.mode), [studio.palette, settings.template, settings.mode, settings.direction, settings.accessibility, lang]);
  const secondaryDocument = useMemo(() => makeDocument(settings.compareTemplate, settings.compareMode), [studio.palette, settings.compareTemplate, settings.compareMode, settings.direction, settings.accessibility, lang]);
  const theme = getWebsiteTheme(studio.palette, settings.mode);
  const templateName = WEBSITE_TEMPLATES.find((item) => item.id === settings.template);
  const compareName = WEBSITE_TEMPLATES.find((item) => item.id === settings.compareTemplate);
  const templateLabel = templateName ? (lang === "ar" ? templateName.nameAr : templateName.nameEn) : settings.template;
  const compareLabel = compareName ? (lang === "ar" ? compareName.nameAr : compareName.nameEn) : settings.compareTemplate;
  const fullPreviewHref = `/palette-preview.html?palette=${encodeURIComponent(studio.palette.join(","))}&lang=${lang}&template=${settings.template}&mode=${settings.mode}&dir=${settings.direction}`;

  const share = async () => {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("palette", studio.palette.join(","));
    url.searchParams.set("template", settings.template);
    url.searchParams.set("viewport", String(settings.viewport));
    url.searchParams.set("mode", settings.mode);
    url.searchParams.set("dir", settings.direction);
    url.searchParams.set("lang", lang);
    url.searchParams.set("theme", document.documentElement.dataset.siteTheme || "light");
    url.searchParams.set("compare", settings.compare ? "1" : "0");
    url.searchParams.set("compareTemplate", settings.compareTemplate);
    url.searchParams.set("compareMode", settings.compareMode);
    url.searchParams.set("fixAccent", settings.accessibility.accent ? "1" : "0");
    url.searchParams.set("fixTargets", settings.accessibility.targets ? "1" : "0");
    const copied = await copyText(url.toString());
    notify(copied ? t.shareCopied : c.copyFailed);
  };
  const download = () => {
    downloadText(`mohamed-ali-${settings.template}-${settings.mode}.html`, primaryDocument, "text/html");
    notify(t.htmlDownloaded);
  };
  const capture = async () => {
    if (!primaryFrameRef.current || !frameReady || capturing) {
      notify(ui.screenshotFailed);
      return;
    }
    setCapturing(true);
    try {
      await screenshotIframe(primaryFrameRef.current, `mohamed-ali-${settings.template}-${settings.mode}.png`);
      notify(ui.screenshotReady);
    } catch {
      notify(ui.screenshotFailed);
    } finally {
      setCapturing(false);
    }
  };
  const swap = () => setSettings((current) => ({ ...current, template: current.compareTemplate, compareTemplate: current.template, mode: current.compareMode, compareMode: current.mode }));

  return <section className="preview-lab pf-section-shell" id="preview" aria-labelledby="preview-lab-title">
    <div className="pf-section-heading-row preview-lab-heading"><div><span className="pf-section-kicker">{t.previewLabEyebrow}</span><h2 id="preview-lab-title">{t.previewLabTitle}</h2><p>{t.previewLabDescription}</p></div><a className="pf-button secondary preview-page-link" href={fullPreviewHref}><Monitor size={15} />{t.openPreviewPage}</a></div>
    <TemplateGallery lang={lang} palette={studio.palette} selected={settings.template} onSelect={(template) => update("template", template)} />
    <div className="preview-lab-panel">
      <div className="preview-lab-toolbar">
        <div className="preview-control-row">
          <div className="preview-device-buttons">{([390, 768, 1024, 1440] as const).map((width) => <button type="button" key={width} className={settings.viewport === width ? "is-active" : ""} onClick={() => update("viewport", width)}><Monitor size={14} /><span>{width === 390 ? c.websiteMobile : width === 768 ? c.websiteTablet : width === 1024 ? c.websiteDesktop : (lang === "ar" ? "واسع" : "Wide")}</span></button>)}</div>
          <div className="preview-mode-buttons"><button type="button" className={settings.mode === "light" ? "is-active" : ""} onClick={() => update("mode", "light")} aria-pressed={settings.mode === "light"}><Sun size={14} />{c.websiteLight}</button><button type="button" className={settings.mode === "dark" ? "is-active" : ""} onClick={() => update("mode", "dark")} aria-pressed={settings.mode === "dark"}><Moon size={14} />{c.websiteDark}</button></div>
          <button type="button" className="preview-small-button" onClick={() => update("compare", !settings.compare)} aria-pressed={settings.compare}>{settings.compare ? <X size={14} /> : <Monitor size={14} />}{settings.compare ? t.compareOn : t.compareOff}</button>
          <button type="button" className="preview-small-button" onClick={() => update("direction", settings.direction === "rtl" ? "ltr" : "rtl")} aria-pressed={settings.direction === "rtl"}>{settings.direction === "rtl" ? <span dir="ltr">LTR</span> : <span dir="rtl">RTL</span>}{settings.direction === "rtl" ? t.ltrPreview : t.rtlPreview}</button>
        </div>
        <label className="viewport-control"><span>{t.viewportLabel}<b dir="ltr">{settings.viewport}px</b></span><input type="range" min="320" max="1440" step="1" value={settings.viewport} onChange={(event) => update("viewport", Number(event.target.value))} /></label>
        {settings.compare && <ComparisonControls lang={lang} template={settings.compareTemplate} mode={settings.compareMode} onTemplate={(compareTemplate) => update("compareTemplate", compareTemplate)} onMode={(compareMode) => update("compareMode", compareMode)} onSwap={swap} />}
      </div>
      <div className={`preview-stage ${settings.compare ? "is-comparing" : ""}`} data-color-preview>
        {settings.compare ? <><PreviewFrame document={primaryDocument} title={`${templateLabel} ${settings.mode}`} width={settings.viewport} label={`${templateLabel} · ${settings.mode === "light" ? c.websiteLight : c.websiteDark}`} frameRef={primaryFrameRef} onLoad={() => setFrameReady(true)} /><PreviewFrame document={secondaryDocument} title={`${compareLabel} ${settings.compareMode}`} width={settings.viewport} label={`${compareLabel} · ${settings.compareMode === "light" ? c.websiteLight : c.websiteDark}`} /></> : <PreviewFrame document={primaryDocument} title={templateLabel} width={settings.viewport} label={templateLabel} frameRef={primaryFrameRef} onLoad={() => setFrameReady(true)} />}
      </div>
      <div className="preview-lab-bottom">
        <AccessibilityReport lang={lang} theme={theme} accessibility={settings.accessibility} onFix={(key) => setSettings((current) => ({ ...current, accessibility: { ...current.accessibility, [key]: true } }))} />
        <div className="preview-export-actions"><button type="button" onClick={download}><Download size={15} />{t.downloadHtml}</button><button type="button" onClick={() => void capture()} disabled={capturing}><Camera size={15} />{capturing ? "…" : ui.screenshot}</button><button type="button" onClick={() => void share()}><Copy size={15} />{t.copyShareLink}</button></div>
      </div>
      <p className="preview-interactive-hint">{t.interactiveHint}</p>
    </div>
  </section>;
}
