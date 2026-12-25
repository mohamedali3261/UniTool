import { ArrowUpLeft, Sparkles } from "lucide-react";
import { copy, type Lang } from "../../data";
import type { WebsiteTheme } from "../../websiteUtils";

export function StudioLayout({ theme, lang, direction }: { theme: WebsiteTheme; lang: Lang; direction?: "ltr" | "rtl" }) {
  const t = copy[lang];
  const cards = [
    { title: t.websiteCardOneTitle, body: t.websiteCardOneBody },
    { title: t.websiteCardTwoTitle, body: t.websiteCardTwoBody },
    { title: t.websiteCardThreeTitle, body: t.websiteCardThreeBody },
  ];
  return (
    <div className="website-canvas" dir={direction || (lang === "ar" ? "rtl" : "ltr")}>
      <div className="website-nav">
        <div className="website-logo"><span data-color={theme.primary} style={{ backgroundColor: theme.primary }} /><b>NOVA</b></div>
        <div className="website-links"><span>{t.websiteNavHome}</span><span>{t.websiteNavWork}</span><span>{t.websiteNavAbout}</span></div>
        <span className="website-nav-cta">{t.websiteNavCta}</span>
      </div>
      <div className="website-hero">
        <div className="website-hero-copy">
          <span className="website-kicker"><Sparkles size={12} />{t.websiteKicker}</span>
          <h3>{t.websiteHeroTitle}</h3><p>{t.websiteHeroBody}</p>
          <div className="website-hero-actions"><span className="website-primary-button">{t.websiteCta}<ArrowUpLeft size={13} /></span><span className="website-secondary-button">{t.websiteSecondaryCta}</span></div>
        </div>
        <div className="website-hero-art" aria-hidden="true"><div className="website-art-back" /><div className="website-art-card"><span className="website-art-label">NOVA / 01</span><div className="website-art-shape" /><div className="website-art-lines"><i /><i /><i /></div></div><div className="website-art-badge">✦</div></div>
      </div>
      <div className="website-cards">{cards.map((card, index) => <div className="website-card" key={card.title}><span className="website-card-number">0{index + 1}</span><h4>{card.title}</h4><p>{card.body}</p><span className="website-card-line" /></div>)}</div>
      <div className="website-footer"><span>© 2026 NOVA</span><span>{t.websiteFooter}</span></div>
    </div>
  );
}
