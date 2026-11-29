import { useEffect, useState } from "react";
import type { Project, Layer } from "../core/model";
export function BrandPanel({
  project,
  patch,
  add,
  ar,
}: {
  project: Project;
  patch: (p: Partial<Project>) => void;
  add: (kind: Layer["kind"], p?: Partial<Layer>) => void;
  ar: boolean;
}) {
  const [name, setName] = useState(project.appearance.brandName ?? "");
  useEffect(
    () => setName(project.appearance.brandName ?? ""),
    [project.appearance.brandName],
  );
  if (["pants", "shorts", "tote"].includes(project.product)) return null;
  return (
    <section>
      <div className="ps-section-head">
        <span>®</span>
        <h2>{ar ? "علامة شركتك" : "Your company label"}</h2>
      </div>
      <label>
        {ar ? "اسم الشركة — حتى 40 حرفًا" : "Company name — up to 40 characters"}
        <input
          data-company-name
          aria-label={ar ? "اسم الشركة" : "Company name"}
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <button
        onClick={() =>
          patch({
            appearance: { ...project.appearance, brandName: name.trim() },
          })
        }
      >
        {ar ? "تطبيق علامة الرقبة" : "Apply neck label"}
      </button>
      <button
        disabled={!name.trim()}
        onClick={() =>
          add("text", {
            name: "Company logo",
            text: name.trim(),
            x: 625,
            y: 180,
            w: 260,
            h: 100,
            color: "#efe9da",
            font: "Arial",
          })
        }
      >
        {ar ? "إضافة اسم الشركة كطباعة" : "Add company name as print"}
      </button>
      {project.appearance.brandName && (
        <button
          onClick={() => {
            setName("");
            patch({
              appearance: { ...project.appearance, brandName: undefined },
            });
          }}
        >
          {ar ? "إزالة علامة الرقبة" : "Remove neck label"}
        </button>
      )}
      <small>
        {ar
          ? "علامة الرقبة للمعاينة على التيشيرت المدمج فقط، وتُحفظ في المشروع. لتصدير الاسم ضمن ملفات الطباعة استخدم زر إضافته كطباعة."
          : "Neck label is a saved preview detail for built-in tees only. Add the name as print to include it in production print files."}
      </small>
    </section>
  );
}
