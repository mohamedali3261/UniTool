import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { initialProject, parseProject } from "../core/model";
import { trimZones, trimMaterial } from "../core/garmentColors";
import { garmentMesh } from "../core/garment";
import { defaultAppearance } from "../core/fabric";
import { teePoint } from "../core/teeStyles";
import { applySweaterTemplate } from "../core/studioTemplates";
test("independent trim/rear colors roundtrip with old projects and reject invalid inputs", () => {
  const p = initialProject();
  p.appearance.backColor = "#215978";
  p.appearance.trims = {
    collar: { color: "#ff0000" },
    leftCuff: { color: "#00ff00", striped: true, stripeColor: "#ffffff" },
    rightCuff: { color: "#0000ff" },
    hem: { color: "#efefef" },
  };
  const copy = parseProject(JSON.stringify(p));
  assert.deepEqual(copy.appearance.trims, p.appearance.trims);
  assert.equal(copy.appearance.backColor, p.appearance.backColor);
  for (const bad of [
    { collar: { color: "red" } },
    { hem: { color: "#112233", striped: "yes" } },
    { wrong: { color: "#112233" } },
  ])
    assert.throws(() =>
      parseProject(
        JSON.stringify({ ...p, appearance: { ...p.appearance, trims: bad } }),
      ),
    );
  assert.throws(() =>
    parseProject(
      JSON.stringify({
        ...p,
        appearance: { ...p.appearance, backColor: "red" },
      }),
    ),
  );
});
test("rib stripes are inserted into the fabric shader before artwork compositing", () => {
  const m = trimMaterial(
    "#112233",
    {
      ...defaultAppearance,
      backColor: "#ff0000",
      trims: {
        hem: { color: "#112233", striped: true, stripeColor: "#eeeeee" },
      },
    },
    "hem",
  );
  const shader: any = {
    uniforms: {},
    vertexShader: "#include <begin_vertex>",
    fragmentShader: "#include <map_fragment>",
  };
  m.onBeforeCompile(shader, {} as any);
  assert.ok(
    shader.fragmentShader.includes("studioBase=mix(studioBase,trimStripeColor"),
  );
  assert.equal(shader.uniforms.studioHasBack.value, 0);
  assert.equal(m.userData.trimZone, "hem");
  m.bumpMap?.dispose();
  m.dispose();
});
test("sweater cuts retain cuff width, symmetric panels and finite continuous arm joins", () => {
  for (const style of ["sweat", "sweat-relaxed"] as const) {
    const outer = teePoint(1.43, 0.52, 0.1, style),
      inner = teePoint(1.12, 0.25, 0.1, style);
    assert.ok(outer.x - inner.x > 0.2);
    assert.ok(outer.y < -0.7);
    for (let x = 0.7; x < 1.45; x += 0.02) {
      const a = teePoint(x, 0.6, 0.1, style),
        b = teePoint(-x, 0.6, 0.1, style);
      assert.ok(a.toArray().every(Number.isFinite));
      assert.ok(Math.abs(a.x + b.x) < 1e-9);
      assert.ok(a.distanceTo(teePoint(x + 0.000001, 0.6, 0.1, style)) < 0.0001);
    }
  }
});
test("tee, hoodie and sweatshirt expose all four independent trim materials", () => {
  for (const product of ["tee", "hoodie", "sweatshirt"] as const) {
    const g = garmentMesh(product, "#456745", {
      ...defaultAppearance,
      trims: {
        collar: { color: "#ff0000" },
        hem: { color: "#00ff00" },
        leftCuff: { color: "#0000ff" },
        rightCuff: { color: "#ffee00" },
      },
    });
    const found = new Set<string>();
    const materials = new Set<THREE.Material>(),
      textures = new Set<THREE.Texture>();
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m.userData.trimZone) found.add(m.userData.trimZone);
          materials.add(m);
          for (const t of [
            (m as THREE.MeshPhysicalMaterial).map,
            (m as THREE.MeshPhysicalMaterial).bumpMap,
          ])
            if (t) textures.add(t);
        }
      }
    });
    assert.deepEqual([...found].sort(), [...trimZones].sort());
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
  }
});
test("original sweater starters fill front/back/sleeves without mutating prior art", () => {
  const original = initialProject(),
    json = JSON.stringify(original);
  for (const style of ["forest", "sport"] as const) {
    const p = applySweaterTemplate(original, style);
    assert.ok(p.sides.back.length > 1);
    assert.ok(p.appearance.trims?.hem?.striped);
    assert.equal(parseProject(JSON.stringify(p)).product, p.product);
  }
  assert.equal(JSON.stringify(original), json);
});
