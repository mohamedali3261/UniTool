import type { CSSProperties } from "react";
import type { PaletteStudio } from "../usePaletteStudio";
import { getWebsiteTheme, type WebsiteMode } from "../websiteUtils";
import { readableInk } from "../colorUtils";
import type { Lang } from "../../Portfolio/data";
import { useScrollReveal } from "../../Portfolio/useScrollReveal";
import { PortfolioHero } from "../../Portfolio/components/PortfolioHero";
import { PortfolioProjects } from "../../Portfolio/components/PortfolioProjects";
import { PortfolioAbout } from "../../Portfolio/components/PortfolioAbout";
import { PreviewLab } from "../../Portfolio/components/PreviewLab";
import { PortfolioContact } from "../../Portfolio/components/PortfolioContact";
import "../../Portfolio/portfolio.css";
import "../../Portfolio/preview-lab.css";
import "./portfolio-section.css";

interface Props {
  studio: PaletteStudio;
  lang: Lang;
  theme: WebsiteMode;
  notify: (message: string) => void;
}

/**
 * The Mohamed Ali portfolio, rendered as a section inside the Color Studio.
 * It follows the studio palette, so colour changes here update the portfolio too.
 * The portfolio's own navbar, footer, and toast are not used: the Color Studio
 * page already provides them.
 */
export function PortfolioSection({ studio, lang, theme, notify }: Props) {
  const colors = getWebsiteTheme(studio.palette, theme);
  const variables = {
    "--pf-primary": colors.primary,
    "--pf-secondary": colors.secondary,
    "--pf-bg": colors.background,
    "--pf-surface": colors.surface,
    "--pf-text": colors.text,
    "--pf-on-primary": colors.onPrimary,
    "--pf-on-secondary": readableInk(colors.secondary),
    "--pf-on-surface": colors.onSurface,
  } as CSSProperties;

  useScrollReveal(lang);

  return (
    <section
      id="portfolio"
      className="portfolio-page pf-embedded"
      dir={lang === "ar" ? "rtl" : "ltr"}
      style={variables}
      aria-label={lang === "ar" ? "البروفايل" : "Portfolio"}
    >
      <PortfolioHero studio={studio} lang={lang} />
      <PortfolioProjects lang={lang} />
      <PortfolioAbout lang={lang} />
      <PreviewLab studio={studio} lang={lang} notify={notify} />
      <PortfolioContact lang={lang} />
    </section>
  );
}
