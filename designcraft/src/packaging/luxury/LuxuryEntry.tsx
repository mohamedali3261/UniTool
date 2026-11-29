import { PerfumeReadyTemplates } from "./PerfumeReadyTemplates";
import { readyPerfumeDesign, type PerfumeReadyId } from "./perfumeReady";
import { lazy, Suspense, useCallback, useState } from "react";
import type { ProjectItem } from "../../types";
import { luxuryKinds, validateLuxury, type LuxuryKind } from "./model";
import "./luxury.css";
const Designer = lazy(() =>
  import("./LuxuryStudio").then((m) => ({ default: m.LuxuryStudio })),
);
function BoxIcon({ kind }: { kind: LuxuryKind }) {
  return (
    <svg viewBox="0 0 180 125" aria-hidden="true">
      <defs>
        <linearGradient id={`lx-${kind}`}>
          <stop stopColor="#685645" />
          <stop offset="1" stopColor="#292b28" />
        </linearGradient>
      </defs>
      {kind === "tube" ? (
        <>
          <path
            d="M58 32v66c0 18 64 18 64 0V32"
            fill={`url(#lx-${kind})`}
            stroke="#d4bb7d"
          />
          <ellipse
            cx="90"
            cy="32"
            rx="32"
            ry="12"
            fill="#5b5140"
            stroke="#d4bb7d"
          />
          <path d="M58 83c0 15 64 15 64 0" stroke="#d4bb7d" fill="none" />
        </>
      ) : kind === "hex" ? (
        <>
          <path
            d="M40 35l30-17h45l27 18v62l-28 18H70L40 98Z"
            fill={`url(#lx-${kind})`}
            stroke="#d4bb7d"
          />
          <path
            d="M40 35l30 17h44l28-16M70 52v64m44-64v64M40 81l30 17h44l28-17"
            stroke="#d4bb7d"
            fill="none"
          />
        </>
      ) : (
        <>
          <path
            d="M35 40l75-23 42 22v61l-75 20-42-22Z"
            fill={`url(#lx-${kind})`}
            stroke="#d4bb7d"
          />
          <path d="M35 40l42 22 75-23M77 62v58" fill="none" stroke="#d4bb7d" />
          {kind === "doors" ? (
            <path d="M114 52v58m-4-35h8v11h-8Z" stroke="#d4bb7d" fill="none" />
          ) : kind === "drawer" ? (
            <path
              d="M83 75l63-19v36l-63 18Z M133 75h8v7h-8"
              stroke="#d4bb7d"
              fill="none"
            />
          ) : (
            <path
              d="M41 42V15l69-10v12M47 84l24 12"
              stroke="#d4bb7d"
              fill="none"
            />
          )}
        </>
      )}
      <path d="M83 76h20m-17 7h14" stroke="#e6d4a2" strokeWidth="2" />
    </svg>
  );
}
export function LuxuryEntry({
  ar,
  onCreate,
}: {
  ar: boolean;
  onCreate: (p: ProjectItem) => void;
}) {
  const [kind, setKind] = useState<LuxuryKind | null>(null);
  const [readyPreset, setReadyPreset] = useState<PerfumeReadyId | null>(null);
  const close = useCallback(() => {
    setKind(null);
    setReadyPreset(null);
  }, []);
  let canResume = false;
  try {
    const raw = localStorage.getItem("unitool.luxury-box.v1");
    canResume =
      !!raw && validateLuxury(JSON.parse(raw)).kind === "perfume-wrap";
  } catch {}
  return (
    <>
      <PerfumeReadyTemplates
        ar={ar}
        resume={
          canResume
            ? () => {
                setReadyPreset(null);
                setKind("perfume-wrap");
              }
            : undefined
        }
        choose={(id) => {
          setReadyPreset(id);
          setKind("perfume-wrap");
        }}
      />
      <section className="lx-entry" data-testid="luxury-packaging">
        <header>
          <div>
            <small>RIGID BOX COLLECTION / 07</small>
            <h2>
              {ar
                ? "علب العطور والهدايا الفاخرة"
                : "Luxury perfume & gift boxes"}
            </h2>
            <p>
              {ar
                ? "اختر هيكلًا، عدّل المقاس والخامة، أضف هويتك على الأوجه، وجرّب الفتح في 3D."
                : "Choose a construction, set dimensions and materials, brand each face, and explore the opening in 3D."}
            </p>
          </div>
          <span>
            {ar ? "٧ هياكل · تصميم محلي" : "7 structures · Local design"}
          </span>
        </header>
        <div className="lx-gallery">
          {luxuryKinds
            .filter((k) => k.id !== "perfume-wrap")
            .map((k) => (
              <button
                key={k.id}
                onClick={() => {
                  setReadyPreset(null);
                  setKind(k.id);
                }}
                aria-label={ar ? `تصميم ${k.ar}` : `Design ${k.en}`}
              >
                <BoxIcon kind={k.id} />
                <small>{k.note}</small>
                <strong>{ar ? k.ar : k.en}</strong>
                <span>{ar ? "تخصيص ومعاينة ←" : "Customize & preview →"}</span>
              </button>
            ))}
        </div>
        <p className="lx-entry-note">
          {ar
            ? "نماذج تصميم إجرائية، ليست صور المنتجات الأصلية أو ملفات قصّ تصنيع معتمدة."
            : "Original procedural concept models, not the reference photographs or certified production cutting files."}
        </p>
        {kind && (
          <Suspense
            fallback={
              <p role="status">
                {ar ? "جارٍ فتح مصمم العلب…" : "Loading box designer…"}
              </p>
            }
          >
            <Designer
              kind={kind}
              initialDesign={
                readyPreset ? readyPerfumeDesign(readyPreset) : undefined
              }
              ar={ar}
              close={close}
              onCreate={onCreate}
            />
          </Suspense>
        )}
      </section>
    </>
  );
}
