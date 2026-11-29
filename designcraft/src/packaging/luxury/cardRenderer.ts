import * as THREE from "three";
import { faceCanvas } from "./artwork";
import { luxuryFaces, type LuxuryDesign } from "./model";
import { buildLuxuryBox, disposeLuxury, type LuxuryMaterials } from "./mesh";
import { poseLuxury } from "./motion";
// One offscreen WebGL context for the entire catalog, never one per card.
let renderer: THREE.WebGLRenderer | undefined;
let users = 0;
export function acquireCardRenderer() {
  renderer ??= new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(1);
  renderer.setSize(480, 340, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  users++;
  return () => {
    if (--users === 0) {
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer = undefined;
    }
  };
}
export async function createCardModel(design: LuxuryDesign) {
  const m = {
    outer: new THREE.MeshStandardMaterial({
      color: design.color,
      roughness: 0.65,
    }),
    inner: new THREE.MeshStandardMaterial({ color: design.lining }),
    accent: new THREE.MeshStandardMaterial({
      color: design.accent,
      metalness: 0.65,
      roughness: 0.3,
    }),
  } as unknown as LuxuryMaterials;
  await Promise.all(
    luxuryFaces.map(async (f) => {
      const texture = new THREE.CanvasTexture(await faceCanvas(design, f, 384));
      texture.colorSpace = THREE.SRGBColorSpace;
      m[f] = new THREE.MeshStandardMaterial({
        map: texture,
        side: THREE.DoubleSide,
        roughness: design.finish === "satin" ? 0.42 : 0.88,
      });
    }),
  );
  const group = buildLuxuryBox(design, m, 0),
    scene = new THREE.Scene();
  scene.add(group);
  scene.add(new THREE.HemisphereLight("#ffffff", "#787363", 2.3));
  const light = new THREE.DirectionalLight("#fff2d9", 3);
  light.position.set(-3, 5, 4);
  scene.add(light);
  const fill = new THREE.DirectionalLight("#dde9ff", 1.6);
  fill.position.set(4, 2, -3);
  scene.add(fill);
  const bounds = new THREE.Box3(),
    center = new THREE.Vector3(),
    size = new THREE.Vector3();
  const camera = new THREE.PerspectiveCamera(35, 480 / 340, 0.01, 200);
  return {
    draw(canvas: HTMLCanvasElement, opening: number, turn = 0) {
      if (!renderer) return;
      poseLuxury(group, design, opening);
      bounds.setFromObject(group);
      bounds.getCenter(center);
      bounds.getSize(size);
      const distance =
        (Math.max(size.y, size.x / camera.aspect, size.z) /
          Math.tan(THREE.MathUtils.degToRad(17.5))) *
        0.8;
      camera.position
        .copy(center)
        .add(
          new THREE.Vector3(Math.sin(0.65 + turn), 0.6, Math.cos(0.65 + turn))
            .normalize()
            .multiplyScalar(distance),
        );
      camera.lookAt(center);
      renderer.render(scene, camera);
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      ctx?.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
    },
    dispose() {
      disposeLuxury(group);
    },
  };
}
