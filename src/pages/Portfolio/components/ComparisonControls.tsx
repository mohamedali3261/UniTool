import { ArrowLeftRight } from "lucide-react";
import { WEBSITE_TEMPLATES, copy as colorCopy, type WebsiteTemplateId } from "../../Colors/data";
import type { WebsiteMode } from "../../Colors/websiteUtils";
import type { Lang } from "../data";
import { previewUiCopy } from "../previewLabCopy";

export function ComparisonControls({ lang, template, mode, onTemplate, onMode, onSwap }: { lang: Lang; template: WebsiteTemplateId; mode: WebsiteMode; onTemplate: (value: WebsiteTemplateId) => void; onMode: (value: WebsiteMode) => void; onSwap: () => void }) {
  const ui = previewUiCopy[lang];
  const c = colorCopy[lang];
  return <div className="comparison-controls"><label><span>{ui.compareTemplate}</span><select value={template} onChange={(event) => onTemplate(event.target.value as WebsiteTemplateId)}>{WEBSITE_TEMPLATES.map((item) => <option key={item.id} value={item.id}>{lang === "ar" ? item.nameAr : item.nameEn}</option>)}</select></label><label><span>{ui.compareMode}</span><select value={mode} onChange={(event) => onMode(event.target.value as WebsiteMode)}><option value="light">{c.websiteLight}</option><option value="dark">{c.websiteDark}</option></select></label><button type="button" onClick={onSwap}><ArrowLeftRight size={14} />{ui.swap}</button><p>{ui.compareHint}</p></div>;
}
