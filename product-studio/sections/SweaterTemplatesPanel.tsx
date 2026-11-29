import { applySweaterTemplate } from "../core/studioTemplates";
import type { Project } from "../core/model";
export function SweaterTemplatesPanel({
  project,
  change,
  ar,
}: {
  project: Project;
  change: (p: Project) => void;
  ar: boolean;
}) {
  return (
    <section className="ps-sweater-templates">
      <h3>{ar ? "قوالب هودي وسويتشيرت" : "Hoodie & sweatshirt starters"}</h3>
      <small>
        {ar
          ? "قالب جديد يستبدل الطبعات الحالية؛ يمكنك التراجع."
          : "A starter replaces current artwork; Undo remains available."}
      </small>
      <div className="ps-add-row">
        <button onClick={() => change(applySweaterTemplate(project, "forest"))}>
          {ar ? "غابة — قالب مخطط" : "Forest striped hoodie"}
        </button>
        <button onClick={() => change(applySweaterTemplate(project, "sport"))}>
          {ar ? "نادي — قالب رياضي" : "Athletic sweatshirt"}
        </button>
      </div>
    </section>
  );
}
