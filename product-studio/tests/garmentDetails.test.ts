import { test } from "node:test";
import assert from "node:assert/strict";
import { armholePoint, armholeX, armholeIndent } from "../core/garmentDetails";
import { applyShirtTemplate, shirtTemplates } from "../core/studioTemplates";
import { initialProject, parseProject } from "../core/model";
test("set-in armhole curves from shoulder to underarm, mirrored on both sides", () => {
  assert.equal(armholePoint(0).y, 1.08);
  assert.ok(Math.abs(armholePoint(1).y - 0.62) < 1e-8);
  assert.ok(armholePoint(0.5).x < 0.72);
  for (let t = 0; t <= 1; t += 0.1) {
    const a = armholePoint(t),
      b = armholePoint(t, -1);
    assert.ok(Math.abs(a.x - armholeX(a.y)) < 1e-9);
    assert.equal(a.x, -b.x);
  }
});
test("seam indentation is shallow and vanishes away from armholes", () => {
  const p = armholePoint(0.5);
  assert.ok(armholeIndent(p.x, p.y) > 0.005);
  assert.equal(armholeIndent(0, 0), 0);
  assert.ok(armholeIndent(0.2, 0.8) < 1e-6);
});
test("all four shirt templates produce valid projects and do not mutate original", () => {
  const p = initialProject();
  p.customModel = "previous-model";
  const old = JSON.stringify(p);
  for (const [id] of shirtTemplates) {
    const next = applyShirtTemplate(p, id);
    assert.equal(next.customModel, undefined);
    assert.equal(next.product, "tee");
    assert.equal(next.sides.front.length, 1);
    assert.equal(next.sides.back.length, 0);
    assert.ok(parseProject(JSON.stringify(next)));
    assert.equal(JSON.stringify(p), old);
  }
  assert.throws(() => applyShirtTemplate(p, "missing"));
});
test("company labels persist with validation and cannot introduce oversized values", () => {
  const p = initialProject();
  p.appearance.brandName = "شركتي <original>";
  assert.equal(
    parseProject(JSON.stringify(p)).appearance.brandName,
    p.appearance.brandName,
  );
  for (const name of ["x".repeat(41), 54, {}]) {
    assert.throws(() =>
      parseProject(
        JSON.stringify({
          ...p,
          appearance: { ...p.appearance, brandName: name },
        }),
      ),
    );
  }
});
