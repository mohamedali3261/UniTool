import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  perfumeReadyTemplates,
  readyPerfumeDesign,
} from "../src/packaging/luxury/perfumeReady";
import {
  newLuxuryDesign,
  validateLuxury,
  luxuryKinds,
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
test("ready perfume palettes create independent validated wrap designs, not butterfly models", () => {
  assert.ok(!luxuryKinds.some((k) => String(k.id) === "wings"));
  for (const p of perfumeReadyTemplates) {
    const d = readyPerfumeDesign(p.id);
    assert.equal(d.kind, "perfume-wrap");
    assert.equal(d.color, p.color);
    assert.equal(d.lining, p.lining);
    assert.equal(d.pattern, p.pattern);
    assert.equal(d.showBottle, true);
    assert.deepEqual(validateLuxury(d), d);
    d.faces.lid.brand = "CHANGED";
    assert.equal(readyPerfumeDesign(p.id).faces.lid.brand, "YOUR BRAND");
  }
  assert.throws(() => readyPerfumeDesign("bad" as never));
});
test("legacy butterfly projects migrate without losing logos or typography", () => {
  const d = newLuxuryDesign("perfume-wrap");
  d.faces.front.brand = "MY BRAND";
  const migrated = validateLuxury({ ...d, kind: "wings" });
  assert.equal(migrated.kind, "perfume-wrap");
  assert.equal(migrated.faces.front.brand, "MY BRAND");
  assert.equal(migrated.width, d.width);
});
test("book cover and triangular flap open from opposite long edges over a horizontal tray", () => {
  const d = readyPerfumeDesign("classic");
  for (const opening of [0, 0.5, 1]) {
    const g = buildLuxuryBox(d, materials(), opening);
    g.updateMatrixWorld(true);
    const cover = g.getObjectByName("moving-perfume-cover")!,
      flap = g.getObjectByName("moving-triangular-flap")!;
    assert.ok(cover && flap);
    assert.equal(cover.rotation.z, opening * Math.PI * 0.69);
    assert.equal(flap.rotation.z, -Math.min(1, opening * 1.8) * Math.PI * 0.72);
    assert.equal(g.getObjectByName("moving-door"), undefined);
    assert.ok(g.getObjectByName("sample-perfume-bottle"));
    assert.ok(g.getObjectByName("bottle-insert"));
    assert.ok(
      new THREE.Box3().setFromObject(g).max.toArray().every(Number.isFinite),
    );
    disposeLuxury(g);
  }
});
test("sample bottle can be hidden and triangular flap has its own nominal artwork size", () => {
  const d = readyPerfumeDesign("classic");
  d.showBottle = false;
  const g = buildLuxuryBox(d, materials(), 0);
  assert.equal(g.getObjectByName("sample-perfume-bottle"), undefined);
  assert.deepEqual(faceSize(d, "front"), { w: d.width * 0.66, h: d.depth });
  assert.throws(() => validateLuxury({ ...d, showBottle: "yes" }));
  disposeLuxury(g);
});
