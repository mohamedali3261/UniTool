import type { Project, Side } from "../core/model";
import type { TrimZone } from "../core/garmentColors";
export function PatternTrims({
  project,
  part,
  clip,
}: {
  project: Project;
  part: Side;
  clip: string;
}) {
  if (
    ["tote", "pants", "shorts"].includes(project.product) ||
    project.customModel ||
    part.startsWith("hood")
  )
    return null;
  const zone: TrimZone =
    part === "leftSleeve"
      ? "leftCuff"
      : part === "rightSleeve"
        ? "rightCuff"
        : "hem";
  const trim = project.appearance.trims?.[zone];
  const collar = project.appearance.trims?.collar;
  const y =
    part.includes("Sleeve") &&
    project.product === "tee" &&
    project.appearance.teeStyle !== "longsleeve"
      ? 148
      : 263;
  const fill = trim?.striped
    ? `url(#${clip}-trim-stripes)`
    : (trim?.color ?? project.color);
  return (
    <g clipPath={`url(#${clip})`} pointerEvents="none">
      <defs>
        <pattern
          id={`${clip}-trim-stripes`}
          width="20"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <rect width="20" height="8" fill={trim?.color ?? project.color} />
          <rect width="20" height="4" fill={trim?.stripeColor ?? "#e4dfcf"} />
        </pattern>
      </defs>
      <rect x="0" y={y} width="240" height="22" fill={fill} />
      {(part === "front" || part === "back") && (
        <path
          d={
            part === "front" ? "M77 22 Q120 72 163 22" : "M77 22 Q120 42 163 22"
          }
          stroke={collar?.color ?? project.color}
          strokeWidth="7"
          fill="none"
        />
      )}
    </g>
  );
}
