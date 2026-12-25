import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUp, Check } from "lucide-react";
import { normalizeHex, readableInk } from "../Colors/colorUtils";
import { getWebsiteTheme } from "../Colors/websiteUtils";
import { usePaletteStudio } from "../Colors/usePaletteStudio";
import { useSiteAppearance } from "../../hooks/useSiteAppearance";
import { ColorInspector } from "../../components/ColorInspector";
import { copy, type Lang } from "./data";
import { useScrollReveal } from "./useScrollReveal";
import { PortfolioNavbar } from "./components/PortfolioNavbar";
import { PortfolioHero } from "./components/PortfolioHero";
import { PortfolioProjects } from "./components/PortfolioProjects";
import { PortfolioAbout } from "./components/PortfolioAbout";
import { PreviewLab } from "./components/PreviewLab";
import { PortfolioContact } from "./components/PortfolioContact";

function storedLanguage(): Lang {
  if (typeof window === "undefined") return "en";
  const shared = new URLSearchParams(window.location.search).get("lang");
  if (shared === "ar" || shared === "en") return shared;
  try { return localStorage.getItem("unitool-lang") === "ar" ? "ar" : "en"; } catch { return "en"; }
}

export default function PortfolioPage() {
  const { theme, setTheme, toggleTheme } = useSiteAppearance("portfolio");
  const [lang, setLang] = useState<Lang>(storedLanguage);
  const [toast, setToast] = useState("");
  const studio = usePaletteStudio();
  const shareApplied = useRef(false);
  const t = copy[lang];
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

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = t.pageTitle;
    try { localStorage.setItem("unitool-lang", lang); } catch { /* In-memory fallback. */ }
  }, [lang, t.pageTitle]);

  useEffect(() => {
    if (shareApplied.current) return;
    shareApplied.current = true;
    const params = new URLSearchParams(window.location.search);
    const sharedTheme = params.get("theme");
    if (sharedTheme === "light" || sharedTheme === "dark") setTheme(sharedTheme);
    const value = params.get("palette");
    if (!value) return;
    const colors = value.split(",").map((color) => normalizeHex(color)).filter((color): color is string => Boolean(color));
    if (colors.length >= 3 && colors.length <= 8) studio.applyPreset(colors);
  }, []);

  useEffect(() => {
    const syncPalette = (event: StorageEvent) => {
      if (event.key !== "unitool.colors.palette.v1" || !event.newValue) return;
      try {
        const value = JSON.parse(event.newValue);
        const colors = Array.isArray(value) ? value.map((color) => normalizeHex(String(color))).filter((color): color is string => Boolean(color)) : [];
        if (colors.length >= 3 && colors.length <= 8) studio.applyPreset(colors);
      } catch { /* Ignore malformed storage updates. */ }
    };
    window.addEventListener("storage", syncPalette);
    return () => window.removeEventListener("storage", syncPalette);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useScrollReveal(lang);

  const notify = (message: string) => setToast(message);
  return (
    <div className="portfolio-page" dir={lang === "ar" ? "rtl" : "ltr"} style={variables}>
      <a className="pf-skip-link" href="#main">{lang === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}</a>
      <PortfolioNavbar lang={lang} theme={theme} onToggleTheme={toggleTheme} onToggleLang={() => setLang(lang === "ar" ? "en" : "ar")} />
      <main id="main">
        <PortfolioHero studio={studio} lang={lang} />
        <PortfolioProjects lang={lang} />
        <PortfolioAbout lang={lang} />
        <PreviewLab studio={studio} lang={lang} notify={notify} />
        <PortfolioContact lang={lang} />
      </main>
      <footer className="pf-footer"><div><strong>MOHAMED ALI</strong><span>{t.footerText}</span></div><nav><a href="/colors.html">{lang === "ar" ? "استوديو الألوان" : "Color Studio"}</a><a href="#top">{t.footerTop}<ArrowUp size={14} /></a></nav></footer>
      {toast && <div className="pf-toast" role="status"><Check size={16} />{toast}</div>}
      <ColorInspector lang={lang} />
    </div>
  );
}
