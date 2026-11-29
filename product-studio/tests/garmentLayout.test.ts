import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { availableParts, garmentLayout } from "../core/garmentLayout";
import { initialProject, layer, parseProject } from "../core/model";
import { bottomsMesh } from "../core/bottoms";
import { defaultAppearance } from "../core/fabric";
import { productionEntries } from "../core/production";
test("each garment has its own appropriate map with no fake sleeves on bags or bottoms", () => {
  assert.deepEqual(availableParts("tote"), ["front", "back"]);
  assert.equal(availableParts("hoodie").length, 6);
  assert.equal(availableParts("sweatshirt").length, 4);
  assert.equal(availableParts("pants").length, 5);
  const signatures = ["tee", "hoodie", "tote", "pants", "shorts"].map(
    (p) =>
      garmentLayout(
        p as any,
        p === "pants" || p === "shorts" ? "leftLeg" : "front",
      ).path,
  );
  // Hoodie and sweatshirt share a torso cut but not sleeves/hood pieces.
  assert.equal(new Set(signatures).size, 5);
  assert.notEqual(
    garmentLayout("tee", "leftSleeve").path,
    garmentLayout("sweatshirt", "leftSleeve").path,
  );
});
test("new leg parts migrate safely and print export ignores inactive shirt artwork", () => {
  const p = initialProject();
  p.product = "pants";
  p.sides.leftLeg = [layer("text", { text: "LEG" })];
  p.printAreas = { leftLeg: { width: 20, height: 50, dpi: 300, safe: 0.3 } };
  const restored = parseProject(JSON.stringify(p));
  assert.equal(restored.sides.leftLeg[0].text, "LEG");
  assert.equal(productionEntries(restored).length, 1);
  assert.equal(productionEntries(restored)[0].part, "leftLeg");
});
test("pants and shorts have finite independent printable legs, hollow top and separate waistband", () => {
  for (const short of [false, true]) {
    const g = bottomsMesh(short, "#365342", defaultAppearance);
    g.updateMatrixWorld(true);
    for (const name of availableParts(short ? "shorts" : "pants"))
      assert.ok(g.getObjectByName(name), name);
    const bounds = new THREE.Box3().setFromObject(g);
    assert.ok(bounds.min.toArray().every(Number.isFinite));
    assert.ok(bounds.max.toArray().every(Number.isFinite));
    assert.equal(
      new THREE.Raycaster(
        new THREE.Vector3(0, 1.8, 0),
        new THREE.Vector3(0, -1, 0),
        0,
        0.65,
      ).intersectObject(g, true).length,
      0,
    );
    assert.ok(bounds.max.y - bounds.min.y > (short ? 1.5 : 2.5));
    const mats = new Set<THREE.Material>();
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          mats.add(m);
      }
    });
    mats.forEach((m) => {
      (m as THREE.MeshPhysicalMaterial).bumpMap?.dispose();
      m.dispose();
    });
  }
});
