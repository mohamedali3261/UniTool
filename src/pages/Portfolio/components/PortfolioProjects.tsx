import type { CSSProperties } from "react";
import { ArrowUpLeft, FileText, Film, Layers, Palette, Shapes, Type } from "lucide-react";
import { copy, PROJECTS, type Lang, type PortfolioProject } from "../data";

const icons = { layers: Layers, palette: Palette, shapes: Shapes, type: Type, film: Film, file: FileText };

export function PortfolioProjects({ lang }: { lang: Lang }) {
  const t = copy[lang];
  return (
    <section className="pf-projects pf-section-shell" id="projects" aria-labelledby="projects-title">
      <div className="pf-section-heading-row"><div><span className="pf-section-kicker">{t.projectsEyebrow}</span><h2 id="projects-title">{t.projectsTitle}</h2><p>{t.projectsDescription}</p></div></div>
      <div className="pf-project-grid">{PROJECTS.map((project: PortfolioProject, index) => { const Icon = icons[project.icon]; return <a className="pf-project-card" href={project.href} key={project.id} data-reveal style={{ "--reveal-delay": `${index * 70}ms` } as CSSProperties}><div className="pf-project-art" data-color-preview><span className="pf-project-icon"><Icon size={25} /></span><span className="pf-project-number">0{index + 1}</span><i /><i /></div><div className="pf-project-copy"><div className="pf-project-tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><h3>{lang === "ar" ? project.titleAr : project.titleEn}</h3><p>{lang === "ar" ? project.descriptionAr : project.descriptionEn}</p><span className="pf-project-link">{t.viewProject}<ArrowUpLeft size={14} /></span></div></a>; })}</div>
    </section>
  );
}
