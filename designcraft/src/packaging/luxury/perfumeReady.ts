import { newLuxuryDesign, type LuxuryDesign } from "./model";
export const perfumeReadyTemplates = [
  {
    id: "classic",
    ar: "عطر كلاسيكي مزخرف",
    en: "Patterned perfume classic",
    color: "#3d3733",
    lining: "#e4dfb9",
    accent: "#c7bea0",
    pattern: "botanical",
  },
  {
    id: "emerald",
    ar: "عطر زمردي",
    en: "Emerald perfume",
    color: "#203f36",
    lining: "#eee4ca",
    accent: "#d7b96b",
    pattern: "lattice",
  },
  {
    id: "ivory",
    ar: "عطر عاجي",
    en: "Ivory perfume",
    color: "#e9e1d0",
    lining: "#c9b88f",
    accent: "#7c623d",
    pattern: "botanical",
  },
] as const;
export type PerfumeReadyId = (typeof perfumeReadyTemplates)[number]["id"];
export function readyPerfumeDesign(id: PerfumeReadyId): LuxuryDesign {
  const p = perfumeReadyTemplates.find((t) => t.id === id);
  if (!p) throw Error("Unknown perfume template");
  const d = newLuxuryDesign("perfume-wrap");
  return {
    ...d,
    showBottle: true,
    color: p.color,
    lining: p.lining,
    accent: p.accent,
    pattern: p.pattern,
    faces: {
      ...d.faces,
      front: {
        ...d.faces.front,
        brand: "YOUR BRAND",
        subtitle: "PARFUM",
        scale: 0.38,
        x: 0.62,
        y: 0.5,
      },
      lid: {
        ...d.faces.lid,
        brand: "YOUR BRAND",
        subtitle: "EAU DE PARFUM · 50 ml",
        scale: 0.55,
      },
      side: { ...d.faces.side, brand: "", subtitle: "" },
    },
  };
}
