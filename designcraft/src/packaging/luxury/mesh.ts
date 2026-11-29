import { buildPerfumeWrap } from "./perfumeWrapMesh";
import * as THREE from "three";
import type { LuxuryDesign } from "./model";
export interface LuxuryMaterials {
  back?: THREE.Material;
  bottom?: THREE.Material;
  left?: THREE.Material;
  outer: THREE.Material;
  inner: THREE.Material;
  accent: THREE.Material;
  front: THREE.Material;
  lid: THREE.Material;
  side: THREE.Material;
  inside: THREE.Material;
}
export function buildLuxuryBox(
  d: LuxuryDesign,
  m: LuxuryMaterials,
  opening: number,
) {
  const root = new THREE.Group(),
    W = d.width / 100,
    H = d.height / 100,
    D = (d.kind === "tube" || d.kind === "hex" ? d.width : d.depth) / 100,
    T = d.thickness / 100,
    o = Math.max(0, Math.min(1, opening));
  function box(
    w: number,
    h: number,
    z: number,
    x: number,
    y: number,
    zz: number,
    mat = m.outer,
    parent: THREE.Group = root,
    name = "board",
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, z), mat);
    mesh.position.set(x, y, zz);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function panel(
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent: THREE.Group = root,
    rotation?: [number, number, number],
  ) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    p.position.set(x, y, z);
    if (rotation) p.rotation.set(...rotation);
    parent.add(p);
    return p;
  }
  function topTray(parent: THREE.Group = root, omitFront = false) {
    box(W, T, D, 0, -H / 2 + T / 2, 0, m.inner, parent);
    box(T, H, D, -W / 2 + T / 2, 0, 0, m.outer, parent);
    box(T, H, D, W / 2 - T / 2, 0, 0, m.outer, parent);
    box(W - 2 * T, H, T, 0, 0, -D / 2 + T / 2, m.outer, parent);
    if (!omitFront) box(W - 2 * T, H, T, 0, 0, D / 2 - T / 2, m.outer, parent);
    panel(W - 2 * T, D - 2 * T, 0, -H / 2 + T + 0.001, 0, m.inside, parent, [
      -Math.PI / 2,
      0,
      0,
    ]);
  }
  function rearTray() {
    box(W, H, T, 0, 0, -D / 2 + T / 2, m.inner);
    box(T, H, D, -W / 2 + T / 2, 0, 0);
    box(T, H, D, W / 2 - T / 2, 0, 0);
    box(W - 2 * T, T, D, 0, -H / 2 + T / 2, 0);
    box(W - 2 * T, T, D, 0, H / 2 - T / 2, 0);
    panel(W - 2 * T, H - 2 * T, 0, 0, -D / 2 + T + 0.001, m.inside);
  }
  if (d.kind === "hex" || d.kind === "tube") {
    const segments = d.kind === "hex" ? 6 : 96,
      R = W / 2,
      bodyH = H * 0.22,
      baseY = -H / 2 + bodyH / 2;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, bodyH, segments, 1, true),
      m.side,
    );
    body.position.y = baseY;
    body.rotation.y = d.kind === "hex" ? Math.PI / 6 : 0;
    root.add(body);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(R - T, R - T, T, segments),
      [m.inner, m.inside, m.inner],
    );
    floor.position.y = -H / 2 + T;
    floor.rotation.y = body.rotation.y;
    root.add(floor);
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(
        R - T * 1.2,
        R - T * 1.2,
        H * 0.16,
        segments,
        1,
        true,
      ),
      m.accent,
    );
    collar.position.y = -H / 2 + bodyH;
    collar.rotation.y = body.rotation.y;
    root.add(collar);
    const lid = new THREE.Group();
    lid.name = "moving-lid";
    lid.position.y = -H / 2 + bodyH + o * H * 0.95;
    root.add(lid);
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, H - bodyH, segments, 1, true),
      m.front,
    );
    shell.position.y = (H - bodyH) / 2;
    shell.rotation.y = Math.PI + (d.kind === "hex" ? Math.PI / 6 : 0);
    lid.add(shell);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T, segments), [
      m.outer,
      m.lid,
      m.inner,
    ]);
    cap.position.y = H - bodyH;
    cap.rotation.y = body.rotation.y;
    lid.add(cap);
  } else if (d.kind === "drawer") {
    box(W, T, D, 0, H / 2, 0);
    box(W, T, D, 0, -H / 2, 0);
    box(T, H, D, -W / 2, 0, 0);
    box(T, H, D, W / 2, 0, 0);
    panel(W, D, 0, H / 2 + T / 2 + 0.001, 0, m.lid, root, [-Math.PI / 2, 0, 0]);
    const drawer = new THREE.Group();
    drawer.name = "moving-drawer";
    drawer.position.z = o * D * 0.85;
    drawer.scale.set(0.94, 0.9, 0.98);
    root.add(drawer);
    topTray(drawer);
    panel(W, H, 0, 0, D / 2 + 0.001, m.front, drawer);
    box(
      W * 0.08,
      H * 0.1,
      T * 2,
      W * 0.35,
      0,
      D / 2 + T,
      m.accent,
      drawer,
      "ribbon-pull",
    );
  } else if (d.kind === "perfume-wrap") {
    root.add(buildPerfumeWrap(d, m, o));
  } else if (d.kind === "book" || d.kind === "doors") {
    rearTray();
    const doors = d.kind === "doors";
    for (const sign of doors ? [-1, 1] : [-1]) {
      const pivot = new THREE.Group();
      pivot.name = "moving-door";
      pivot.position.set((sign * W) / 2, 0, D / 2 + T);
      pivot.rotation.y = sign * o * Math.PI * 0.82;
      root.add(pivot);
      const width = doors ? W / 2 : W,
        center = (-sign * width) / 2;
      box(width, H, T, center, 0, 0, m.outer, pivot);
      const cover = panel(
        width - T,
        H - T,
        center,
        0,
        T / 2 + 0.001,
        m.front,
        pivot,
      );
      if (doors) {
        const uv = cover.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++)
          uv.setX(i, uv.getX(i) * 0.5 + (sign > 0 ? 0.5 : 0));
      }
      panel(width - T, H - T, center, 0, -T / 2 - 0.001, m.inside, pivot, [
        0,
        Math.PI,
        0,
      ]);
    }
    if (doors) box(W * 0.13, H * 0.16, T, 0, 0, D / 2 + T * 2, m.accent);
  } else {
    topTray(root, d.kind === "display");
    if (d.kind !== "display") panel(W, H, 0, 0, D / 2 + 0.001, m.front);
    const hinge = new THREE.Group();
    hinge.name = "moving-lid";
    hinge.position.set(0, H / 2, -D / 2);
    hinge.rotation.x = -o * Math.PI * 0.6;
    root.add(hinge);
    box(W, T, D, 0, T / 2, D / 2, m.outer, hinge);
    panel(W, D, 0, T + 0.001, D / 2, m.lid, hinge, [-Math.PI / 2, 0, 0]);
    panel(W - T * 2, D - T * 2, 0, -0.001, D / 2, m.inside, hinge, [
      Math.PI / 2,
      0,
      0,
    ]);
    if (d.kind === "display") {
      const flap = new THREE.Group();
      flap.name = "moving-front-flap";
      flap.position.set(0, -H / 2, D / 2 + T);
      flap.rotation.x = o * Math.PI * 0.65;
      root.add(flap);
      box(W, H, T, 0, H / 2, 0, m.outer, flap);
      panel(W, H, 0, H / 2, T / 2 + 0.001, m.front, flap);
    }
  }
  if (d.kind !== "tube" && d.kind !== "hex" && d.kind !== "perfume-wrap") {
    panel(D, H, W / 2 + T * 0.6, 0, 0, m.side, root, [0, Math.PI / 2, 0]);
    if (["book", "doors"].includes(d.kind))
      panel(W, D, 0, H / 2 + T * 0.6, 0, m.lid, root, [-Math.PI / 2, 0, 0]);
  }
  if (
    d.insert &&
    d.insert !== "none" &&
    d.kind !== "hex" &&
    d.kind !== "tube"
  ) {
    const vertical = ["book", "doors"].includes(d.kind),
      a = W * 0.86,
      b = (vertical ? H : D) * 0.85;
    const shape = new THREE.Shape();
    shape.moveTo(-a / 2, -b / 2);
    shape.lineTo(a / 2, -b / 2);
    shape.lineTo(a / 2, b / 2);
    shape.lineTo(-a / 2, b / 2);
    shape.closePath();
    const count = d.insert === "triple" ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const x = ((i - (count - 1) / 2) * a) / count,
        r = Math.min(a / (count * 3.1), b * 0.28);
      const hole = new THREE.Path();
      if (d.kind === "perfume-wrap" && count === 1) {
        const bw = a * 0.52,
          bh = b * 0.74,
          neck = bw * 0.48;
        hole.moveTo(-bw / 2, -bh / 2);
        hole.lineTo(bw / 2, -bh / 2);
        hole.lineTo(bw / 2, bh * 0.22);
        hole.lineTo(neck / 2, bh * 0.22);
        hole.lineTo(neck / 2, bh / 2);
        hole.lineTo(-neck / 2, bh / 2);
        hole.lineTo(-neck / 2, bh * 0.22);
        hole.lineTo(-bw / 2, bh * 0.22);
        hole.closePath();
      } else hole.absarc(x, 0, r, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const foam = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: Math.max(T * 2, 0.035),
        bevelEnabled: false,
        curveSegments: 32,
      }),
      m.inner,
    );
    foam.name = "bottle-insert";
    if (vertical) foam.position.z = -D / 2 + T * 2;
    else {
      foam.rotation.x = -Math.PI / 2;
      foam.position.y = -H / 2 + T * 2;
    }
    const target =
      d.kind === "drawer" ? root.getObjectByName("moving-drawer") : root;
    (target ?? root).add(foam);
  }
  if (d.kind === "tube" || d.kind === "hex") {
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(
        W / 2 + 0.001,
        W / 2 + 0.001,
        H * 0.78,
        d.kind === "hex" ? 3 : 48,
        1,
        true,
        Math.PI / 2,
        Math.PI,
      ),
      m.back ?? m.outer,
    );
    back.name = "back-artwork";
    back.position.y = H * 0.39;
    root.getObjectByName("moving-lid")!.add(back);
  } else {
    const rear = panel(
      W,
      H,
      0,
      0,
      -D / 2 - T * 0.7 - 0.001,
      m.back ?? m.outer,
      root,
      [0, Math.PI, 0],
    );
    rear.name = "back-artwork";
    if (d.kind !== "perfume-wrap")
      panel(D, H, -W / 2 - T * 0.7 - 0.001, 0, 0, m.left ?? m.outer, root, [
        0,
        -Math.PI / 2,
        0,
      ]);
  }
  panel(W, D, 0, -H / 2 - T - 0.001, 0, m.bottom ?? m.outer, root, [
    Math.PI / 2,
    0,
    0,
  ]);
  root.userData.materials = Object.values(m);
  root.userData.kind = d.kind;
  return root;
}
export function disposeLuxury(root: THREE.Object3D) {
  const mats = new Set<THREE.Material>(
      (root.userData.materials ?? []) as THREE.Material[],
    ),
    textures = new Set<THREE.Texture>();
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        mats.add(m);
        const tex = (m as THREE.MeshStandardMaterial).map;
        if (tex) textures.add(tex);
      }
    }
  });
  mats.forEach((m) => {
    const tex = (m as THREE.MeshStandardMaterial).map;
    if (tex) textures.add(tex);
  });
  textures.forEach((t) => t.dispose());
  mats.forEach((m) => m.dispose());
}
