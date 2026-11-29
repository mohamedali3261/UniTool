import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { luxuryKinds, newLuxuryDesign } from "../src/packaging/luxury/model";
import {
  buildLuxuryBox,
  disposeLuxury,
  type LuxuryMaterials,
} from "../src/packaging/luxury/mesh";
import { poseLuxury } from "../src/packaging/luxury/motion";
const materials = () =>
  Object.fromEntries(
    ["outer", "inner", "accent", "front", "lid", "side", "inside"].map((k) => [
      k,
      new THREE.MeshStandardMaterial(),
    ]),
  ) as unknown as LuxuryMaterials;
for (const kind of luxuryKinds)
  test(`${kind.id}: articulation reuses geometry and explosion reassembles exactly`, () => {
    const d = newLuxuryDesign(kind.id),
      root = buildLuxuryBox(d, materials(), 0);
    const meshes: THREE.Mesh[] = [];
    root.traverse((n) => {
      if (n instanceof THREE.Mesh) meshes.push(n);
    });
    const geometry = meshes.map((n) => n.geometry.uuid);
    const signature = () => {
      root.updateMatrixWorld(true);
      return meshes.map((n) => n.matrixWorld.toArray());
    };
    const closed = signature();
    poseLuxury(root, d, 1, 0);
    const expected = buildLuxuryBox(d, materials(), 1);
    expected.updateMatrixWorld(true);
    const expectedMatrices: number[][] = [];
    expected.traverse((n) => {
      if (n instanceof THREE.Mesh)
        expectedMatrices.push(n.matrixWorld.toArray());
    });
    assert.deepEqual(signature(), expectedMatrices);
    poseLuxury(root, d, 1, 1);
    assert.notDeepEqual(signature(), expectedMatrices);
    for (let i = 0; i < 25; i++) poseLuxury(root, d, i / 24, i / 24);
    poseLuxury(root, d, 0, 0);
    assert.deepEqual(signature(), closed);
    assert.deepEqual(
      meshes.map((n) => n.geometry.uuid),
      geometry,
    );
    disposeLuxury(root);
    disposeLuxury(expected);
  });
