import * as THREE from "three";
import { fabricMaterial, surfaceGeometry, type Appearance } from "./fabric";
import { trimMaterial } from "./garmentColors";
export function legPoint(
  short: boolean,
  sign: number,
  u: number,
  v: number,
  face = 1,
) {
  const y = 1.12 - v * (short ? 1.55 : 2.55),
    blend = THREE.MathUtils.smoothstep(y, 0.05, 0.65);
  const outer = 0.78 - v * (short ? 0.035 : 0.13),
    inner = (1 - blend) * (0.075 + v * 0.02);
  const x = (inner + (outer - inner) * u) * sign;
  const legDepth = Math.sin(Math.PI * u) ** 0.5 * (short ? 0.23 : 0.22);
  const waistDepth = Math.sqrt(Math.max(0, 1 - (x / 0.79) ** 2)) * 0.3;
  const depth = THREE.MathUtils.lerp(legDepth, waistDepth, blend);
  return new THREE.Vector3(
    x,
    y,
    face * (depth + 0.008 * Math.sin(y * 24 + u * 9) * Math.sin(Math.PI * u)),
  );
}
/** Separate printable front/back leg panels, sewn side strips, open waist and hems. */
export function bottomsMesh(short: boolean, color: string, a: Appearance) {
  const group = new THREE.Group();
  group.userData.bottoms = true;
  group.name = short ? "youth-shorts" : "youth-trousers";
  const fabric = fabricMaterial(color, a);
  function mesh(
    g: THREE.BufferGeometry,
    material: THREE.Material,
    name: string,
  ) {
    const m = new THREE.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  }
  for (const sign of [-1, 1]) {
    for (const face of [-1, 1]) {
      const name =
        (sign < 0 ? "leftLeg" : "rightLeg") + (face < 0 ? "Back" : "");
      const geometry = surfaceGeometry(64, 28, (u, v) =>
        legPoint(short, sign, face < 0 ? 1 - u : u, v, face),
      );
      mesh(geometry, fabric, name);
    }
    mesh(
      surfaceGeometry(64, 6, (u, v) => {
        const p = legPoint(short, sign, 1, v);
        p.z *= 2 * u - 1;
        return p;
      }),
      fabric,
      "outer-leg-seam",
    );
    mesh(
      surfaceGeometry(48, 6, (u, v) => {
        const vv = 0.45 + v * 0.55,
          p = legPoint(short, sign, 0, vv);
        p.z *= 2 * u - 1;
        return p;
      }),
      fabric,
      "inner-leg-seam",
    );
    const seam = new THREE.CatmullRomCurve3(
      Array.from({ length: 30 }, (_, i) => {
        const v = 0.06 + (i / 29) * 0.19,
          p = legPoint(short, sign, 0.95 - (i / 29) * 0.48, v);
        p.z += 0.004;
        return p;
      }),
    );
    mesh(
      new THREE.TubeGeometry(seam, 48, 0.003, 5, false),
      fabric,
      "pocket-stitch",
    );
    const material = trimMaterial(
      color,
      a,
      sign < 0 ? "leftCuff" : "rightCuff",
    );
    for (const face of [-1, 1])
      mesh(
        surfaceGeometry(5, 32, (u, v) => {
          const p = legPoint(short, sign, u, 0.95 + v * 0.05, face);
          p.z += face * 0.003;
          return p;
        }),
        material,
        sign < 0 ? "left-leg-hem" : "right-leg-hem",
      );
  }
  const waist = trimMaterial(color, a, "hem");
  mesh(
    surfaceGeometry(8, 96, (u, v) => {
      const t = u * Math.PI * 2;
      return new THREE.Vector3(
        0.79 * Math.cos(t),
        1.1 + v * 0.16,
        0.305 * Math.sin(t),
      );
    }),
    waist,
    "waist",
  );
  return group;
}
