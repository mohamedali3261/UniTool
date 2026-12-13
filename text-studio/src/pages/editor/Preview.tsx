import { useMemo, useState } from "react";
import type { Design, Lang } from "../../core/model";
import { canvasMeasure, svgDesign } from "../../core/render";
import { tr } from "./sections/shared";
export function Preview({
  design,
  lang,
  fontReady,
}: {
  design: Design;
  lang: Lang;
  fontReady: boolean;
}) {
  const [zoom, setZoom] = useState<number>(1);
  const result = useMemo(
    () => svgDesign(design, canvasMeasure(design)),
    [design, fontReady],
  );
  return (
    <section
      className="preview-panel"
      aria-label={tr(lang, "معاينة التصميم", "Design preview")}
    >
      <div className="preview-heading">
        <span>
          <i />
          {tr(lang, "معاينة مباشرة", "LIVE PREVIEW")}
        </span>
        <code>
          {design.width} × {design.height} PX
        </code>
      </div>
      <div className="zoom-controls">
        <span className="zoom-label">{tr(lang, "تكبير", "Zoom")}:</span>
        {[
          { label: tr(lang, "ملائم", "Fit"), value: 1 },
          { label: "100%", value: 1 },
          { label: "150%", value: 1.5 },
          { label: "200%", value: 2 },
        ].map((z) => (
          <button
            key={z.label}
            type="button"
            className={`zoom-btn ${zoom === z.value ? "zoom-active" : ""}`}
            onClick={() => setZoom(z.value)}
          >
            {z.label}
          </button>
        ))}
      </div>
      <div className="preview-stage">
        <div
          className="artboard"
          style={{
            aspectRatio: `${design.width}/${design.height}`,
            maxWidth: `min(100%,${Math.min(660, (620 * design.width) / design.height) * zoom}px)`,
            transform: zoom > 1 ? `scale(${zoom})` : "none",
            transformOrigin: "center center",
          }}
          dangerouslySetInnerHTML={{ __html: result.svg }}
        />
      </div>
      <div className="preview-footer">
        <span>
          {tr(lang, "حجم الخط الفعلي", "Actual font size")}:{" "}
          <strong>{result.layout.size}</strong>px
        </span>
        <span>
          {tr(lang, "تباعد الأسطر", "Line height")}: {design.lineHeight}
        </span>
        <span>100% {tr(lang, "محلي", "LOCAL")}</span>
        <span className="harmony-badge">
          {design.textGradient && design.effect === "glow"
            ? tr(lang, "انسجام عالي", "High harmony")
            : design.spacing > 0 && design.effect === "outline"
              ? tr(lang, "تنبيه: تباعد + حدود", "Warning: spacing + outline")
              : design.background === "transparent" && design.effect !== "none"
                ? tr(lang, "شفاف + تأثير", "Transparent + effect")
                : tr(lang, "متناسق", "Balanced")}
        </span>
      </div>
      {design.lineHeight < 1.2 && design.effect !== "none" && (
        <p className="notice warning" role="alert">
          {tr(
            lang,
            "تباعد الأسطر صغير مع وجود تأثير بصري. قد يتداخل النص بعد التصدير. زد تباعد الأسطر أو خفف التأثير.",
            "Line spacing is tight with a visual effect. Text may overlap after export. Increase line height or reduce the effect.",
          )}
        </p>
      )}
      {result.layout.overflow && (
        <p className="notice warning" role="alert">
          {tr(
            lang,
            "النص أكبر من المساحة وقد يتم قصّه. قلّل النص أو حجم الخط، أو كبّر اللوحة وقلّل الهوامش.",
            "Text exceeds the canvas and may be clipped. Shorten it, reduce the font/padding, or increase canvas size.",
          )}
        </p>
      )}
      <p className="preview-note">
        {tr(
          lang,
          "جمال الكلمة في تفاصيلها. جرّب قالبًا، ثم خلّيه على ذوقك.",
          "Great words deserve a little attention. Start with a template, then make it yours.",
        )}
      </p>
    </section>
  );
}
