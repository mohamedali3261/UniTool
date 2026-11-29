import * as THREE from "three";
import type { LuxuryDesign } from "./model";
/** Update articulation without rebuilding geometry or rasterizing artwork. */
export function poseLuxury(
  root: THREE.Group,
  d: LuxuryDesign,
  opening: number,
  exploded = 0,
) {
  const o = THREE.MathUtils.clamp(opening, 0, 1),
    w = d.width / 100,
    h = d.height / 100,
    z = d.depth / 100;
  root.traverse((node) => {
    const base = node.userData.assemblyPosition as THREE.Vector3 | undefined;
    if (base) node.position.copy(base);
    else node.userData.assemblyPosition = node.position.clone();
    if (node.name === "moving-perfume-cover")
      node.rotation.z = o * Math.PI * 0.69;
    if (node.name === "moving-triangular-flap")
      node.rotation.z = -Math.min(1, o * 1.8) * Math.PI * 0.72;
    if (node.name === "moving-door")
      node.rotation.y = Math.sign(node.position.x) * o * Math.PI * 0.82;
    if (node.name === "moving-drawer") node.position.z = o * z * 0.85;
    if (node.name === "moving-front-flap") node.rotation.x = o * Math.PI * 0.65;
    if (node.name === "moving-lid") {
      if (d.kind === "tube" || d.kind === "hex")
        node.position.y = -h / 2 + h * 0.22 + o * h * 0.95;
      else node.rotation.x = -o * Math.PI * 0.6;
    }
  });
  if (exploded <= 0) return;
  exploded = THREE.MathUtils.clamp(exploded, 0, 1);
  // Separate construction components in their own local frame. Artwork stays with
  // its supporting board by sharing the same direction for coplanar surfaces.
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (node.name === "perfume-wrap-assembly") return;
    if (
      node === root ||
      !(node instanceof THREE.Mesh || node instanceof THREE.Group)
    )
      return;
    if (node.parent !== root && node.parent?.name !== "perfume-wrap-assembly")
      return;
    const center = new THREE.Box3()
      .setFromObject(node)
      .getCenter(new THREE.Vector3());
    node.parent!.worldToLocal(center);
    const direction = new THREE.Vector3(
      center.x / Math.max(w, 0.01),
      center.y / Math.max(h, 0.01),
      center.z / Math.max(z, 0.01),
    );
    if (direction.lengthSq() < 0.01) direction.set(0, 1, 0);
    node.position.addScaledVector(
      direction.normalize(),
      exploded * Math.max(w, h, z) * 0.55,
    );
  });
}
