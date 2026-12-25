import { useState } from "react";
import { ArrowUpRight, Globe, Menu, Moon, Sun, X } from "lucide-react";
import { copy, type Lang } from "../data";

export function PortfolioNavbar({ lang, theme, onToggleTheme, onToggleLang }: { lang: Lang; theme: "light" | "dark"; onToggleTheme: () => void; onToggleLang: () => void }) {
  const t = copy[lang];
  const [open, setOpen] = useState(false);
  const links = [{ href: "#top", label: t.navHome }, { href: "#projects", label: t.navProjects }, { href: "#about", label: t.navAbout }, { href: "#preview", label: t.navPreview }, { href: "#contact", label: t.navContact }];
  return (
    <header className="pf-navbar">
      <div className="pf-nav-inner">
        <a className="pf-brand" href="#top" aria-label="Mohamed Ali"><span className="pf-brand-mark">MA</span><span><b>Mohamed Ali</b><small>{lang === "ar" ? "مهندس برمجيات ومنتجات" : "Software & Product Engineer"}</small></span></a>
        <nav className="pf-desktop-nav" aria-label={lang === "ar" ? "التنقل" : "Main navigation"}>{links.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}</nav>
        <div className="pf-nav-actions">
          <button type="button" className="pf-icon-button" onClick={onToggleLang} aria-label={t.navLanguage} title={t.navLanguage}><Globe size={16} /><span>{lang === "ar" ? "EN" : "عربي"}</span></button>
          <button type="button" className="pf-icon-button" onClick={onToggleTheme} aria-label={t.navTheme} title={t.navTheme}>{theme === "light" ? <Moon size={16} /> : <Sun size={16} />}</button>
          <a className="pf-nav-cta" href="#contact">{t.navContact}<ArrowUpRight size={14} /></a>
          <button type="button" className="pf-menu-button" onClick={() => setOpen((value) => !value)} aria-label={open ? t.navClose : t.navMenu} aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      {open && <nav className="pf-mobile-nav" aria-label={lang === "ar" ? "قائمة البروفايل" : "Portfolio navigation"}>{links.map((link) => <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}<ArrowUpRight size={14} /></a>)}</nav>}
    </header>
  );
}
