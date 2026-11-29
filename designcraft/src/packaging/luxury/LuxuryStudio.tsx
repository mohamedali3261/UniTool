import { useCallback, useEffect, useRef, useState } from "react";
import type { ProjectItem } from "../../types";
import {
  luxuryKinds,
  luxuryFaces,
  faceNames,
  newLuxuryDesign,
  validateLuxury,
  loadLogo,
  faceSize,
  type LuxuryDesign,
  type LuxuryFace,
  type LuxuryKind,
} from "./model";
import { FaceBackground } from "./FaceBackground";
import { FaceLayers } from "./FaceLayers";
import { perfumeReadyTemplates } from "./perfumeReady";
import { faceCanvas, graphicFaceProject } from "./artwork";
import { LuxuryPreview, type LuxuryPreviewHandle } from "./LuxuryPreview";
import { downloadBlob } from "../../../../src/utils/download";
import "./luxury.css";
const storageKey = "unitool.luxury-box.v1";
export function LuxuryStudio({
  kind,
  initialDesign,
  ar,
  close,
  onCreate,
}: {
  kind: LuxuryKind;
  initialDesign?: LuxuryDesign;
  ar: boolean;
  close: () => void;
  onCreate: (p: ProjectItem) => void;
}) {
  const [design, setDesign] = useState<LuxuryDesign>(() => {
      if (initialDesign) return validateLuxury(initialDesign);
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const d = validateLuxury(JSON.parse(raw));
          if (d.kind === kind) return d;
        }
      } catch {}
      return newLuxuryDesign(kind);
    }),
    [face, setFace] = useState<LuxuryFace>(
      kind === "perfume-wrap" ? "lid" : "front",
    ),
    [selectedLayer, setSelectedLayer] = useState<string | null>(null),
    [opening, setOpening] = useState(0.5),
    [exploded, setExploded] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [art, setArt] = useState("");
  const latestDesign = useRef(design);
  latestDesign.current = design;
  const finish = useCallback(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(latestDesign.current));
    } catch {}
    close();
  }, [close]);
  const preview = useRef<LuxuryPreviewHandle>(null),
    dialog = useRef<HTMLDivElement>(null),
    upload = useRef<HTMLInputElement>(null),
    projectFile = useRef<HTMLInputElement>(null);
  const f = design.faces[face];
  const patch = (p: Partial<LuxuryDesign>) =>
      setDesign((d) => ({ ...d, ...p })),
    patchFace = (p: Partial<typeof f>) =>
      setDesign((d) => ({
        ...d,
        faces: { ...d.faces, [face]: { ...d.faces[face], ...p } },
      }));
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        finish();
      }
      if (e.key === "Tab") {
        const els = Array.from(
          dialog.current!.querySelectorAll<HTMLElement>(
            'button:not(:disabled),input:not([hidden]),select,[tabindex="0"]',
          ),
        ).filter((e) => e.getClientRects().length);
        const first = els[0],
          last = els.at(-1);
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === dialog.current)
        ) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    return () => {
      document.body.style.overflow = bodyOverflow;
      document.removeEventListener("keydown", key, true);
      old?.focus();
    };
  }, [finish]);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(design));
      } catch {
        setError(
          ar
            ? "تعذر الحفظ المحلي؛ نزّل ملف المشروع للاحتفاظ به."
            : "Local save failed; download your project to keep it.",
        );
      }
    }, 400);
    return () => clearTimeout(t);
  }, [design, ar]);
  useEffect(() => {
    let live = true;
    faceCanvas(design, face)
      .then((c) => {
        if (live) setArt(c.toDataURL());
      })
      .catch((e) => {
        if (live) setError(String(e));
      });
    return () => {
      live = false;
    };
  }, [design, face]);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };
  const size = faceSize(design, face),
    current = luxuryKinds.find((k) => k.id === design.kind)!;
  return (
    <div className="lx-backdrop">
      <div
        className="lx-studio"
        role="dialog"
        aria-modal="true"
        aria-label={
          ar ? "مصمم علب العطور الفاخرة" : "Luxury perfume packaging designer"
        }
        ref={dialog}
        tabIndex={-1}
        dir={ar ? "rtl" : "ltr"}
      >
        <header>
          <div>
            <small>UNITOOL / RIGID PACKAGING LAB</small>
            <h2>{ar ? current.ar : current.en}</h2>
          </div>
          <button
            onClick={finish}
            aria-label={ar ? "إغلاق مصمم العلب" : "Close luxury designer"}
          >
            ×
          </button>
        </header>
        <div className="lx-layout">
          <main>
            <LuxuryPreview
              ref={preview}
              design={design}
              opening={opening}
              exploded={exploded}
              ar={ar}
            />
            <div className="lx-view-controls">
              <label>
                {ar ? "فتح العلبة" : "Open box"}
                <input
                  aria-label={ar ? "نسبة فتح العلبة" : "Box opening"}
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(opening * 100)}
                  onChange={(e) => setOpening(+e.target.value / 100)}
                />
                <output>{Math.round(opening * 100)}%</output>
              </label>
              <label>
                {ar ? "تفكيك العلبة" : "Exploded view"}
                <input
                  type="range"
                  min="0"
                  max="100"
                  aria-label={ar ? "نسبة تفكيك العلبة" : "Box exploded view"}
                  value={Math.round(exploded * 100)}
                  onChange={(e) => setExploded(+e.target.value / 100)}
                />
                <output>{Math.round(exploded * 100)}%</output>
              </label>
              <button
                onClick={() => {
                  setExploded(0);
                  setOpening(0);
                }}
              >
                {ar ? "إعادة التجميع" : "Reassemble"}
              </button>
              <button onClick={() => preview.current?.reset()}>
                {ar ? "إعادة الكاميرا" : "Reset camera"}
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    downloadBlob(
                      await preview.current!.png(),
                      "luxury-box-3d.png",
                      { silent: true },
                    );
                  })
                }
              >
                {ar ? "صورة 3D — 2048px" : "3D image — 2048px"}
              </button>
            </div>
            <div className="lx-artwork">
              <div>
                <h3>{ar ? "تصميم الوجه" : "Face artwork"}</h3>
                <small>
                  {size.w.toFixed(1)} × {size.h.toFixed(1)} mm ·{" "}
                  {ar
                    ? "اسمي، دون تعويض التصنيع"
                    : "nominal, no tooling compensation"}
                </small>
              </div>
              <nav aria-label={ar ? "أوجه العلبة" : "Box faces"}>
                {luxuryFaces
                  .filter(
                    (k) =>
                      !(["tube", "hex"].includes(design.kind) && k === "left"),
                  )
                  .map((k) => (
                    <button
                      key={k}
                      aria-pressed={face === k}
                      onClick={() => {
                        setFace(k);
                        setSelectedLayer(null);
                      }}
                    >
                      {faceNames[k][ar ? 0 : 1]}
                    </button>
                  ))}
              </nav>
              <button
                className="lx-artboard"
                aria-label={
                  ar
                    ? "تحديد موضع الشعار على الوجه"
                    : "Position artwork on face"
                }
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  if (
                    selectedLayer &&
                    f.layers?.some((l) => l.id === selectedLayer)
                  ) {
                    patchFace({
                      layers: f.layers.map((l) =>
                        l.id === selectedLayer
                          ? {
                              ...l,
                              x: Math.max(
                                0,
                                Math.min(1, (e.clientX - r.left) / r.width),
                              ),
                              y: Math.max(
                                0,
                                Math.min(1, (e.clientY - r.top) / r.height),
                              ),
                            }
                          : l,
                      ),
                    });
                    return;
                  }
                  patchFace({
                    x: Math.max(
                      0.05,
                      Math.min(0.95, (e.clientX - r.left) / r.width),
                    ),
                    y: Math.max(
                      0.05,
                      Math.min(0.95, (e.clientY - r.top) / r.height),
                    ),
                  });
                }}
              >
                {art && (
                  <img
                    src={art}
                    alt={ar ? "معاينة تصميم الوجه" : "Face artwork preview"}
                  />
                )}
              </button>
              <small>
                {ar
                  ? "اضغط داخل الوجه لوضع العلامة؛ أو استخدم منزلقات الموضع."
                  : "Click the face to position the branding, or use the position controls."}
              </small>
            </div>
          </main>
          <aside>
            <section>
              <h3>{ar ? "هيكل العلبة" : "Box construction"}</h3>
              <select
                aria-label={ar ? "شكل العلبة" : "Box shape"}
                value={design.kind}
                onChange={(e) => {
                  const next = newLuxuryDesign(e.target.value as LuxuryKind);
                  patch({
                    kind: next.kind,
                    width: next.width,
                    height: next.height,
                    depth: next.depth,
                    finish: next.finish,
                  });
                }}
              >
                {luxuryKinds.map((k) => (
                  <option key={k.id} value={k.id}>
                    {ar ? k.ar : k.en}
                  </option>
                ))}
              </select>
              {design.kind === "perfume-wrap" && (
                <label>
                  <input
                    aria-label={
                      ar ? "إظهار زجاجة توضيحية" : "Show sample bottle"
                    }
                    type="checkbox"
                    checked={!!design.showBottle}
                    onChange={(e) => patch({ showBottle: e.target.checked })}
                  />
                  {ar
                    ? "زجاجة توضيحية بدون علامة تجارية"
                    : "Unbranded sample bottle"}
                </label>
              )}
              <label>
                {ar ? "حامل الزجاجات" : "Bottle insert"}
                <select
                  aria-label="Bottle insert"
                  disabled={design.kind === "hex" || design.kind === "tube"}
                  value={design.insert ?? "none"}
                  onChange={(e) =>
                    patch({ insert: e.target.value as LuxuryDesign["insert"] })
                  }
                >
                  <option value="none">{ar ? "بدون" : "None"}</option>
                  <option value="single">
                    {ar ? "تجويف واحد" : "Single cavity"}
                  </option>
                  <option value="triple">
                    {ar ? "ثلاثة تجاويف" : "Three cavities"}
                  </option>
                </select>
              </label>
              {(["width", "height", "depth", "thickness"] as const).map(
                (k, i) => (
                  <label key={k}>
                    {
                      (ar
                        ? ["العرض / القطر", "الارتفاع", "العمق", "سماكة اللوح"]
                        : [
                            "Width / diameter",
                            "Height",
                            "Depth",
                            "Board thickness",
                          ])[i]
                    }{" "}
                    (mm)
                    <input
                      aria-label={k}
                      type="number"
                      min={k === "thickness" ? 1 : 40}
                      max={k === "thickness" ? 5 : 400}
                      step={k === "thickness" ? 0.5 : 1}
                      disabled={
                        k === "depth" &&
                        (design.kind === "tube" || design.kind === "hex")
                      }
                      value={design[k]}
                      onChange={(e) => {
                        const value = +e.target.value;
                        if (Number.isFinite(value))
                          patch({
                            [k]: Math.max(
                              k === "thickness" ? 1 : 40,
                              Math.min(k === "thickness" ? 5 : 400, value),
                            ),
                          });
                      }}
                    />
                  </label>
                ),
              )}
            </section>
            <section>
              <h3>{ar ? "الخامة والألوان" : "Material & palette"}</h3>
              {design.kind === "perfume-wrap" && (
                <label>
                  {ar ? "هوية العلبة" : "Box palette"}
                  <select
                    aria-label="Box palette"
                    value=""
                    onChange={(e) => {
                      const p = perfumeReadyTemplates.find(
                        (p) => p.id === e.target.value,
                      );
                      if (p)
                        patch({
                          color: p.color,
                          lining: p.lining,
                          accent: p.accent,
                          pattern: p.pattern,
                        });
                    }}
                  >
                    <option value="" disabled>
                      {ar ? "اختيار ألوان جاهزة" : "Choose palette"}
                    </option>
                    {perfumeReadyTemplates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {ar ? p.ar : p.en}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {(["color", "lining", "accent"] as const).map((k, i) => (
                <label key={k}>
                  {
                    (ar
                      ? ["اللون الخارجي", "البطانة", "لون الطباعة / الفويل"]
                      : ["Outer color", "Lining", "Artwork / foil color"])[i]
                  }
                  <input
                    type="color"
                    aria-label={k}
                    value={design[k]}
                    onChange={(e) => patch({ [k]: e.target.value })}
                  />
                </label>
              ))}
              <label>
                {ar ? "التشطيب" : "Finish"}
                <select
                  aria-label="Finish"
                  value={design.finish}
                  onChange={(e) =>
                    patch({ finish: e.target.value as LuxuryDesign["finish"] })
                  }
                >
                  <option value="matte">
                    {ar ? "ورق مطفي" : "Matte paper"}
                  </option>
                  <option value="satin">{ar ? "ساتان" : "Satin"}</option>
                  <option value="wood">
                    {ar ? "خشب — نسيج إجرائي" : "Wood — procedural grain"}
                  </option>
                </select>
              </label>
              <label>
                {ar ? "زخرفة" : "Pattern"}
                <select
                  aria-label="Pattern"
                  value={design.pattern}
                  onChange={(e) =>
                    patch({
                      pattern: e.target.value as LuxuryDesign["pattern"],
                    })
                  }
                >
                  <option value="plain">{ar ? "سادة" : "Plain"}</option>
                  <option value="lattice">
                    {ar ? "شبكة هندسية" : "Geometric lattice"}
                  </option>
                  <option value="botanical">
                    {ar ? "نباتي" : "Botanical"}
                  </option>
                </select>
              </label>
            </section>
            <section>
              <h3>
                {ar ? "علامتك على الوجه المحدد" : "Selected face branding"}
              </h3>
              <label>
                {ar ? "اسم الشركة" : "Brand name"}
                <input
                  aria-label={ar ? "اسم الشركة على العلبة" : "Box brand name"}
                  maxLength={60}
                  value={f.brand}
                  onChange={(e) => patchFace({ brand: e.target.value })}
                />
              </label>
              <label>
                {ar ? "وصف المنتج" : "Product subtitle"}
                <input
                  aria-label="Product subtitle"
                  maxLength={120}
                  value={f.subtitle}
                  onChange={(e) => patchFace({ subtitle: e.target.value })}
                />
              </label>
              <FaceBackground
                ar={ar}
                f={f}
                color={design.color}
                accent={design.accent}
                patchFace={patchFace}
                applyAll={(background) =>
                  setDesign((d) => ({
                    ...d,
                    faces: Object.fromEntries(
                      luxuryFaces.map((k) => [
                        k,
                        {
                          ...d.faces[k],
                          background: structuredClone(background),
                        },
                      ]),
                    ) as LuxuryDesign["faces"],
                  }))
                }
              />
              <button onClick={() => upload.current?.click()}>
                {ar ? "رفع شعار PNG / صورة" : "Upload logo PNG / image"}
              </button>
              <input
                ref={upload}
                aria-label="Logo file"
                hidden
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file)
                    void run(async () =>
                      patchFace({ logo: await loadLogo(file) }),
                    );
                  e.target.value = "";
                }}
              />
              {f.logo && (
                <button onClick={() => patchFace({ logo: "" })}>
                  {ar ? "حذف صورة الشعار" : "Remove logo image"}
                </button>
              )}
              {(["x", "y", "scale"] as const).map((k, i) => (
                <label key={k}>
                  {
                    (ar
                      ? ["الموضع الأفقي", "الموضع الرأسي", "حجم العلامة"]
                      : [
                          "Horizontal position",
                          "Vertical position",
                          "Branding size",
                        ])[i]
                  }
                  <input
                    aria-label={`Artwork ${k}`}
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(f[k] * 100)}
                    onChange={(e) => patchFace({ [k]: +e.target.value / 100 })}
                  />
                </label>
              ))}
            </section>
            <FaceLayers
              key={face}
              ar={ar}
              layers={f.layers ?? []}
              selected={selectedLayer}
              select={setSelectedLayer}
              change={(layers) => patchFace({ layers })}
            />
            <section className="lx-export">
              <h3>{ar ? "حفظ وتصدير" : "Save & export"}</h3>
              <button
                disabled={busy}
                onClick={() =>
                  downloadBlob(
                    new Blob([JSON.stringify(design, null, 2)], {
                      type: "application/json",
                    }),
                    "luxury-box-project.json",
                    { silent: true },
                  )
                }
              >
                {ar ? "تنزيل مشروع قابل للتعديل" : "Download editable project"}
              </button>
              <button onClick={() => projectFile.current?.click()}>
                {ar ? "استيراد مشروع العلبة" : "Import box project"}
              </button>
              <input
                ref={projectFile}
                aria-label="Luxury project file"
                type="file"
                hidden
                accept="application/json,.json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file)
                    void run(async () => {
                      if (file.size > 20e6)
                        throw Error("Project exceeds 20 MB");
                      setDesign(validateLuxury(JSON.parse(await file.text())));
                    });
                  e.target.value = "";
                }}
              />
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const { default: JSZip } = await import("jszip"),
                      zip = new JSZip();
                    for (const k of luxuryFaces) {
                      const c = await faceCanvas(design, k),
                        blob = await new Promise<Blob>((res, rej) =>
                          c.toBlob((b) =>
                            b ? res(b) : rej(Error("Export failed")),
                          ),
                        );
                      zip.file(`${k}-artwork.png`, blob);
                    }
                    zip.file("project.json", JSON.stringify(design, null, 2));
                    zip.file(
                      "README.txt",
                      "Concept artwork only. Nominal dimensions in project.json. Images are screen-resolution textures, not production dielines or certified print DPI. Rigid boxes require separate board cutting, wraps, hinges, magnet and insert specifications. Prototype with your manufacturer.",
                    );
                    downloadBlob(
                      await zip.generateAsync({ type: "blob" }),
                      "luxury-box-artwork.zip",
                      { silent: true },
                    );
                  })
                }
              >
                {ar ? "تنزيل أوجه التصميم ZIP" : "Download face artwork ZIP"}
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const p = await graphicFaceProject(design, face);
                    onCreate(p);
                    finish();
                  })
                }
              >
                {ar
                  ? "فتح هذا الوجه في مصمم الجرافيك"
                  : "Open this face in graphic designer"}
              </button>
              <small>
                {ar
                  ? "يفتح نسخة مستقلة بنصوص وشعار قابلين للتحرير. تعديلات المصمم العام لا ترجع تلقائيًا إلى نموذج 3D."
                  : "Opens an independent editable artwork copy. General-editor changes do not automatically sync back to 3D."}
              </small>
            </section>
          </aside>
        </div>
        <footer>
          <p>
            {ar
              ? "معاينة مفاهيمية للأشكال الثمانية، وليست مخططات تصنيع. الأبعاد اسمية؛ الفتح حركة توضيحية وليست محاكاة تصادم. البطانة والمغناطيس والتعويضات تحتاج مراجعة المصنع. صور الأوجه للتصميم وليست طباعة معتمدة DPI."
              : "Concept models of eight constructions, not production dielines. Nominal dimensions; opening is illustrative, not collision simulation. Manufacturer must specify inserts, magnets and allowances. Face images are artwork previews, not DPI-certified print files."}
          </p>
          {busy && (
            <span role="status">{ar ? "جارٍ التجهيز…" : "Preparing…"}</span>
          )}
          {error && <p role="alert">{error}</p>}
        </footer>
      </div>
    </div>
  );
}
