import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  flatTeeMesh,
  companyNeckLabelGeometry,
  teeSurfaceDepth,
  backNeckLift,
} from "../core/flatTee";
import { defaultAppearance } from "../core/fabric";
import { teeStyles } from "../core/teeStyles";
import { teePrintGeometry, teePrintViewport } from "../core/teePrinting";
test("extended print viewport preserves existing artwork positions and includes lower hem", () => {
  const v = teePrintViewport;
  assert.ok(v.y + v.h > 1500);
  assert.equal(v.x + v.w / 2, 512);
  assert.equal(v.y + v.h / 2, 512);
  assert.ok(v.x < 0 && v.y < 0);
});
for (const style of teeStyles)
  test(`prints follow actual ${style.id} shell triangles on both sides`, () => {
    const group = flatTeeMesh("#567654", {
        ...defaultAppearance,
        teeStyle: style.id,
      }),
      source = (group.getObjectByName("torso") as THREE.Mesh).geometry,
      sp = source.attributes.position,
      sn = source.attributes.normal;
    const before = Array.from(sp.array);
    for (const back of [false, true]) {
      const g = teePrintGeometry(source, back),
        p = g.attributes.position,
        n = g.attributes.normal,
        uv = g.attributes.uv;
      assert.ok(p.count > 100);
      g.computeBoundingBox();
      assert.ok(
        g.boundingBox!.min.y < (style.id === "cropped" ? -0.55 : -0.75),
      );
      let j = 0;
      for (let i = 0; i < sp.count; i += 3) {
        const z = (sp.getZ(i) + sp.getZ(i + 1) + sp.getZ(i + 2)) / 3;
        if (back ? z >= 0 : z <= 0) continue;
        for (let k = i; k < i + 3; k++, j++) {
          const a = new THREE.Vector3().fromBufferAttribute(p, j),
            b = new THREE.Vector3().fromBufferAttribute(sp, k);
          assert.ok(Math.abs(a.distanceTo(b) - 0.001) < 1e-6);
          assert.ok(Math.abs(n.getZ(j) - sn.getZ(k)) < 1e-6);
          const expected = back
            ? 1 - source.attributes.uv.getX(k)
            : source.attributes.uv.getX(k);
          assert.ok(Math.abs(uv.getX(j) - expected) < 1e-6);
        }
      }
      assert.equal(j, p.count);
      g.dispose();
    }
    assert.deepEqual(Array.from(sp.array), before);
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
  });

test("neck label is attached to the inner back surface rather than suspended in the opening", () => {
  const g = companyNeckLabelGeometry(0.65),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      baseY = 1.015 + (uv.getY(i) - 0.5) * 0.075;
    assert.ok(baseY < 1.055);
    assert.ok(
      Math.abs(p.getZ(i) - (-teeSurfaceDepth(x, baseY, 0.65) + 0.0015)) < 1e-6,
    );
    assert.ok(Math.abs(p.getY(i) - (baseY + backNeckLift(x, baseY))) < 1e-6);
  }
  g.dispose();
});
