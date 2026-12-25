import { useMemo, useState, type CSSProperties } from "react";
import { Search } from "lucide-react";
import { WEBSITE_TEMPLATES, type WebsiteTemplateId } from "../../Colors/data";
import type { Lang } from "../data";
import { previewUiCopy } from "../previewLabCopy";

type Category = "business" | "portfolio" | "editorial" | "commerce";
const categories: { id: Category | "all"; label: keyof typeof previewUiCopy.en; templates: WebsiteTemplateId[] }[] = [
  { id: "all", label: "galleryAll", templates: WEBSITE_TEMPLATES.map((item) => item.id) },
  { id: "business", label: "galleryBusiness", templates: ["studio", "agency"] },
  { id: "portfolio", label: "galleryPortfolio", templates: ["portfolio"] },
  { id: "editorial", label: "galleryEditorial", templates: ["blog"] },
  { id: "commerce", label: "galleryCommerce", templates: ["store", "marketplace"] },
];

function Thumbnail({ palette, template }: { palette: string[]; template: WebsiteTemplateId }) {
  const primary = palette[0] || "#24795E";
  const secondary = palette[1] || primary;
  const surface = palette[2] || "#F5F7F4";
  const style = { "--thumb-primary": primary, "--thumb-secondary": secondary, "--thumb-surface": surface } as CSSProperties;
  return <span className={`template-thumb template-thumb-${template}`} style={style} aria-hidden="true" data-color-preview><span className="thumb-nav" data-color={primary}><i /><i /><i /></span><span className="thumb-hero" data-color={secondary}><b /><i /></span><span className="thumb-cards" data-color={surface}><i /><i /><i /></span></span>;
}

export function TemplateGallery({ lang, palette, selected, onSelect }: { lang: Lang; palette: string[]; selected: WebsiteTemplateId; onSelect: (id: WebsiteTemplateId) => void }) {
  const ui = previewUiCopy[lang];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const filtered = useMemo(() => WEBSITE_TEMPLATES.filter((template) => {
    const allowed = categories.find((item) => item.id === category)?.templates || [];
    const categoryKey = galleryLabel(category);
    const searchable = `${template.nameEn} ${template.nameAr} ${previewUiCopy.en[categoryKey]} ${previewUiCopy.ar[categoryKey]}`;
    return allowed.includes(template.id) && searchable.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  }), [category, lang, query, ui]);
  return <div className="template-gallery">
    <div className="template-gallery-toolbar"><label className="template-gallery-search"><Search size={14} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ui.gallerySearch} aria-label={ui.gallerySearch} /></label></div>
    <div className="template-gallery-categories" aria-label={ui.gallerySearch}>{categories.map((item) => <button type="button" key={item.id} className={category === item.id ? "is-active" : ""} onClick={() => setCategory(item.id)} aria-pressed={category === item.id}>{ui[item.label]}</button>)}</div>
    <div className="preview-template-grid">{filtered.map((template) => <button type="button" key={template.id} data-template-id={template.id} className={selected === template.id ? "is-active" : ""} onClick={() => onSelect(template.id)} aria-pressed={selected === template.id}><Thumbnail palette={palette} template={template.id} /><span>{lang === "ar" ? template.nameAr : template.nameEn}</span></button>)}</div>
    {!filtered.length && <p className="template-gallery-empty">{ui.galleryEmpty}</p>}
    <p className="template-gallery-hint">{ui.galleryHint}</p>
  </div>;
}

function galleryLabel(category: Category | "all"): keyof typeof previewUiCopy.en {
  return category === "all" ? "galleryAll" : category === "business" ? "galleryBusiness" : category === "portfolio" ? "galleryPortfolio" : category === "editorial" ? "galleryEditorial" : "galleryCommerce";
}
