import { useSiteAppearance, SiteAppearanceToggle } from '../../hooks/useSiteAppearance';
import { SiteNavbar } from '../../components/SiteNavbar';
import { dismissHomePreloader } from '../../lib/homePreloader';
import {StorageArt} from './components/StorageArt';
import { CvStudioArt } from './components/CvStudioArt';
import { TeacherBoardArt } from './components/TeacherBoardArt';
import { HomeShapes } from './components/HomeShapes';
import { ScrollJourney } from "./components/scroll/ScrollJourney";
import { useScrollMotion } from "./components/scroll/useScrollMotion";
import { HeroMotion } from "./components/motion/HeroMotion";
import "./hero.css";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpLeft,
  ArrowUp,
  Plus,
  ArrowDown,
  MousePointer2,
  Layers3,
  Sparkles,
  Command
} from "lucide-react";
import { sitePages } from "../../config/sitePages";
import { totalToolCount } from "../ToolsHome/data";
import { copy, studios, type Language } from "./data";
import {
  DesignArt,
  SheetsArt,
  VideoArt,
  SvgArt,
  ReaderArt,
  ToolsArt,
} from "./components/Artwork";
import { ToolDirectory } from "./components/ToolDirectory";
import { BeforeAfter } from "../../components/BeforeAfter";
import "../../components/bg-showcase.css";
import { BrandLogo } from '../../components/BrandLogo';
function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export default function HomePage() {
  const {theme,toggleTheme}=useSiteAppearance('home');
  const [lang, setLang] = useState<Language>(() =>
    stored("unitool-lang") === "ar" ? "ar" : "en",
  );
  const pageRef = useRef<HTMLDivElement>(null);
  useScrollMotion(pageRef, false);
  const searchRef = useRef<HTMLInputElement>(null);
  const t = copy[lang];
  useEffect(() => {
    dismissHomePreloader();
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title =
      lang === "ar"
        ? "UniTool — مساحة واحدة لكل أفكارك"
        : "UniTool — One workspace. Every possibility.";
    try {
      localStorage.setItem("unitool-lang", lang);
    } catch {}
  }, [lang]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) =>
          e.target.classList.toggle("is-in-view", e.isIntersecting),
        ),
      // Keep illustration loops on the same delayed viewport threshold as the
      // section choreography instead of starting them 80px early.
      { rootMargin: "0px 0px -20% 0px" },
    );
    document
      .querySelectorAll(".home-art")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        ((e.key === "/" && !e.ctrlKey && !e.metaKey) ||
          ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) &&
        !e.altKey &&
        !(e.target as HTMLElement).closest(
          "input,textarea,[contenteditable=true]",
        )
      ) {
        e.preventDefault();
        document.getElementById("tools")?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        });
        searchRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const goSearch = () => {
    document.getElementById("tools")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    searchRef.current?.focus({ preventScroll: true });
  };
  return (
    <div ref={pageRef} className="home-page">
      <a href="#main" className="skip-link">
        {t.skip}
      </a>
      <SiteNavbar
        home
        lang={lang}
        onToggleLang={() => setLang(lang === "ar" ? "en" : "ar")}
        actions={
          <SiteAppearanceToggle
            theme={theme}
            onToggle={toggleTheme}
            lang={lang}
          />
        }
      />
      <main id="main">
        <section
          className="home-hero home-container hero-workspace-layout"
          id="top"
          data-scroll-scene
        >
          <HomeShapes variant="hero" />
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <i />
              {t.eyebrow}
              <Sparkles size={14} />
            </span>
            <h1>
              {t.heroA}
              <br />
              <span>
                {t.heroB}
                <svg
                  viewBox="0 0 370 20"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    className="hero-underline-path"
                    pathLength="1"
                    d="M4 15Q175-8 366 10"
                  />
                </svg>
              </span>
            </h1>
            <p>{t.intro}</p>
            <div className="hero-buttons">
              <a className="home-btn primary" href="#studios">
                {t.explore}
                <ArrowUpLeft size={19} />
              </a>
              <button className="home-btn secondary" onClick={goSearch}>
                {t.find}
                <Command size={17} />
              </button>
              <a
                className="hero-elements-link"
                href="/video-studio.html#elements"
              >
                {lang === "ar" ? "اكتشف مكتبة العناصر" : "Discover elements"}
                <Layers3 size={15} />
              </a>
            </div>
            <span className="browser-note">
              <span /> {t.browser}
            </span>
            <div className="hero-metrics">
              <div>
                <strong>
                  {totalToolCount}
                  <span>+</span>
                </strong>
                <small>{t.tools}</small>
              </div>
              <div>
                <strong>{String(studios.length + 1).padStart(2, "0")}</strong>
                <small>{t.studios}</small>
              </div>
              <div>
                <strong>01</strong>
                <small>{t.one}</small>
              </div>
            </div>
          </div>
          <HeroMotion lang={lang} paused={false} />
          <a href="#tools" className="hero-scroll">
            <ArrowDown size={15} />
            {t.scroll}
            <span>SCROLL TO DISCOVER</span>
          </a>
        </section>
        <div className="workspace-strip" data-scroll-scene>
          <HomeShapes variant="strip" />
          <div className="home-container">
            <span>
              {t.strip}
              <Sparkles size={15} />
            </span>
            {[
              { ar: "أدوات يومية", en: "Everyday tools" },
              ...studios.map((s) => s.name),
            ].map((label, i) => (
              <a
                key={i}
                href={i === 0 ? "#tools" : `#${studios[i - 1].id}`}
                style={{ "--strip-order": i } as React.CSSProperties}
              >
                <span>0{i + 1}</span>
                {label[lang]}
                <Plus size={13} />
              </a>
            ))}
          </div>
        </div>
        <section className="bg-feature-section" id="remove-background">
          <div className="bg-feature-card">
            <div className="bg-feature-copy">
              <span className="bg-feature-pill">
                <i aria-hidden="true" />
                {lang === "ar" ? "جديد في UniTool" : "New in UniTool"}
              </span>
              <h2>
                {lang === "ar"
                  ? "أزل الخلفية بدقة، والصورة لا تغادر جهازك"
                  : "Remove backgrounds precisely, without leaving your device"}
              </h2>
              <p>
                {lang === "ar"
                  ? "نموذج دقيق يحافظ على الشعر والحواف، ومعه تنعيم للحواف وفرشاة للتعديل اليدوي."
                  : "A precise model keeps hair and edges, with edge refinement and a manual brush."}
              </p>
              <ul className="bg-feature-list">
                {(lang === "ar"
                  ? ["حواف دقيقة للشعر والتفاصيل", "المعالجة داخل المتصفح، بلا رفع", "قبل وبعد مع فرشاة للتعديل"]
                  : ["Clean edges for hair and fine detail", "Runs in the browser, nothing uploaded", "Before and after with a manual brush"]
                ).map(item => (
                  <li key={item}><span aria-hidden="true" />{item}</li>
                ))}
              </ul>
              <a href="/app.html#backgroundRemover" className="bg-feature-cta">
                {lang === "ar" ? "جرّب الأداة الآن" : "Try the tool now"}
                <ArrowUpLeft size={17} />
              </a>
            </div>
            <div className="bg-feature-visual">
              <BeforeAfter
                lang={lang === "ar" ? "ar" : "en"}
                original="/tools/background-remover/home-original.jpg"
                cutout="/tools/background-remover/home-cutout.png"
                width={720}
                height={960}
              />
            </div>
          </div>
        </section>
        <ScrollJourney lang={lang} />
        <section
          data-scroll-scene
          className="home-section home-container"
          id="tools"
        >
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">{t.toolsEyebrow}</span>
              <h2>{t.toolsTitle}</h2>
              <p>{t.toolsDesc}</p>
            </div>
            <a className="subtle-link" href="/app.html">
              {t.allTools}
              <ArrowUpLeft size={17} />
            </a>
          </div>
          <div className="tools-intro-card" data-scroll-scene>
            <HomeShapes variant="tools" />
            <div>
              <span className="small-pill">
                <Layers3 size={14} />
                {totalToolCount}{" "}
                {lang === "ar" ? "أداة، مكان واحد" : "tools, one home"}
              </span>
              <h3>
                {lang === "ar" ? (
                  <>
                    الملفات كتير.
                    <br />
                    الخطوات مش لازم تكون.
                  </>
                ) : (
                  <>
                    More files.
                    <br />
                    Not more steps.
                  </>
                )}
              </h3>
              <p>{t.catalogNote}</p>
              <a href="/app.html" className="text-action">
                {t.allTools}
                <ArrowUpLeft size={18} />
              </a>
            </div>
            <ToolsArt />
            <div className="file-formats" aria-hidden="true">
              {["PDF", "PNG", "MP4", "MP3", "DOCX", "SVG"].map((f) => (
                <span key={f}>{f}</span>
              ))}
            </div>
          </div>
          <ToolDirectory lang={lang} searchRef={searchRef} />
        </section>
        <section
          className="home-section home-container studio-section"
          data-scroll-scene
          id="studios"
        >
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">{t.studioEyebrow}</span>
              <h2>{t.studioTitle}</h2>
              <p>{t.studioDesc}</p>
            </div>
            <span className="studio-count">
              <i /> {String(studios.length + 1).padStart(2, "0")} CREATIVE
              SPACES
            </span>
          </div>
          <div className="studio-grid">
            {studios.map((s, i) => (
              <article
                key={s.id}
                data-scroll-scene
                id={s.id}
                className={`studio-card studio-${s.id} home-art`}
                style={{ "--studio-color": s.color } as React.CSSProperties}
              >
                <div className="studio-card-top">
                  <span className="studio-icon">
                    <s.icon size={20} />
                  </span>
                  <span>{s.eyebrow}</span>
                  <small>0{i + 1}</small>
                </div>
                <div
                  className="studio-art"
                  data-scroll-scene
                  role="img"
                  aria-label={`${t.illustration}: ${s.name[lang]}`}
                >
                  <HomeShapes variant="studio" />
                  {s.id === "storage" ? (
                    <StorageArt lang={lang} />
                  ) : s.id === "cv" ? (
                    <CvStudioArt lang={lang} />
                  ) : s.id === "teacherBoard" ? (
                    <TeacherBoardArt lang={lang} />
                  ) : s.id === "sheets" ? (
                    <SheetsArt lang={lang} />
                  ) : s.id === "design" ? (
                    <DesignArt lang={lang} />
                  ) : s.id === "video" ? (
                    <VideoArt />
                  ) : s.id === "svg" ? (
                    <SvgArt />
                  ) : (
                    <ReaderArt lang={lang} />
                  )}
                </div>
                <div className="studio-card-copy">
                  <h3>{s.name[lang]}</h3>
                  <h4>{s.description[lang]}</h4>
                  <p>{s.detail[lang]}</p>
                  <div className="studio-tags">
                    {s.tags[lang].map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <a href={s.href} className="studio-open">
                    {s.action[lang]}
                    <span>
                      <ArrowUpLeft size={19} />
                    </span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section
          data-scroll-scene
          className="home-section how-section"
          id="how"
        >
          <HomeShapes variant="how" />
          <div className="home-container">
            <span className="section-eyebrow">{t.howEyebrow}</span>
            <h2>{t.howTitle}</h2>
            <div className="how-grid">
              {t.steps.map(([title, description], i) => (
                <div
                  key={title}
                  data-scroll-scene
                  style={{ "--step-index": i } as React.CSSProperties}
                >
                  <span className="step-number">
                    0{i + 1}
                    <span>
                      {i === 0 ? (
                        <MousePointer2 size={20} />
                      ) : i === 1 ? (
                        <Sparkles size={20} />
                      ) : (
                        <ArrowUpLeft size={20} />
                      )}
                    </span>
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              ))}
            </div>
            <p className="home-privacy-note">{t.note}</p>
          </div>
        </section>
        <section data-scroll-scene className="home-container final-cta">
          <HomeShapes variant="cta" />
          <span className="cta-asterisk" aria-hidden="true">
            ✳
          </span>
          <span className="section-eyebrow">YOUR NEXT IDEA STARTS HERE.</span>
          <h2>{t.cta}</h2>
          <p>{t.ctaSub}</p>
          <button className="home-btn primary" onClick={goSearch}>
            {t.ctaButton}
            <ArrowUpLeft size={18} />
          </button>
          <div className="cta-ring" />
          <div className="cta-ring second" />
        </section>
      </main>
      <footer className="home-footer home-container" data-scroll-scene>
        <div className="footer-top">
          <a className="home-brand" href="#top" aria-label="UniTool">
            <BrandLogo width={128} height={32} className="restored-brand-logo" />
          </a>
          <nav
            aria-label={lang === "ar" ? "كل صفحات الموقع" : "All site pages"}
          >
            {sitePages
              .filter((p) => p.href !== "/index.html")
              .map((p) => (
                <a key={p.href} href={p.href}>
                  {p[lang]}
                </a>
              ))}
          </nav>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} UniTool. Built for your next idea.
          </span>
          <a href="#top">
            {t.top}
            <ArrowUp size={14} />
          </a>
        </div>
      </footer>
    </div>
  );
}
