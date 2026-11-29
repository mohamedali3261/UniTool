import type { FaceDesign } from "./model";
export function FaceBackground({
  ar,
  f,
  color,
  accent,
  patchFace,
  applyAll,
}: {
  ar: boolean;
  f: FaceDesign;
  color: string;
  accent: string;
  patchFace: (p: Partial<FaceDesign>) => void;
  applyAll: (fill: NonNullable<FaceDesign["background"]>) => void;
}) {
  return (
    <fieldset className="lx-face-background">
      <legend>{ar ? "لون الوجه بالكامل" : "Full-face background"}</legend>
      <p>
        {ar
          ? "يغطي الوجه المحدد كله، مع الاحتفاظ بالنص والشعار. اختر الظهر من أزرار الأوجه لتلوينه."
          : "Covers the selected face, preserving text and logo. Select Back to color the rear face."}
      </p>
      <label>
        {ar ? "طريقة التلوين" : "Fill mode"}
        <select
          aria-label="Face fill mode"
          value={f.background?.mode ?? "default"}
          onChange={(e) =>
            patchFace({
              background:
                e.target.value === "default"
                  ? undefined
                  : {
                      mode: e.target.value as "solid" | "gradient",
                      color: f.background?.color ?? color,
                      color2: f.background?.color2 ?? accent,
                      angle: f.background?.angle ?? 0,
                    },
            })
          }
        >
          <option value="default">
            {ar ? "ألوان وخامة العلبة" : "Box material"}
          </option>
          <option value="solid">{ar ? "لون واحد" : "Solid color"}</option>
          <option value="gradient">
            {ar ? "لونان مندمجان" : "Two-color gradient"}
          </option>
        </select>
      </label>
      {f.background && (
        <>
          <label>
            {ar ? "اللون الأول" : "First color"}
            <input
              type="color"
              aria-label="Face first color"
              value={f.background.color}
              onChange={(e) =>
                patchFace({
                  background: {
                    ...f.background!,
                    color: e.target.value,
                  },
                })
              }
            />
          </label>
          {f.background.mode === "gradient" && (
            <>
              <label>
                {ar ? "اللون الثاني" : "Second color"}
                <input
                  type="color"
                  aria-label="Face second color"
                  value={f.background.color2}
                  onChange={(e) =>
                    patchFace({
                      background: {
                        ...f.background!,
                        color2: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label>
                {ar ? "اتجاه الدمج" : "Gradient direction"}
                <input
                  type="range"
                  aria-label="Face gradient angle"
                  min="0"
                  max="360"
                  value={f.background.angle}
                  onChange={(e) =>
                    patchFace({
                      background: {
                        ...f.background!,
                        angle: +e.target.value,
                      },
                    })
                  }
                />
              </label>
            </>
          )}
          <button onClick={() => applyAll(f.background!)}>
            {ar ? "تطبيق اللون على كل الأوجه" : "Apply fill to all faces"}
          </button>
        </>
      )}
    </fieldset>
  );
}
