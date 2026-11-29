import * as THREE from "three";
import { flatTeeMesh, teeSurfaceDepth } from "./flatTee";
import { fabricMaterial, surfaceGeometry, type Appearance } from "./fabric";
export function sweaterMesh(
  product: "hoodie" | "sweatshirt",
  color: string,
  appearance: Appearance,
) {
  const group = flatTeeMesh(
    color,
    appearance,
    appearance.pose === "relaxed" ? "sweat-relaxed" : "sweat",
  );
  group.name = "continuous-sweater";
  const fabric = fabricMaterial(color, appearance),
    rib = fabricMaterial(
      color,
      { ...appearance, gradient: undefined, backColor: undefined },
      true,
    );
  function mesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material = fabric,
    name = "fabric",
  ) {
    const m = new THREE.Mesh(geometry, material);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  }
  function seam(
    points: THREE.Vector3[],
    radius = 0.004,
    material: THREE.Material = fabric,
  ) {
    return mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points),
        Math.max(32, points.length * 3),
        radius,
        6,
        false,
      ),
      material,
      "stitching",
    );
  }
  if (product === "hoodie") {
    const hoodPoint = (u: number, v: number) => {
      const theta = v * 2.12,
        phi = (u - 0.5) * 4.18;
      return new THREE.Vector3(
        0.48 * Math.sin(theta) * Math.sin(phi),
        1.26 + 0.43 * Math.cos(theta),
        -0.12 -
          0.42 * Math.sin(theta) * Math.cos(phi) +
          0.015 * appearance.wrinkles * Math.sin(phi * 8 + theta * 14),
      );
    };
    for (const [name, start] of [
      ["hoodLeft", 0],
      ["hoodRight", 0.5],
    ] as const)
      mesh(
        surfaceGeometry(48, 36, (u, v) => hoodPoint(start + u * 0.5, v)),
        fabric,
        name,
      );
    for (const u of [0, 1])
      seam(
        Array.from({ length: 45 }, (_, i) => hoodPoint(u, i / 44)),
        0.022,
        rib,
      );
    seam(
      Array.from({ length: 45 }, (_, i) => hoodPoint(0.5, i / 44)),
      0.004,
    );
    for (const x of [-0.18, 0.18]) {
      seam(
        [
          new THREE.Vector3(
            x,
            1.1,
            teeSurfaceDepth(x, 1.1, appearance.wrinkles) * 1.85 + 0.035,
          ),
          new THREE.Vector3(
            x * 0.8,
            0.91,
            teeSurfaceDepth(x * 0.8, 0.91, appearance.wrinkles) * 1.85 + 0.035,
          ),
          new THREE.Vector3(
            x * 1.08,
            0.59,
            teeSurfaceDepth(x * 1.08, 0.59, appearance.wrinkles) * 1.85 + 0.035,
          ),
        ],
        0.012,
        rib,
      );
      const tip = mesh(
        new THREE.CylinderGeometry(0.017, 0.017, 0.07, 10),
        new THREE.MeshStandardMaterial({ color: "#a8a79e", roughness: 0.55 }),
        "drawstring-tip",
      );
      tip.position.set(
        x * 1.08,
        0.57,
        teeSurfaceDepth(x * 1.08, 0.57, appearance.wrinkles) * 1.85 + 0.035,
      );
    }
    mesh(
      surfaceGeometry(24, 56, (u, v) => {
        const y = -0.48 - v * 0.54,
          w = 0.35 + 0.21 * Math.min(1, v * 2),
          x = (u - 0.5) * w * 2;
        return new THREE.Vector3(
          x,
          y,
          teeSurfaceDepth(x, y, appearance.wrinkles) * 1.85 +
            0.023 +
            0.018 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
        );
      }),
      fabric,
      "kangaroo-pocket",
    );
    for (const sign of [-1, 1])
      seam(
        [
          [-0.48, 0.35],
          [-0.65, 0.48],
          [-0.99, 0.56],
        ].map(
          ([y, x]) =>
            new THREE.Vector3(
              x * sign,
              y,
              teeSurfaceDepth(x * sign, y, appearance.wrinkles) * 1.85 + 0.028,
            ),
        ),
        0.008,
      );
    seam(
      Array.from({ length: 45 }, (_, i) => {
        const x = -0.54 + (i / 44) * 1.08;
        return new THREE.Vector3(
          x,
          -1.01,
          teeSurfaceDepth(x, -1.01, appearance.wrinkles) * 1.85 + 0.029,
        );
      }),
      0.005,
    );
  }
  // The base shell already has correct scale; details receive the same fit via group scale.
  if (product !== "hoodie") {
    fabric.bumpMap?.dispose();
    fabric.dispose();
    rib.bumpMap?.dispose();
    rib.dispose();
  }
  return group;
}
