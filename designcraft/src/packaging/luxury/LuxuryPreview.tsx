import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { luxuryFaces, type LuxuryDesign } from "./model";
import { poseLuxury } from "./motion";
import { faceCanvas } from "./artwork";
import { buildLuxuryBox, disposeLuxury, type LuxuryMaterials } from "./mesh";
export interface LuxuryPreviewHandle {
  png: () => Promise<Blob>;
  reset: () => void;
}
export const LuxuryPreview = forwardRef<
  LuxuryPreviewHandle,
  { design: LuxuryDesign; opening: number; exploded?: number; ar: boolean }
>(function LuxuryPreview({ design, opening, exploded = 0, ar }, ref) {
  const host = useRef<HTMLDivElement>(null),
    [error, setError] = useState(""),
    [ready, setReady] = useState(false),
    runtime = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      group?: THREE.Group;
      ground: THREE.Mesh;
      render: () => void;
      fit: () => void;
    } | null>(null);
  const pose = useRef({ opening, exploded });
  pose.current = { opening, exploded };
  const pending = useRef<Promise<void>>(Promise.resolve());
  useImperativeHandle(
    ref,
    () => ({
      reset: () => runtime.current?.fit(),
      png: async () => {
        await pending.current;
        const r = runtime.current;
        if (!r) throw Error("3D unavailable");
        const old = r.renderer.getSize(new THREE.Vector2()),
          ratio = r.renderer.getPixelRatio(),
          aspect = r.camera.aspect;
        try {
          r.renderer.setPixelRatio(1);
          r.renderer.setSize(2048, 2048, false);
          r.camera.aspect = 1;
          r.camera.updateProjectionMatrix();
          r.render();
          return await new Promise<Blob>((res, rej) =>
            r.renderer.domElement.toBlob(
              (b) => (b ? res(b) : rej(Error("Export failed"))),
              "image/png",
            ),
          );
        } finally {
          r.renderer.setPixelRatio(ratio);
          r.renderer.setSize(old.x, old.y, false);
          r.camera.aspect = aspect;
          r.camera.updateProjectionMatrix();
          r.render();
        }
      },
    }),
    [],
  );
  useEffect(() => {
    const div = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      setError(
        ar
          ? "معاينة 3D غير متاحة؛ يمكنك تعديل التصميم وتصدير الأوجه."
          : "3D unavailable; face editing and export still work.",
      );
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    div.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e9e5da");
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 200);
    camera.position.set(3, 2.2, 4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    scene.add(new THREE.HemisphereLight("#ffffff", "#787363", 2.3));
    const key = new THREE.DirectionalLight("#fff2d9", 3);
    key.position.set(-3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight("#dde9ff", 1.6);
    fill.position.set(4, 2, -3);
    scene.add(fill);
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = shadowCanvas.height = 128;
    const sc = shadowCanvas.getContext("2d")!,
      gradient = sc.createRadialGradient(64, 64, 4, 64, 64, 64);
    gradient.addColorStop(0, "rgba(50,40,25,.28)");
    gradient.addColorStop(1, "rgba(50,40,25,0)");
    sc.fillStyle = gradient;
    sc.fillRect(0, 0, 128, 128);
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const render = () => renderer.render(scene, camera);
    const r = {
      renderer,
      scene,
      ground,
      camera,
      controls,
      render,
      group: undefined as THREE.Group | undefined,
      fit: () => {
        if (!r.group) return;
        const b = new THREE.Box3().setFromObject(r.group),
          center = b.getCenter(new THREE.Vector3()),
          size = b.getSize(new THREE.Vector3()),
          extent = Math.max(
            size.y,
            size.x / Math.max(0.3, camera.aspect),
            size.z,
          );
        controls.target.copy(center);
        camera.position
          .copy(center)
          .add(
            new THREE.Vector3(0.7, 0.55, 1)
              .normalize()
              .multiplyScalar(
                (extent / Math.tan(THREE.MathUtils.degToRad(17.5))) * 0.75,
              ),
          );
        controls.update();
        render();
      },
    };
    runtime.current = r;
    controls.addEventListener("change", render);
    const observer = new ResizeObserver(() => {
      const w = div.clientWidth,
        h = div.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    });
    observer.observe(div);
    setReady(true);
    return () => {
      observer.disconnect();
      controls.dispose();
      if (r.group) disposeLuxury(r.group);
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      shadowTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      runtime.current = null;
    };
  }, [ar]);
  useEffect(() => {
    const r = runtime.current;
    if (!r || !ready) return;
    let cancelled = false;
    setError("");
    const work = (async () => {
      await new Promise((resolve) => setTimeout(resolve, 90));
      if (cancelled) return;
      const faces = luxuryFaces;
      const canvases = await Promise.all(
        faces.map((f) => faceCanvas(design, f)),
      );
      if (cancelled) return;
      const material = (color: string) =>
        new THREE.MeshStandardMaterial({
          color,
          roughness: design.finish === "satin" ? 0.42 : 0.88,
          side: THREE.DoubleSide,
        });
      const m = {
        outer: material(design.color),
        inner: material(design.lining),
        accent: new THREE.MeshStandardMaterial({
          color: design.accent,
          metalness: 0.65,
          roughness: 0.3,
        }),
      } as unknown as LuxuryMaterials;
      faces.forEach((f, i) => {
        const t = new THREE.CanvasTexture(canvases[i]);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = r.renderer.capabilities.getMaxAnisotropy();
        m[f] = new THREE.MeshStandardMaterial({
          map: t,
          roughness: design.finish === "satin" ? 0.42 : 0.88,
          side: THREE.DoubleSide,
        });
      });
      const group = buildLuxuryBox(design, m, 0);
      if (r.group) {
        r.scene.remove(r.group);
        disposeLuxury(r.group);
      }
      r.group = group;
      r.ground.position.y = -design.height / 200 - 0.025;
      r.ground.scale.set(
        (design.width / 100) * 2.5,
        ((design.kind === "tube" || design.kind === "hex"
          ? design.width
          : design.depth) /
          100) *
          2.5,
        1,
      );
      r.scene.add(group);
      poseLuxury(group, design, pose.current.opening, pose.current.exploded);
      r.fit();
    })().catch((e) => {
      if (!cancelled) setError(String(e));
    });
    pending.current = work;
    return () => {
      cancelled = true;
    };
  }, [design, ready]);
  useEffect(() => {
    const r = runtime.current;
    if (!r?.group) return;
    poseLuxury(r.group, design, opening, exploded);
    r.render();
  }, [design, opening, exploded]);
  return (
    <div className="lx-preview" ref={host}>
      {error && <p role="alert">{error}</p>}
      <span>
        {ar
          ? "اسحب للتدوير · عجلة الماوس للتقريب"
          : "Drag to orbit · Scroll to zoom"}
      </span>
    </div>
  );
});
