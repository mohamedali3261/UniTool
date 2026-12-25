import { ArrowUpLeft, Monitor, SlidersHorizontal, Sparkles } from "lucide-react";
import { copy, type Lang } from "../data";

export function StudioHero({ palette, lang }: { palette: string[]; lang: Lang }) {
  const t = copy[lang];
  const previewHref = `/palette-preview.html?palette=${encodeURIComponent(palette.join(","))}&lang=${lang}`;
  return (
    <div className="studio-hero">
      <div className="studio-hero-copy">
        <span className="studio-eyebrow"><Sparkles size={14} />{t.eyebrow}</span>
        <h1 id="palette-title">{t.heroTitle}<br /><span>{t.heroAccent}</span></h1>
        <p>{t.heroDescription}</p>
        <div className="studio-hero-actions"><a className="studio-button primary" href={previewHref}><Monitor size={15} />{t.openPreviewPage}</a></div>
        <div className="studio-hero-note"><span className="status-dot" />{t.heroNote}</div>
      </div>
      <div className="hero-palette-art" aria-hidden="true">
        <div className="hero-art-card">
          <div className="hero-art-top"><span>UNITOOL / COLOR</span><SlidersHorizontal size={15} /></div>
          <div className="hero-art-swatches" data-color-preview>
            {palette.map((color, index) => <span key={`${color}-${index}`} data-color={color} style={{ backgroundColor: color }} />)}
          </div>
          <div className="hero-art-caption"><span>MAKE IT YOURS</span><ArrowUpLeft size={17} /></div>
        </div>
        <div className="hero-art-orbit" />
      </div>
    </div>
  );
}
