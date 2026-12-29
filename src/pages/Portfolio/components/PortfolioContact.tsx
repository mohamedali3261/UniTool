import { ArrowUpLeft, Github, Sparkles } from "lucide-react";
import { copy, type Lang } from "../data";

export function PortfolioContact({ lang }: { lang: Lang }) {
  const t = copy[lang];
  return (
    <section className="pf-contact pf-section-shell" id="contact" aria-labelledby="contact-title">
      <div className="pf-contact-card" data-reveal data-color-preview><span className="pf-section-kicker"><Sparkles size={14} />{t.contactEyebrow}</span><h2 id="contact-title">{t.contactTitle}</h2><p>{t.contactDescription}</p><div className="pf-contact-actions"><a className="pf-button primary" href="https://github.com/mohamedali3261" target="_blank" rel="noreferrer"><Github size={17} />{t.contactGithub}<ArrowUpLeft size={15} /></a><a className="pf-button secondary" href="/index.html">{t.contactUniTool}<ArrowUpLeft size={15} /></a></div><span className="pf-contact-note">{t.contactNote}</span></div>
    </section>
  );
}
