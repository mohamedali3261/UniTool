import { layer, type Project } from "./model";
import type { TeeStyle } from "./teeStyles";
export const shirtTemplates: [
  string,
  string,
  string,
  TeeStyle,
  string,
  string,
][] = [
  [
    "minimal",
    "مينيمال",
    "Minimal",
    "classic",
    "#e9e4d6",
    "ESSENTIALS\nEVERYDAY STUDIO",
  ],
  [
    "street",
    "ستريت وير",
    "Streetwear",
    "boxy",
    "#292d2a",
    "OFFLINE\nCREATIVE CLUB",
  ],
  ["sport", "رياضي", "Athletic", "slim", "#253d57", "MOVE\nWITHOUT LIMITS"],
  [
    "arabic",
    "هوية عربية",
    "Arabic identity",
    "drop",
    "#596c50",
    "صُنع بشغف\nالقاهرة",
  ],
];
export function applyShirtTemplate(p: Project, id: string): Project {
  const template = shirtTemplates.find((t) => t[0] === id);
  if (!template) throw Error("Unknown shirt template");
  const [, ar, , teeStyle, color, text] = template;
  return {
    ...p,
    product: "tee",
    customModel: undefined,
    name: ar,
    color,
    appearance: {
      ...p.appearance,
      teeStyle,
      gradient: undefined,
      fit: "regular",
    },
    sides: {
      front: [
        layer("text", {
          name: ar,
          text,
          font: id === "arabic" ? "Tahoma" : "Arial",
          color: id === "minimal" ? "#293b31" : "#f1e6cc",
          x: 165,
          y: 310,
          w: 694,
          h: 300,
        }),
      ],
      back: [],
      leftSleeve: [],
      rightSleeve: [],
      hoodLeft: [],
      hoodRight: [],
    },
  };
}
/** Small original motifs rasterized with genuine transparent pixels; no external assets. */
export const transparentMotifs = [
  { id: "sun", ar: "شمس", en: "Sun" },
  { id: "mountain", ar: "جبال", en: "Mountains" },
  { id: "bolt", ar: "برق", en: "Lightning" },
  { id: "leaf", ar: "غصن", en: "Botanical" },
] as const;
export type Motif = (typeof transparentMotifs)[number]["id"];
const motifCache = new Map<string, string>();
export function motifPng(id: Motif, color = "#eee5c9") {
  const key = id + color;
  if (motifCache.has(key)) return motifCache.get(key)!;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (id === "sun") {
    ctx.beginPath();
    ctx.arc(256, 256, 88, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(256 + 125 * Math.cos(a), 256 + 125 * Math.sin(a));
      ctx.lineTo(256 + 175 * Math.cos(a), 256 + 175 * Math.sin(a));
      ctx.stroke();
    }
  }
  if (id === "mountain") {
    ctx.beginPath();
    ctx.moveTo(65, 385);
    ctx.lineTo(222, 125);
    ctx.lineTo(317, 285);
    ctx.lineTo(368, 210);
    ctx.lineTo(452, 385);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(183, 190);
    ctx.lineTo(223, 225);
    ctx.lineTo(260, 190);
    ctx.stroke();
  }
  if (id === "bolt") {
    ctx.beginPath();
    ctx.moveTo(290, 65);
    ctx.lineTo(130, 285);
    ctx.lineTo(240, 285);
    ctx.lineTo(200, 450);
    ctx.lineTo(385, 220);
    ctx.lineTo(270, 220);
    ctx.closePath();
    ctx.fill();
  }
  if (id === "leaf") {
    ctx.beginPath();
    ctx.moveTo(175, 440);
    ctx.quadraticCurveTo(325, 255, 270, 75);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const y = 150 + i * 65;
      ctx.beginPath();
      ctx.ellipse(245 - i * 10, y, 60, 22, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(318 - i * 10, y + 25, 51, 20, -0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const result = c.toDataURL("image/png");
  if (motifCache.size < 32) motifCache.set(key, result);
  return result;
}
