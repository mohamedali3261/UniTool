import type { CSSProperties } from "react";
import { Code2, Layers3, PenTool } from "lucide-react";
import { copy, type Lang } from "../data";

export function PortfolioAbout({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const cards = [{ icon: Code2, title: t.aboutCardOneTitle, body: t.aboutCardOneBody }, { icon: PenTool, title: t.aboutCardTwoTitle, body: t.aboutCardTwoBody }, { icon: Layers3, title: t.aboutCardThreeTitle, body: t.aboutCardThreeBody }];
  return (
    <section className="pf-about pf-section-shell" id="about" aria-labelledby="about-title">
      <div className="pf-about-intro" data-reveal><span className="pf-section-kicker">{t.aboutEyebrow}</span><h2 id="about-title">{t.aboutTitle}</h2><p>{t.aboutDescription}</p></div>
      <div className="pf-about-grid" data-color-preview>{cards.map((card, index) => <article key={card.title} data-reveal style={{ "--reveal-delay": `${index * 90}ms` } as CSSProperties}><card.icon size={23} /><h3>{card.title}</h3><p>{card.body}</p></article>)}</div>
    </section>
  );
}
