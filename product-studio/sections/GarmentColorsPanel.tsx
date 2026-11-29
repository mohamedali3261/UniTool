import { trimZones, trimNames } from "../core/garmentColors";
import type { Project } from "../core/model";
import type { Appearance } from "../core/fabric";
export function GarmentColorsPanel({
  project,
  onChange,
  ar,
}: {
  project: Project;
  onChange: (a: Appearance) => void;
  ar: boolean;
}) {
  const a = project.appearance;
  return (
    <section className="ps-garment-colors">
      <div className="ps-section-head">
        <span>◒</span>
        <h2>{ar ? "ألوان الأجزاء والظهر" : "Trims & rear fabric"}</h2>
      </div>
      <label>
        {ar ? "لون الظهر بالكامل" : "Full back color"}
        <input
          type="color"
          aria-label={ar ? "لون ظهر القطعة" : "Garment back color"}
          value={a.backColor ?? project.color}
          onChange={(e) => onChange({ ...a, backColor: e.target.value })}
        />
      </label>
      <button onClick={() => onChange({ ...a, backColor: undefined })}>
        {ar ? "ربط الظهر بلون القماش" : "Use body color on back"}
      </button>
      <p>
        {ar
          ? "اختر الظهر من خريطة القطع لإضافة الصور والنصوص والأشكال عليه. لون الظهر لا يغيّر ألوان الطبعات."
          : "Choose Back in the pattern map to add images, text and shapes. Rear fabric color does not recolor prints."}
      </p>
      {!["tote", "pants", "shorts"].includes(project.product) &&
        !project.customModel && (
          <>
            {trimZones.map((zone) => {
              const trim = a.trims?.[zone];
              const patch = (p: Partial<NonNullable<typeof trim>>) =>
                onChange({
                  ...a,
                  trims: {
                    ...a.trims,
                    [zone]: {
                      color: trim?.color ?? project.color,
                      ...trim,
                      ...p,
                    },
                  },
                });
              return (
                <fieldset key={zone}>
                  <legend>{trimNames[zone][ar ? 0 : 1]}</legend>
                  <label>
                    {ar ? "اللون" : "Color"}
                    <input
                      type="color"
                      aria-label={`${ar ? "لون" : "Color"} ${trimNames[zone][ar ? 0 : 1]}`}
                      value={trim?.color ?? project.color}
                      onChange={(e) => patch({ color: e.target.value })}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={trim?.striped ?? false}
                      onChange={(e) => patch({ striped: e.target.checked })}
                    />
                    {ar ? "خطوط ريب متبادلة" : "Alternating rib stripes"}
                  </label>
                  {trim?.striped && (
                    <label>
                      {ar ? "لون الخطوط" : "Stripe color"}
                      <input
                        type="color"
                        aria-label={`Stripe ${zone}`}
                        value={trim.stripeColor ?? "#e4dfcf"}
                        onChange={(e) => patch({ stripeColor: e.target.value })}
                      />
                    </label>
                  )}
                  <button
                    onClick={() => {
                      const trims = { ...a.trims };
                      delete trims[zone];
                      onChange({ ...a, trims });
                    }}
                  >
                    {ar ? "ربط بلون القماش" : "Match body color"}
                  </button>
                </fieldset>
              );
            })}
            <button
              onClick={() => {
                const first = a.trims?.leftCuff ?? { color: project.color };
                onChange({
                  ...a,
                  trims: { ...a.trims, rightCuff: { ...first } },
                });
              }}
            >
              {ar ? "توحيد نهايتي الأكمام" : "Match both cuffs"}
            </button>
          </>
        )}
      {["pants", "shorts"].includes(project.product) &&
        !project.customModel && (
          <fieldset>
            <legend>
              {ar ? "ألوان الخصر ونهايات الأرجل" : "Waist & leg hems"}
            </legend>
            {(["hem", "leftCuff", "rightCuff"] as const).map((zone, i) => (
              <label key={zone}>
                {
                  (ar
                    ? ["حزام الخصر", "نهاية الرجل اليسرى", "نهاية الرجل اليمنى"]
                    : ["Waistband", "Left leg hem", "Right leg hem"])[i]
                }
                <input
                  type="color"
                  aria-label={`Bottoms ${zone}`}
                  value={a.trims?.[zone]?.color ?? project.color}
                  onChange={(e) =>
                    onChange({
                      ...a,
                      trims: {
                        ...a.trims,
                        [zone]: { ...a.trims?.[zone], color: e.target.value },
                      },
                    })
                  }
                />
              </label>
            ))}
          </fieldset>
        )}
      {project.customModel && (
        <small>
          {ar
            ? "تلوين الحواف المنفصل متاح للموديلات المدمجة؛ الموديل المستورد يحتاج أجزاء خامات مستقلة."
            : "Independent trim coloring is available for built-in garments; imported assets require separate material parts."}
        </small>
      )}
    </section>
  );
}
