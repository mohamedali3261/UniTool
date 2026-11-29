import { bottomsMesh } from "./bottoms";
import { sweaterMesh } from "./sweater";
import { flatTeeMesh } from "./flatTee";
import * as THREE from "three";
import {
  defaultAppearance,
  surfaceDepth,
  torsoWidth,
  fold,
  fabricMaterial,
  surfaceGeometry,
  type Appearance,
} from "./fabric";
import type { Product } from "./model";
export function bulge(x: number, y: number) {
  return (
    0.13 *
    Math.max(0, 1 - (x / 0.87) ** 2) *
    Math.max(0, 1 - ((y + 0.05) / 1.5) ** 4)
  );
}
/** Original procedural garment silhouettes, in world units, front facing +Z. */
export function garmentShape(product: Product): THREE.Shape {
  const s = new THREE.Shape();
  if (product === "pants" || product === "shorts") {
    const end = product === "shorts" ? -0.43 : -1.43;
    s.moveTo(-0.78, 1.12);
    s.lineTo(0.78, 1.12);
    s.lineTo(0.65, end);
    s.lineTo(0.1, end);
    s.lineTo(0, 0.15);
    s.lineTo(-0.1, end);
    s.lineTo(-0.65, end);
    s.closePath();
    return s;
  }
  if (product === "tote") {
    s.moveTo(-0.79, 1.05);
    s.lineTo(0.79, 1.05);
    s.lineTo(0.71, -1.15);
    s.quadraticCurveTo(0, -1.3, -0.71, -1.15);
    s.closePath();
    return s;
  }
  const long = product !== "tee";
  s.moveTo(-0.34, 1.25);
  s.quadraticCurveTo(0, 0.86, 0.34, 1.25);
  s.lineTo(0.82, 1.1);
  s.lineTo(long ? 1.18 : 1.38, long ? -0.75 : 0.42);
  s.lineTo(long ? 0.87 : 1.02, long ? -0.87 : 0.22);
  s.lineTo(0.73, 0.67);
  s.lineTo(0.78, -1.18);
  s.quadraticCurveTo(0, -1.27, -0.78, -1.18);
  s.lineTo(-0.73, 0.67);
  s.lineTo(long ? -0.87 : -1.02, long ? -0.87 : 0.22);
  s.lineTo(long ? -1.18 : -1.38, long ? -0.75 : 0.42);
  s.lineTo(-0.82, 1.1);
  s.closePath();
  return s;
}
export function garmentMesh(
  product: Product,
  color: string,
  appearance: Appearance = defaultAppearance,
): THREE.Group {
  if (product === "pants" || product === "shorts")
    return bottomsMesh(product === "shorts", color, appearance);
  if (product === "tee") return flatTeeMesh(color, appearance);
  if (product === "hoodie" || product === "sweatshirt")
    return sweaterMesh(product, color, appearance);
  const group = new THREE.Group(),
    material = fabricMaterial(color, appearance);
  const geometry = new THREE.ExtrudeGeometry(garmentShape("tote"), {
    depth: 0.25,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.055,
  });
  geometry.translate(0, 0, -0.125);
  const body = new THREE.Mesh(geometry, material);
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  for (const z of [-0.19, 0.19]) {
    const points = [
      [-0.4, 1, z],
      [-0.4, 1.65, z],
      [0, 1.85, z],
      [0.4, 1.65, z],
      [0.4, 1, z],
    ].map((p) => new THREE.Vector3(...(p as [number, number, number])));
    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points),
        40,
        0.04,
        6,
        false,
      ),
      material,
    );
    handle.castShadow = true;
    group.add(handle);
  }
  return group;
}
