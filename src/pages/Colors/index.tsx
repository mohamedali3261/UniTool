import { useEffect, useState } from "react";
import { Check, ArrowUpLeft } from "lucide-react";
import { SiteNavbar } from "../../components/SiteNavbar";
import { ColorInspector } from "../../components/ColorInspector";
import { SiteAppearanceToggle, useSiteAppearance } from "../../hooks/useSiteAppearance";
import { copy, type Lang } from "./data";
import { usePaletteStudio } from "./usePaletteStudio";
import { PaletteBuilder } from "./components/PaletteBuilder";
import { ContrastLab } from "./components/ContrastLab";
import { PaletteExport } from "./components/PaletteExport";
import { WebsitePreview } from "./components/WebsitePreview";
import { PortfolioSection } from "./components/PortfolioSection";
import { SavedPalettes } from "./components/SavedPalettes";
import { PaletteTemplates } from "./components/PaletteTemplates";

function storedLanguage(): Lang {
  if (typeof window === "undefined") return "en";
  const shared = new URLSearchParams(window.location.search).get("lang");
  if (shared === "ar" || shared === "en") return shared;
  try {
    return localStorage.getItem("unitool-lang") === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

export default function ColorsPage() {
  const { theme, toggleTheme } = useSiteAppearance("colors");
  const [lang, setLang] = useState<Lang>(storedLanguage);
  const [toast, setToast] = useState("");
  const studio = usePaletteStudio();
  const t = copy[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = t.pageTitle;
    try { localStorage.setItem("unitool-lang", lang); } catch { /* In-memory fallback. */ }
  }, [lang, t.pageTitle]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (message: string) => setToast(message);

  return (
    <div className="colors-page" dir={lang === "ar" ? "rtl" : "ltr"}>
      <a className="skip-link" href="#main">{t.skip}</a>
      <SiteNavbar
        lang={lang}
        onToggleLang={() => setLang(lang === "ar" ? "en" : "ar")}
        actions={<SiteAppearanceToggle theme={theme} onToggle={toggleTheme} lang={lang} />}
      />
      <main id="main" className="colors-main">
        <PaletteBuilder studio={studio} lang={lang} notify={notify} />
        <PaletteTemplates studio={studio} lang={lang} notify={notify} />
        <ContrastLab studio={studio} lang={lang} />
        <WebsitePreview studio={studio} lang={lang} />
        <PortfolioSection studio={studio} lang={lang} theme={theme} notify={notify} />
        <SavedPalettes studio={studio} lang={lang} notify={notify} />
        <PaletteExport studio={studio} lang={lang} notify={notify} />
      </main>
      <footer className="colors-footer">
        <div><strong>UniTool</strong><span>{t.footerTagline}</span></div>
        <nav aria-label={t.footerHome}><a href="/index.html">{t.footerHome}<ArrowUpLeft size={14} /></a><a href="/app.html">{t.footerTools}<ArrowUpLeft size={14} /></a></nav>
      </footer>
      {toast && <div className="studio-toast" role="status"><Check size={16} />{toast}</div>}
      <ColorInspector lang={lang} />
    </div>
  );
}
