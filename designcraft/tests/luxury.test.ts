import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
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
function materials() {
  return Object.fromEntries(
    ["outer", "inner", "accent", "front", "lid", "side", "inside"].map((k) => [
      k,
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }),
    ]),
  ) as unknown as LuxuryMaterials;
}
for (const kind of luxuryKinds)
  test(`luxury ${kind.id}: valid persisted state, finite open/closed geometry, moving assembly`, () => {
    const d = newLuxuryDesign(kind.id);
    assert.deepEqual(validateLuxury(JSON.parse(JSON.stringify(d))), d);
    const signatures = [];
    for (const open of [0, 0.5, 1]) {
      const g = buildLuxuryBox(d, materials(), open);
      g.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(g);
      assert.ok(
        bounds.min.toArray().every(Number.isFinite) &&
          bounds.max.toArray().every(Number.isFinite),
      );
      assert.ok(bounds.max.x > bounds.min.x);
      let moving = 0;
      g.traverse((o) => {
        if (o.name.startsWith("moving")) moving++;
        if (o instanceof THREE.Mesh) {
          assert.ok(o.geometry.attributes.position.count > 0);
          assert.ok(
            Array.from(o.geometry.attributes.position.array).every(
              Number.isFinite,
            ),
          );
        }
      });
      assert.ok(moving > 0);
      signatures.push(
        bounds.max
          .toArray()
          .concat(bounds.min.toArray())
          .map((v) => v.toFixed(4))
          .join(","),
      );
      disposeLuxury(g);
    }
    assert.ok(new Set(signatures).size > 1);
  });
test("luxury dimensions and image/state validation reject unsafe or corrupt projects", () => {
  const d = newLuxuryDesign();
  for (const patch of [
    { width: NaN },
    { height: 0 },
    { depth: 401 },
    { thickness: 8 },
    { color: "url(x)" },
    { kind: "other" },
    { insert: "bad" },
    { finish: "chrome" },
  ])
    assert.throws(() => validateLuxury({ ...d, ...patch }));
  for (const patch of [
    { brand: "a".repeat(61) },
    { x: Infinity },
    { scale: -1 },
    { logo: "https://example.com/x.png" },
    { logo: "data:image/svg+xml;base64,PHN2Zz4=" },
  ])
    assert.throws(() =>
      validateLuxury({
        ...d,
        faces: { ...d.faces, front: { ...d.faces.front, ...patch } },
      }),
    );
  assert.ok(
    validateLuxury({
      ...d,
      faces: {
        ...d.faces,
        front: { ...d.faces.front, brand: "اسم شركتي <literal>" },
      },
    }),
  );
});
test("face dimensions use declared body, top and circumference dimensions", () => {
  const d = newLuxuryDesign("tube");
  assert.equal(faceSize(d, "side").w, Math.PI * d.width);
  assert.equal(faceSize(d, "front").h, d.height * 0.78);
  assert.equal(faceSize(d, "lid").h, d.width);
  assert.equal(faceSize(d, "lid").w, d.width);
});
test("all inserts are bounded and optional, and drawer insert follows its tray", () => {
  for (const id of ["book", "drawer", "display", "wood"] as const) {
    const d = newLuxuryDesign(id);
    d.insert = "triple";
    const g = buildLuxuryBox(d, materials(), 0.7),
      insert = g.getObjectByName("bottle-insert");
    assert.ok(insert);
    if (id === "drawer") assert.equal(insert.parent?.name, "moving-drawer");
    disposeLuxury(g);
    d.insert = "none";
    const blank = buildLuxuryBox(d, materials(), 0);
    assert.equal(blank.getObjectByName("bottle-insert"), undefined);
    disposeLuxury(blank);
  }
});

test("book and double doors swing outward rather than intersecting the tray", () => {
  for (const kind of ["book", "doors", "wings"] as const) {
    const d = newLuxuryDesign(kind),
      g = buildLuxuryBox(d, materials(), 0.5);
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (o.name === "moving-door") {
        const bounds = new THREE.Box3().setFromObject(o);
        assert.ok(bounds.max.z > d.depth / 200 + 0.1);
      }
    });
    disposeLuxury(g);
  }
});
