import * as THREE from "three";
/** Set-in armhole from shoulder to underarm; independent of UV texture edges. */
export function armholePoint(t: number, sign = 1) {
  return new THREE.Vector2(
    sign * (0.8 - 0.105 * Math.sin(Math.PI * t)),
    1.08 - 0.46 * t,
  );
}
export function armholeX(y: number) {
  const t = THREE.MathUtils.clamp((1.08 - y) / 0.46, 0, 1);
  return 0.8 - 0.105 * Math.sin(Math.PI * t);
}
export function armholeIndent(x: number, y: number) {
  if (y < 0.62 || y > 1.08) return 0;
  const d = (Math.abs(x) - armholeX(y)) / 0.022;
  return 0.006 * Math.exp(-d * d) * Math.sin((Math.PI * (y - 0.62)) / 0.46);
}
