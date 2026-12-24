import type { CSSProperties } from "react";

export type HomeShapeVariant =
  | "hero"
  | "film"
  | "strip"
  | "tools"
  | "directory"
  | "studio"
  | "how"
  | "cta"
  | "chapter";

type ShapeKind =
  | "ring"
  | "arc"
  | "dot"
  | "square"
  | "triangle"
  | "plus"
  | "star"
  | "hexagon"
  | "line";

type ShapeSpec = readonly [
  kind: ShapeKind,
  x: number,
  y: number,
  size: number,
  rotation?: number,
  delay?: number,
  opacity?: number,
];

/*
 * Decorative geometry is intentionally separate from the illustrations. It is
 * aria-hidden, pointer-transparent and clipped by its container so it never
 * becomes another link, label or source of horizontal overflow.
 */
const shapeSets: Record<HomeShapeVariant, readonly ShapeSpec[]> = {
  hero: [
    ["ring", 3, 16, 92, -12, 0, 0.34],
    ["triangle", 91, 12, 34, 18, -1.2, 0.48],
    ["square", 6, 73, 25, 22, -2.4, 0.4],
    ["plus", 94, 66, 22, 0, -0.8, 0.56],
    ["dot", 15, 8, 8, 0, 0, 0.72],
    ["star", 84, 86, 30, 12, -2.1, 0.36],
    ["arc", 47, 4, 70, 30, -3, 0.25],
    ["line", 2, 49, 70, 0, -1.5, 0.24],
    ["hexagon", 72, 3, 22, 15, -2.7, 0.4],
    ["dot", 52, 93, 6, 0, -1.1, 0.5],
  ],
  film: [
    ["ring", 8, 20, 62, 0, -1.4, 0.28],
    ["triangle", 88, 18, 24, 20, -2.2, 0.42],
    ["square", 91, 72, 18, 12, -0.9, 0.36],
    ["plus", 9, 76, 18, 0, -2.8, 0.48],
    ["star", 49, 7, 20, 0, -1.8, 0.32],
    ["dot", 52, 88, 6, 0, 0, 0.62],
    ["arc", 96, 46, 44, 45, -3.2, 0.24],
  ],
  strip: [
    ["ring", 2, 20, 28, 0, -1, 0.3],
    ["plus", 96, 55, 16, 0, -2, 0.46],
    ["triangle", 48, 5, 14, 15, -1.4, 0.36],
    ["dot", 75, 80, 5, 0, 0, 0.58],
    ["line", 20, 90, 50, 0, -2.6, 0.22],
  ],
  tools: [
    ["ring", 84, 12, 74, 0, -1.2, 0.3],
    ["triangle", 74, 72, 28, 18, -2.4, 0.44],
    ["square", 92, 70, 20, 22, -0.8, 0.38],
    ["plus", 58, 8, 18, 0, -2.1, 0.5],
    ["star", 47, 82, 24, 0, -1.6, 0.34],
    ["dot", 88, 45, 6, 0, 0, 0.64],
    ["arc", 98, 30, 54, 45, -3, 0.22],
  ],
  directory: [
    ["ring", 1, 10, 42, 0, -1.3, 0.26],
    ["triangle", 97, 18, 18, 20, -2.2, 0.38],
    ["plus", 96, 78, 16, 0, -0.9, 0.46],
    ["dot", 4, 86, 6, 0, 0, 0.56],
    ["square", 48, 2, 12, 15, -2.8, 0.3],
    ["line", 45, 98, 40, 0, -1.7, 0.2],
  ],
  studio: [
    ["ring", 4, 8, 46, 0, -1.1, 0.28],
    ["triangle", 91, 12, 22, 20, -2.3, 0.42],
    ["square", 88, 78, 16, 12, -0.8, 0.36],
    ["plus", 8, 82, 16, 0, -2.7, 0.46],
    ["star", 48, 4, 18, 0, -1.7, 0.32],
    ["dot", 50, 90, 5, 0, 0, 0.56],
    ["arc", 96, 48, 38, 45, -3.1, 0.22],
  ],
  how: [
    ["ring", 3, 10, 80, 0, -1.4, 0.24],
    ["triangle", 94, 12, 28, 18, -2.2, 0.36],
    ["square", 8, 80, 22, 22, -0.9, 0.32],
    ["plus", 92, 78, 20, 0, -2.8, 0.44],
    ["star", 48, 4, 24, 0, -1.8, 0.3],
    ["hexagon", 50, 88, 20, 15, -2.4, 0.3],
    ["line", 25, 50, 50, 0, -1.2, 0.18],
  ],
  cta: [
    ["ring", 8, 20, 110, 0, -1.5, 0.26],
    ["ring", 88, 70, 150, 0, -3.2, 0.2],
    ["triangle", 20, 75, 34, 18, -2.1, 0.4],
    ["square", 82, 15, 26, 22, -0.8, 0.36],
    ["plus", 12, 60, 24, 0, -2.7, 0.48],
    ["star", 75, 85, 32, 0, -1.7, 0.36],
    ["hexagon", 50, 5, 22, 15, -2.4, 0.34],
    ["dot", 35, 15, 7, 0, 0, 0.62],
    ["dot", 65, 90, 6, 0, -1.1, 0.52],
    ["arc", 50, 50, 220, 45, -3.4, 0.16],
  ],
  chapter: [
    ["ring", 4, 10, 58, 0, -1.2, 0.26],
    ["triangle", 92, 12, 24, 20, -2.3, 0.4],
    ["square", 90, 80, 18, 12, -0.8, 0.34],
    ["plus", 6, 78, 18, 0, -2.7, 0.44],
    ["star", 48, 6, 20, 0, -1.7, 0.3],
    ["dot", 50, 90, 5, 0, 0, 0.54],
    ["arc", 96, 45, 44, 45, -3.1, 0.22],
  ],
};

export function HomeShapes({
  variant,
  className = "",
}: {
  variant: HomeShapeVariant;
  className?: string;
}) {
  return (
    <div
      className={`home-shapes home-shapes-${variant} ${className}`.trim()}
      data-shape-field={variant}
      aria-hidden="true"
    >
      {shapeSets[variant].map(
        ([kind, x, y, size, rotation = 0, delay = 0, opacity = 0.4], index) => (
          <span
            key={`${kind}-${index}`}
            className={`home-shape shape-${kind}`}
            data-shape={kind}
            style={
              {
                "--shape-x": `${x}%`,
                "--shape-y": `${y}%`,
                "--shape-size": `${size}px`,
                "--shape-rotation": `${rotation}deg`,
                "--shape-delay": `${delay}s`,
                "--shape-duration": `${5 + (index % 4) * 0.65}s`,
                "--shape-opacity": opacity,
              } as CSSProperties
            }
          />
        ),
      )}
    </div>
  );
}
