import { ArrowUpLeft, Sparkles } from "lucide-react";
import { readableInk } from "../../colorUtils";
import { copy, type Lang } from "../../data";
import type { WebsiteTheme } from "../../websiteUtils";

type EditorialVariant = "agency" | "portfolio" | "blog";

export function EditorialLayout({ theme, lang, variant, direction }: { theme: WebsiteTheme; lang: Lang; variant: EditorialVariant; direction?: "ltr" | "rtl" }) {
  const t = copy[lang];
  const cards = [
    { title: t.websiteCardOneTitle, body: t.websiteCardOneBody },
    { title: t.websiteCardTwoTitle, body: t.websiteCardTwoBody },
    { title: t.websiteCardThreeTitle, body: t.websiteCardThreeBody },
  ];
  const header = <div className="website-nav"><div className="website-logo"><span data-color={theme.primary} style={{ backgroundColor: theme.primary }} /><b>NOVA</b></div><div className="website-links"><span>{t.websiteNavHome}</span><span>{t.websiteNavWork}</span><span>{t.websiteNavAbout}</span></div><span className="website-nav-cta">{t.websiteNavCta}</span></div>;
  const footer = <div className="website-footer"><span>© 2026 NOVA</span><span>{t.websiteFooter}</span></div>;

  if (variant === "agency") {
    return <div className="website-canvas editorial-canvas" dir={direction || (lang === "ar" ? "rtl" : "ltr")}>{header}<div className="agency-hero"><div><span className="website-kicker"><Sparkles size={12} />{t.websiteKicker}</span><h3>{t.websiteHeroTitle}</h3><p>{t.websiteHeroBody}</p><div className="website-hero-actions"><span className="website-primary-button">{t.websiteCta}<ArrowUpLeft size={13} /></span><span className="website-secondary-button">{t.websiteSecondaryCta}</span></div></div><div className="agency-stats"><div><strong>48+</strong><span>{t.websiteStatsProjects}</span></div><div><strong>120+</strong><span>{t.websiteStatsClients}</span></div><div><strong>12</strong><span>{t.websiteStatsAwards}</span></div></div></div><div className="website-cards">{cards.map((card, index) => <div className="website-card" key={card.title}><span className="website-card-number">0{index + 1}</span><h4>{card.title}</h4><p>{card.body}</p><span className="website-card-line" /></div>)}</div>{footer}</div>;
  }

  if (variant === "portfolio") {
    return <div className="website-canvas editorial-canvas" dir={direction || (lang === "ar" ? "rtl" : "ltr")}>{header}<div className="editorial-heading"><span className="website-kicker">{t.websiteNavWork}</span><h3>{t.websiteHeroTitle}</h3><p>{t.websiteHeroBody}</p></div><div className="portfolio-grid">{cards.map((card, index) => <article className="portfolio-project" key={card.title}><div className="portfolio-project-art" data-color={index === 0 ? theme.primary : index === 1 ? theme.secondary : theme.surface} style={{ backgroundColor: index === 0 ? theme.primary : index === 1 ? theme.secondary : theme.surface, color: index === 0 ? theme.onPrimary : index === 1 ? readableInk(theme.secondary) : theme.onSurface }}><span>0{index + 1}</span><Sparkles size={25} /></div><h4>{card.title}</h4><p>{card.body}</p><span className="editorial-link">{t.websiteViewProject}<ArrowUpLeft size={12} /></span></article>)}</div>{footer}</div>;
  }

  return <div className="website-canvas editorial-canvas" dir={direction || (lang === "ar" ? "rtl" : "ltr")}>{header}<div className="editorial-heading blog-heading"><span className="website-kicker">{t.websiteNavAbout}</span><h3>{t.websiteHeroTitle}</h3><p>{t.websiteHeroBody}</p></div><div className="blog-list">{cards.map((card, index) => <article className="blog-post" key={card.title}><span className="blog-date">0{index + 1} / 2026</span><div><h4>{card.title}</h4><p>{card.body}</p><span className="editorial-link">{t.websiteReadMore}<ArrowUpLeft size={12} /></span></div></article>)}</div>{footer}</div>;
}
