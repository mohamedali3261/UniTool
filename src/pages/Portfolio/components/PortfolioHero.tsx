import type { CSSProperties } from "react";
import { ArrowDown, ArrowUpLeft, Sparkles } from "lucide-react";
import type { PaletteStudio } from "../../Colors/usePaletteStudio";
import { copy, type Lang } from "../data";
import { PaletteControls } from "./PaletteControls";

export function PortfolioHero({ studio, lang }: { studio: PaletteStudio; lang: Lang }) {
  const t = copy[lang];
  return (
    <section className="pf-hero" id="top">
      <div className="pf-hero-copy" data-reveal>
        <span className="pf-eyebrow"><Sparkles size={14} />{t.heroEyebrow}</span>
        <h1>{t.heroTitle}<br /><span>{t.heroAccent}</span></h1>
        <p>{t.heroDescription}</p>
        <div className="pf-hero-actions"><a className="pf-button primary" href="#projects">{t.heroPrimary}<ArrowDown size={16} /></a><a className="pf-button secondary" href="#contact">{t.heroSecondary}<ArrowUpLeft size={16} /></a></div>
        <div className="pf-availability"><i />{t.heroAvailable}</div>
        <div className="pf-hero-stats"><div><strong>06</strong><span>{t.heroStatProducts}</span></div><div><strong>02</strong><span>{t.heroStatLanguages}</span></div><div><strong>100%</strong><span>{t.heroStatBrowser}</span></div></div>
      </div>
      <div className="pf-hero-visual" data-reveal style={{ "--reveal-delay": "120ms" } as CSSProperties}>
        <div className="pf-visual-orbit" aria-hidden="true" />
        <div className="pf-identity-card" data-color-preview><div className="pf-identity-top"><span>{t.heroCardLabel}</span><i /></div><div className="pf-monogram">MA<span>✦</span></div><h2>{t.heroCardTitle}</h2><p>{t.heroCardBody}</p><div className="pf-code-window"><div><i /><i /><i /><span dir="ltr">{t.heroCodeLabel}</span></div><code dir="ltr"><span>const</span> idea = <b>"build"</b>;<br /><span>while</span> (curious) {'{'}<br />&nbsp;&nbsp;create(<em>something</em>);<br />{'}'}</code></div></div>
        <PaletteControls studio={studio} lang={lang} />
      </div>
    </section>
  );
}
