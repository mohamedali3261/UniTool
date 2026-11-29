import * as THREE from "three";
/** Keep existing 1024 artwork coordinates, extending the visible viewport over the whole shell. */
export const teePrintViewport = { x: -716.8, y: -512, w: 2457.6, h: 2048 };
/** Clone the actual cloth triangles, not a smaller independent plane. Existing UVs are undeformed. */
export function teePrintGeometry(source: THREE.BufferGeometry, back = false) {
  const g = source.index ? source.toNonIndexed() : source.clone();
  const positions = g.getAttribute("position"),
    normals = g.getAttribute("normal"),
    uv = g.getAttribute("uv");
  const vertices: number[] = [],
    ns: number[] = [],
    uvs: number[] = [];
  for (let i = 0; i < positions.count; i += 3) {
    const z =
      (positions.getZ(i) + positions.getZ(i + 1) + positions.getZ(i + 2)) / 3;
    if (back ? z >= 0 : z <= 0) continue;
    for (let j = i; j < i + 3; j++) {
      const nx = normals.getX(j),
        ny = normals.getY(j),
        nz = normals.getZ(j);
      vertices.push(
        positions.getX(j) + nx * 0.001,
        positions.getY(j) + ny * 0.001,
        positions.getZ(j) + nz * 0.001,
      );
      ns.push(nx, ny, nz);
      uvs.push(back ? 1 - uv.getX(j) : uv.getX(j), uv.getY(j));
    }
  }
  g.dispose();
  const result = new THREE.BufferGeometry();
  result.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  result.setAttribute("normal", new THREE.Float32BufferAttribute(ns, 3));
  result.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return result;
}
