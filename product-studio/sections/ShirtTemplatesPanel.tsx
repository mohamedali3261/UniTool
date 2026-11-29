import { useState } from "react";
import {
  applyShirtTemplate,
  shirtTemplates,
  transparentMotifs,
  motifPng,
} from "../core/studioTemplates";
import type { Project, Layer } from "../core/model";
export function ShirtTemplatesPanel({
  project,
  apply,
  add,
  ar,
}: {
  project: Project;
  apply: (p: Project) => void;
  add: (kind: Layer["kind"], p?: Partial<Layer>) => void;
  ar: boolean;
}) {
  const [confirm, setConfirm] = useState<string | null>(null);
  return (
    <section>
      <div className="ps-section-head">
        <span>✳</span>
        <h2>{ar ? "قوالب تيشيرتات جاهزة" : "Ready-made shirt templates"}</h2>
      </div>
      <div className="ps-template-grid">
        {shirtTemplates.map(([id, name, en, , color, text]) => (
          <button
            key={id}
            aria-label={ar ? name : en}
            onClick={() => setConfirm(id)}
          >
            <span className="ps-template-shirt" style={{ background: color }}>
              <b>{text.split("\n")[0]}</b>
            </span>
            {ar ? name : en}
          </button>
        ))}
      </div>
      {confirm && (
        <div role="group" aria-label={ar ? "تأكيد القالب" : "Confirm template"}>
          <p>
            {ar
              ? "تطبيق القالب يستبدل رسومات جميع الأجزاء ويختار تيشيرتًا مدمجًا. يمكنك التراجع."
              : "Applying replaces artwork on all parts and selects a built-in tee. You can undo."}
          </p>
          <button
            onClick={() => {
              apply(applyShirtTemplate(project, confirm));
              setConfirm(null);
            }}
          >
            {ar ? "تطبيق القالب" : "Apply template"}
          </button>
          <button onClick={() => setConfirm(null)}>
            {ar ? "إلغاء القالب" : "Cancel template"}
          </button>
        </div>
      )}
      <h3>{ar ? "رسومات PNG بدون خلفية" : "Transparent PNG artwork"}</h3>
      <div className="ps-motif-grid">
        {transparentMotifs.map((m) => (
          <button
            key={m.id}
            onClick={() =>
              add("image", {
                name: ar ? m.ar : m.en,
                src: motifPng(m.id),
                x: 262,
                y: 262,
                w: 500,
                h: 500,
              })
            }
          >
            <img src={motifPng(m.id)} alt="" />
            {ar ? m.ar : m.en}
          </button>
        ))}
      </div>
      <small>
        {ar
          ? "رسومات أصلية شفافة قابلة للتحريك والتلوين بأدوات الصور. يمكنك أيضًا رفع شعارك PNG بخلفية شفافة."
          : "Original transparent motifs. Move or recolor with image tools, or upload your own transparent PNG logo."}
      </small>
    </section>
  );
}
