import { availableParts, type Product, type Side } from "./model";
import type { TeeStyle } from "./teeStyles";
export { availableParts };
export function garmentLayout(product: Product, part: Side, style?: TeeStyle) {
  const body =
    "M38 35 L77 22 Q120 72 163 22 L202 35 Q184 58 188 91 Q190 103 199 108 L198 283 L42 283 L41 108 Q50 103 52 91 Q56 58 38 35 Z";
  if (product === "pants" || product === "shorts") {
    if (part === "waist")
      return {
        path: "M20 115 H220 V157 H20 Z",
        box: { x: 99, y: 115, size: 42 },
      };
    const end = product === "shorts" ? 192 : 283;
    const path = part.startsWith("left")
      ? `M173 25 Q120 16 67 25 L44 ${end} H127 L141 114 Q175 99 173 25 Z`
      : `M67 25 Q120 16 173 25 L196 ${end} H113 L99 114 Q65 99 67 25 Z`;
    return { path, box: { x: 28, y: 20, size: 196 } };
  }
  if (product === "tote")
    return {
      path: "M40 92 H70 V55 Q70 18 120 18 Q170 18 170 55 V92 H200 L190 282 H50 Z M88 92 V56 Q88 37 120 37 Q152 37 152 56 V92 Z",
      box: { x: 55, y: 114, size: 130 },
    };
  if (part === "hoodLeft" || part === "hoodRight")
    return {
      path: "M30 280 L30 135 Q28 25 160 20 Q205 100 208 280 Z",
      box: { x: 30, y: 20, size: 190 },
    };
  if (part.includes("Sleeve"))
    return {
      path:
        product === "tee" && style !== "longsleeve"
          ? "M32 90 C60 88 73 72 90 48 C105 28 135 28 150 48 C167 72 180 88 208 90 L202 165 Q120 173 38 165 Z"
          : "M22 70 Q66 65 120 20 Q174 65 218 70 L175 280 L65 280 Z",
      box: { x: 22, y: 20, size: 196 },
    };
  let path =
    product === "tee"
      ? body
      : "M30 38 L76 24 Q120 65 164 24 L210 38 Q189 76 200 105 L201 281 H39 L40 105 Q51 76 30 38 Z";
  if (part === "back")
    path = path.replace("Q120 72", "Q120 42").replace("Q120 65", "Q120 39");
  if (product === "tee" && style === "cropped")
    path = path.replaceAll("283", "235");
  if (product === "tee" && style === "vneck" && part === "front")
    path = path.replace("Q120 72 163 22", "L120 78 L163 22");
  if (product === "tee" && style === "boxy")
    path = path
      .replaceAll("283", "258")
      .replace("L198", "L211")
      .replace("L42", "L29");
  if (product === "tee" && style === "longline")
    path = path.replaceAll("283", "298");
  return { path, box: { x: 55, y: 84, size: 130 } };
}
