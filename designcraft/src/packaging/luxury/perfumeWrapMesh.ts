import * as THREE from "three";
import type { LuxuryDesign } from "./model";
import type { LuxuryMaterials } from "./mesh";
/** Horizontal cream tray, left book cover, right fold-over triangle. No butterfly doors. */
export function buildPerfumeWrap(
  d: LuxuryDesign,
  m: LuxuryMaterials,
  opening: number,
) {
  const root = new THREE.Group();
  root.name = "perfume-wrap-assembly";
  const w = d.width / 100,
    h = d.height / 100,
    z = d.depth / 100,
    t = d.thickness / 100,
    o = THREE.MathUtils.clamp(opening, 0, 1);
  function board(
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    zz: number,
    material: THREE.Material,
    parent = root,
    name = "tray-board",
  ) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.position.set(x, y, zz);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
  function art(
    width: number,
    depth: number,
    x: number,
    y: number,
    zz: number,
    material: THREE.Material,
    parent = root,
    inside = false,
  ) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      material,
    );
    mesh.rotation.x = inside ? Math.PI / 2 : -Math.PI / 2;
    mesh.position.set(x, y, zz);
    parent.add(mesh);
    return mesh;
  }
  board(w + t * 2, t, z + t * 2, 0, -h / 2 - t / 2, 0, m.outer);
  board(w, t, z, 0, -h / 2 + t / 2, 0, m.inner);
  board(t, h, z, -w / 2 + t / 2, 0, 0, m.inner);
  board(t, h, z, w / 2 - t / 2, 0, 0, m.inner);
  board(w - t * 2, h, t, 0, 0, -z / 2 + t / 2, m.inner);
  board(w - t * 2, h, t, 0, 0, z / 2 - t / 2, m.inner);
  art(w - t * 2, z - t * 2, 0, -h / 2 + t + 0.001, 0, m.inside);
  // Brown book spine, with exterior wrap artwork on its outside.
  board(
    t,
    h + t * 2,
    z + t * 2,
    -w / 2 - t / 2,
    0,
    0,
    m.outer,
    root,
    "wrap-spine",
  );
  const spine = new THREE.Mesh(new THREE.PlaneGeometry(z, h), m.left ?? m.side);
  spine.position.set(-w / 2 - t - 0.001, 0, 0);
  spine.rotation.y = -Math.PI / 2;
  root.add(spine);
  const cover = new THREE.Group();
  cover.name = "moving-perfume-cover";
  cover.position.set(-w / 2 - t, h / 2 + t / 2, 0);
  cover.rotation.z = o * Math.PI * 0.69;
  root.add(cover);
  board(w + t * 2, t, z + t * 2, w / 2 + t, 0, 0, m.outer, cover, "book-cover");
  art(w + t * 2, z + t * 2, w / 2 + t, t / 2 + 0.001, 0, m.lid, cover);
  art(w, z, w / 2 + t, -t / 2 - 0.001, 0, m.lid, cover, true);
  // Triangular magnetic-style closure overlaps the closed cover; opens out to the right first.
  const flap = new THREE.Group();
  flap.name = "moving-triangular-flap";
  flap.position.set(w / 2 + t, h / 2 + t * 1.5, 0);
  flap.rotation.z = -Math.min(1, o * 1.8) * Math.PI * 0.72;
  root.add(flap);
  const shape = new THREE.Shape();
  shape.moveTo(0, -z / 2);
  shape.lineTo(-w * 0.66, 0);
  shape.lineTo(0, z / 2);
  shape.closePath();
  const solid = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false }),
    m.outer,
  );
  solid.rotation.x = -Math.PI / 2;
  solid.position.y = -t / 2;
  flap.add(solid);
  for (const inside of [false, true]) {
    const geometry = new THREE.ShapeGeometry(shape),
      p = geometry.attributes.position,
      uv = geometry.attributes.uv;
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, (p.getX(i) + w * 0.66) / (w * 0.66), (p.getY(i) + z / 2) / z);
    const face = new THREE.Mesh(geometry, m.front);
    face.rotation.x = -Math.PI / 2;
    face.position.y = inside ? -t / 2 - 0.001 : t / 2 + 0.001;
    flap.add(face);
  }
  const edgePoints = [
    new THREE.Vector3(0, t / 2 + 0.0015, z / 2),
    new THREE.Vector3(-w * 0.66, t / 2 + 0.0015, 0),
    new THREE.Vector3(0, t / 2 + 0.0015, -z / 2),
  ];
  const closureSeam = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(edgePoints, false, "catmullrom", 0),
      32,
      0.0008,
      4,
      false,
    ),
    m.accent,
  );
  closureSeam.name = "triangle-closure-edge";
  flap.add(closureSeam);
  if (d.showBottle) {
    const bottle = new THREE.Group();
    bottle.name = "sample-perfume-bottle";
    root.add(bottle);
    const glass = new THREE.MeshStandardMaterial({
        color: "#18201d",
        roughness: 0.22,
        metalness: 0.15,
      }),
      cap = new THREE.MeshStandardMaterial({
        color: "#151b18",
        roughness: 0.4,
      });
    const bh = Math.min(h * 0.45, 0.16),
      y = -h / 2 + t * 3 + bh / 2;
    board(w * 0.4, bh, z * 0.44, 0, y, z * 0.04, glass, bottle, "bottle-body");
    board(
      w * 0.2,
      bh * 0.75,
      z * 0.12,
      0,
      y,
      -z * 0.27,
      cap,
      bottle,
      "bottle-cap",
    );
    art(w * 0.26, z * 0.18, 0, y + bh / 2 + 0.002, z * 0.04, m.lid, bottle);
  }
  return root;
}
