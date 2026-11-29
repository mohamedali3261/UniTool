export const luxuryKinds = [
  {
    id: "hex",
    ar: "سداسي بغطاء منفصل",
    en: "Hexagonal lift-off",
    note: "01 · HEXAGON",
  },
  {
    id: "book",
    ar: "علبة مغناطيسية كتاب",
    en: "Magnetic book box",
    note: "02 · BOOK",
  },
  { id: "tube", ar: "أسطوانة بغطاء", en: "Round tube", note: "03 · CYLINDER" },
  {
    id: "doors",
    ar: "علبة بابين",
    en: "Double-door case",
    note: "04 · DOUBLE DOOR",
  },
  { id: "drawer", ar: "درج بسحّاب", en: "Sleeve & drawer", note: "05 · DRAWER" },
  {
    id: "display",
    ar: "صندوق عرض",
    en: "Presentation chest",
    note: "06 · DISPLAY",
  },
  {
    id: "wood",
    ar: "صندوق خشبي مفصلي",
    en: "Hinged wood case",
    note: "07 · WOOD",
  },
  {
    id: "perfume-wrap",
    ar: "علبة عطر بغلاف ولسان مثلث",
    en: "Perfume wrap with triangular flap",
    note: "08 · PERFUME WRAP",
  },
] as const;
export type LuxuryKind = (typeof luxuryKinds)[number]["id"];
export type LuxuryFace = "front" | "lid" | "side" | "inside";
export const luxuryFaces: LuxuryFace[] = ["front", "lid", "side", "inside"];
export const faceNames: Record<LuxuryFace, [string, string]> = {
  front: ["الواجهة", "Front"],
  lid: ["الغطاء", "Lid"],
  side: ["الجنب / اللفافة", "Side / wrap"],
  inside: ["البطانة", "Inside"],
};
export interface FaceDesign {
  brand: string;
  subtitle: string;
  logo: string;
  x: number;
  y: number;
  scale: number;
}
export interface LuxuryDesign {
  version: 1;
  kind: LuxuryKind;
  width: number;
  height: number;
  depth: number;
  thickness: number;
  color: string;
  lining: string;
  accent: string;
  finish: "matte" | "satin" | "wood";
  pattern: "plain" | "lattice" | "botanical";
  insert?: "none" | "single" | "triple";
  showBottle?: boolean;
  faces: Record<LuxuryFace, FaceDesign>;
}
export function newLuxuryDesign(kind: LuxuryKind = "hex"): LuxuryDesign {
  const dimensions: Record<LuxuryKind, [number, number, number]> = {
    hex: [95, 140, 95],
    book: [100, 160, 45],
    tube: [95, 180, 95],
    doors: [140, 200, 65],
    drawer: [100, 45, 180],
    display: [260, 110, 140],
    wood: [105, 55, 190],
    "perfume-wrap": [105, 45, 175],
  };
  const [width, height, depth] = dimensions[kind];
  return {
    version: 1,
    kind,
    width,
    height,
    depth,
    thickness: 2,
    color: kind === "wood" ? "#553b27" : "#40312f",
    lining: "#d8c69b",
    accent: "#d5b366",
    finish: kind === "wood" ? "wood" : "matte",
    pattern: "plain",
    insert: "single",
    faces: Object.fromEntries(
      luxuryFaces.map((f) => [
        f,
        {
          brand: f === "front" || f === "lid" ? "YOUR BRAND" : "",
          subtitle: f === "front" ? "EAU DE PARFUM · 50 ml" : "",
          logo: "",
          x: 0.5,
          y: 0.45,
          scale: 0.55,
        },
      ]),
    ) as Record<LuxuryFace, FaceDesign>,
  };
}
export function validateLuxury(value: unknown): LuxuryDesign {
  const d = value as LuxuryDesign;
  if (d && String(d.kind) === "wings")
    return validateLuxury({ ...d, kind: "perfume-wrap" });
  if (d?.showBottle !== undefined && typeof d.showBottle !== "boolean")
    throw Error("Invalid sample bottle");
  if (!d || d.version !== 1 || !luxuryKinds.some((k) => k.id === d.kind))
    throw Error("Invalid luxury box");
  for (const key of ["width", "height", "depth"] as const)
    if (!Number.isFinite(d[key]) || d[key] < 40 || d[key] > 400)
      throw Error("Dimensions must be 40–400 mm");
  if (!Number.isFinite(d.thickness) || d.thickness < 1 || d.thickness > 5)
    throw Error("Board thickness must be 1–5 mm");
  for (const key of ["color", "lining", "accent"] as const)
    if (!/^#[0-9a-f]{6}$/i.test(d[key])) throw Error("Invalid color");
  if (
    !["matte", "satin", "wood"].includes(d.finish) ||
    !["plain", "lattice", "botanical"].includes(d.pattern)
  )
    throw Error("Invalid material");
  if (
    d.insert !== undefined &&
    !["none", "single", "triple"].includes(d.insert)
  )
    throw Error("Invalid insert");
  for (const key of luxuryFaces) {
    const f = d.faces?.[key];
    if (
      !f ||
      typeof f.brand !== "string" ||
      f.brand.length > 60 ||
      typeof f.subtitle !== "string" ||
      f.subtitle.length > 120 ||
      typeof f.logo !== "string" ||
      f.logo.length > 700000 ||
      (f.logo &&
        !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(f.logo))
    )
      throw Error("Invalid artwork");
    for (const k of ["x", "y", "scale"] as const)
      if (!Number.isFinite(f[k]) || f[k] < 0 || f[k] > 1)
        throw Error("Invalid artwork position");
  }
  return structuredClone(d);
}
export function faceSize(d: LuxuryDesign, face: LuxuryFace) {
  if (d.kind === "perfume-wrap" && face === "front")
    return { w: d.width * 0.66, h: d.depth };
  const round = d.kind === "tube" || d.kind === "hex";
  if (face === "lid" || face === "inside")
    return { w: d.width, h: round ? d.width : d.depth };
  if (round)
    return {
      w: d.kind === "tube" ? Math.PI * d.width : 3 * d.width,
      h: d.height * (face === "side" ? 0.22 : 0.78),
    };
  if (face === "side") return { w: d.depth, h: d.height };
  return { w: d.width, h: d.height };
}
export async function loadLogo(file: File) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error("PNG/JPEG/WebP, maximum 10 MB");
  const src = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = src;
    await im.decode();
    const scale = Math.min(1, 640 / Math.max(im.width, im.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.width * scale));
    c.height = Math.max(1, Math.round(im.height * scale));
    c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
    const result = c.toDataURL("image/png");
    if (result.length > 700000)
      throw Error("Logo is too detailed; try a smaller image");
    return result;
  } finally {
    URL.revokeObjectURL(src);
  }
}
