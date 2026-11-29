import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  luxuryFaces,
  luxuryKinds,
  newLuxuryDesign,
  validateLuxury,
  faceSize,
} from "../src/packaging/luxury/model";
import {
  buildLuxuryBox,
  disposeLuxury,
  type LuxuryMaterials,
} from "../src/packaging/luxury/mesh";
test("legacy four-face projects acquire independent empty rear, base and other-side faces", () => {
  const old = newLuxuryDesign("book");
  for (const f of ["back", "bottom", "left"] as const)
    delete (old.faces as any)[f];
  const migrated = validateLuxury(old);
  assert.equal(migrated.faces.back.brand, "");
  migrated.faces.back.brand = "REAR";
  assert.equal(migrated.faces.front.brand, "YOUR BRAND");
  assert.equal(migrated.faces.bottom.brand, "");
});
test("full-face fills and layer state survive roundtrip, rejecting corrupt values", () => {
  const d = newLuxuryDesign("book");
  d.faces.back.background = {
    mode: "gradient",
    color: "#ff0000",
    color2: "#0000ff",
    angle: 45,
  };
  d.faces.back.layers = [
    {
      id: "a",
      type: "text",
      content: "Rear",
      color: "#ffffff",
      x: 0.5,
      y: 0.5,
      width: 0.8,
      height: 0.1,
      rotation: 20,
      opacity: 0.6,
    },
  ];
  assert.deepEqual(validateLuxury(JSON.parse(JSON.stringify(d))), d);
  for (const background of [
    { ...d.faces.back.background, color: "red" },
    { ...d.faces.back.background, angle: 361 },
    { ...d.faces.back.background, mode: "bad" },
  ])
    assert.throws(() =>
      validateLuxury({
        ...d,
        faces: { ...d.faces, back: { ...d.faces.back, background } },
      }),
    );
  assert.throws(() =>
    validateLuxury({
      ...d,
      faces: {
        ...d.faces,
        back: {
          ...d.faces.back,
          layers: [{ ...d.faces.back.layers[0], opacity: 2 }],
        },
      },
    }),
  );
});
test("each construction has a real rear artwork surface with a dedicated material", () => {
  for (const k of luxuryKinds) {
    const d = newLuxuryDesign(k.id);
    const m = Object.fromEntries(
      ["outer", "inner", "accent", ...luxuryFaces].map((f) => [
        f,
        new THREE.MeshStandardMaterial(),
      ]),
    ) as unknown as LuxuryMaterials;
    const group = buildLuxuryBox(d, m, 0);
    assert.equal(
      (group.getObjectByName("back-artwork") as THREE.Mesh).material,
      m.back,
    );
    const size = faceSize(d, "back");
    assert.ok(size.w > 0 && size.h > 0);
    disposeLuxury(group);
  }
});
