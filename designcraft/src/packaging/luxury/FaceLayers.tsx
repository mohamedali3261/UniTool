import { useRef, useState } from "react";
import { loadLogo, type FaceLayer } from "./model";
export function FaceLayers({
  ar,
  layers,
  selected,
  select,
  change,
}: {
  ar: boolean;
  layers: FaceLayer[];
  selected: string | null;
  select: (id: string | null) => void;
  change: (layers: FaceLayer[]) => void;
}) {
  const upload = useRef<HTMLInputElement>(null),
    [error, setError] = useState("");
  const active = layers.find((l) => l.id === selected);
  const add = (type: FaceLayer["type"], content = "") => {
    if (layers.length >= 12) return;
    const layer: FaceLayer = {
      id: crypto.randomUUID(),
      type,
      content,
      color: "#d5b366",
      x: 0.5,
      y: 0.5,
      width: 0.5,
      height: type === "text" ? 0.09 : 0.3,
      rotation: 0,
      opacity: 1,
    };
    change([...layers, layer]);
    select(layer.id);
  };
  const patch = (p: Partial<FaceLayer>) =>
    change(layers.map((l) => (l.id === selected ? { ...l, ...p } : l)));
  return (
    <section className="lx-face-layers">
      <h3>{ar ? "عناصر الوجه المحدد" : "Selected face layers"}</h3>
      <p>
        {ar
          ? "أضف نصوصًا وصورًا وأشكالًا. اختر عنصرًا ثم اضغط على معاينة الوجه لنقله، أو استخدم أدوات الموضع والحجم."
          : "Add text, images and shapes. Select a layer and click the face to position it, or use the controls."}
      </p>
      <div className="lx-layer-actions">
        <button
          disabled={layers.length >= 12}
          onClick={() => add("text", ar ? "نص جديد" : "New text")}
        >
          {ar ? "إضافة نص" : "Add text"}
        </button>
        <button
          disabled={layers.length >= 12}
          onClick={() => upload.current?.click()}
        >
          {ar ? "إضافة صورة" : "Add image"}
        </button>
        <button disabled={layers.length >= 12} onClick={() => add("rect")}>
          {ar ? "إضافة مستطيل" : "Add rectangle"}
        </button>
        <button disabled={layers.length >= 12} onClick={() => add("circle")}>
          {ar ? "إضافة دائرة" : "Add circle"}
        </button>
      </div>
      <input
        ref={upload}
        hidden
        type="file"
        aria-label="Layer image file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            add("image", await loadLogo(file));
            setError("");
          } catch (err) {
            setError(String(err));
          }
        }}
      />
      {error && <p role="alert">{error}</p>}
      <label>
        {ar ? "العنصر المحدد" : "Selected layer"}
        <select
          aria-label="Selected layer"
          value={selected ?? ""}
          onChange={(e) => select(e.target.value || null)}
        >
          <option value="">{ar ? "الشعار الأساسي" : "Base branding"}</option>
          {layers.map((l, i) => (
            <option key={l.id} value={l.id}>
              {i + 1} · {l.type === "text" ? l.content.slice(0, 30) : l.type}
            </option>
          ))}
        </select>
      </label>
      {active && (
        <>
          {active.type === "text" && (
            <label>
              {ar ? "النص" : "Text"}
              <input
                aria-label="Layer text"
                value={active.content}
                maxLength={500}
                onChange={(e) => patch({ content: e.target.value })}
              />
            </label>
          )}
          {active.type !== "image" && (
            <label>
              {ar ? "لون العنصر" : "Layer color"}
              <input
                type="color"
                aria-label="Layer color"
                value={active.color}
                onChange={(e) => patch({ color: e.target.value })}
              />
            </label>
          )}
          {(["x", "y", "width", "height", "rotation", "opacity"] as const).map(
            (key, i) => (
              <label key={key}>
                {
                  (ar
                    ? [
                        "الموضع الأفقي",
                        "الموضع الرأسي",
                        "العرض",
                        "الارتفاع / حجم الخط",
                        "الدوران",
                        "الشفافية",
                      ]
                    : [
                        "Horizontal position",
                        "Vertical position",
                        "Width",
                        "Height / font size",
                        "Rotation",
                        "Opacity",
                      ])[i]
                }
                <input
                  type="range"
                  aria-label={`Layer ${key}`}
                  min={key === "rotation" ? -180 : 0}
                  max={key === "rotation" ? 180 : 100}
                  value={
                    key === "rotation"
                      ? active[key]
                      : Math.round(active[key] * 100)
                  }
                  onChange={(e) =>
                    patch({
                      [key]: +e.target.value / (key === "rotation" ? 1 : 100),
                    })
                  }
                />
              </label>
            ),
          )}
          <div className="lx-layer-actions">
            <button
              onClick={() => {
                const copy = {
                  ...active,
                  id: crypto.randomUUID(),
                  x: Math.min(1, active.x + 0.05),
                };
                if (layers.length < 12) {
                  change([...layers, copy]);
                  select(copy.id);
                }
              }}
            >
              {ar ? "نسخ العنصر" : "Duplicate layer"}
            </button>
            <button
              onClick={() =>
                change([...layers.filter((l) => l.id !== selected), active])
              }
            >
              {ar ? "إحضار للأمام" : "Bring to front"}
            </button>
            <button
              onClick={() =>
                change([active, ...layers.filter((l) => l.id !== selected)])
              }
            >
              {ar ? "إرسال للخلف" : "Send to back"}
            </button>
            <button
              onClick={() => {
                change(layers.filter((l) => l.id !== selected));
                select(null);
              }}
            >
              {ar ? "حذف العنصر" : "Delete layer"}
            </button>
          </div>
        </>
      )}
      <small>{layers.length}/12</small>
    </section>
  );
}
