import { LuxuryCardPreview } from "./LuxuryCardPreview";
import { Box, ArrowUpLeft } from "lucide-react";
import { readyPerfumeDesign, type PerfumeReadyId } from "./perfumeReady";
import { lazy, Suspense, useCallback, useState } from "react";
import type { ProjectItem } from "../../types";
import {
  luxuryKinds,
  newLuxuryDesign,
  validateLuxury,
  type LuxuryKind,
} from "./model";
import "./luxury.css";
const Designer = lazy(() =>
  import("./LuxuryStudio").then((m) => ({ default: m.LuxuryStudio })),
);
export function LuxuryEntry({
  ar,
  onCreate,
  query = "",
  unit = "mm",
  category = "all",
}: {
  ar: boolean;
  query?: string;
  category?: string;
  unit?: "mm" | "cm";
  onCreate: (p: ProjectItem) => void;
}) {
  const [kind, setKind] = useState<LuxuryKind | null>(null);
  const [readyPreset, setReadyPreset] = useState<PerfumeReadyId | null>(null);
  const close = useCallback(() => {
    setKind(null);
    setReadyPreset(null);
  }, []);
  const groups = [
    {
      id: "rigid",
      ar: "الهدايا · علب صلبة ومميزة",
      en: "Gifts · rigid & specialty boxes",
      cards: luxuryKinds.map((k) => ({
        ...k,
        kind: k.id,
        preset: k.id === "perfume-wrap" ? ("classic" as const) : null,
      })),
    },
  ];
  let canResume = false;
  try {
    canResume =
      validateLuxury(
        JSON.parse(localStorage.getItem("unitool.luxury-box.v1") || "null"),
      ).kind === "perfume-wrap";
  } catch {}
  return (
    <div
      data-testid="luxury-packaging"
      className="packaging-integrated-templates"
    >
      {canResume && (
        <button
          className="lx-perfume-resume"
          onClick={() => {
            setReadyPreset(null);
            setKind("perfume-wrap");
          }}
        >
          {ar
            ? "متابعة آخر تصميم عطر محفوظ"
            : "Resume last saved perfume design"}
        </button>
      )}
      {groups
        .filter((g) => category === "all" || g.id === category)
        .map((group) => {
          const cards = group.cards.filter((c) =>
            `${c.ar} ${c.en}`
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
          );
          if (!cards.length) return null;
          return (
            <div key={group.id}>
              <h3 className="packaging-template-group-title">
                {ar ? group.ar : group.en}
                <small>{cards.length}</small>
              </h3>
              <div className="packaging-catalog-grid">
                {cards.map((c) => {
                  const d = c.preset
                    ? readyPerfumeDesign(c.preset)
                    : newLuxuryDesign(c.kind);
                  return (
                    <article
                      key={c.id}
                      className="packaging-template packaging-theme-minimal"
                      data-luxury-preset={c.id}
                    >
                      <button
                        type="button"
                        className="packaging-template-preview"
                        aria-label={ar ? `تصميم ${c.ar}` : `Design ${c.en}`}
                        onClick={() => {
                          setReadyPreset(c.preset);
                          setKind(c.kind);
                        }}
                      >
                        <LuxuryCardPreview
                          design={d}
                          label={ar ? c.ar : c.en}
                        />
                        <span>
                          {ar ? "تخصيص القالب" : "Customize template"}{" "}
                          <ArrowUpLeft size={14} />
                        </span>
                      </button>
                      <div className="packaging-template-meta">
                        <div>
                          <h2>{ar ? c.ar : c.en}</h2>
                          <p>
                            <bdi dir="ltr">
                              {[d.width, d.depth, d.height]
                                .map((n) => (unit === "cm" ? n / 10 : n))
                                .join(" × ")}{" "}
                              {unit}
                            </bdi>
                          </p>
                        </div>
                        <Box size={17} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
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
    </div>
  );
}
