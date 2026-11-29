import { useEffect, useRef, useState } from "react";
import type { LuxuryDesign } from "./model";
export function LuxuryCardPreview({
  design,
  label,
}: {
  design: LuxuryDesign;
  label: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);
  const key = JSON.stringify(design);
  useEffect(() => {
    const element = canvas.current!;
    const button = element.closest("button")!;
    let cancelled = false,
      release: (() => void) | undefined;
    let model:
      | Awaited<ReturnType<typeof import("./cardRenderer").createCardModel>>
      | undefined;
    let frame = 0,
      start = 0,
      last = 0,
      hovered = false,
      focused = false,
      visible = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (time: number) => {
      if (
        cancelled ||
        !visible ||
        !(hovered || focused) ||
        reduced.matches ||
        document.hidden
      )
        return;
      if (time - last > 40 && model) {
        const t = (time - start) / 1000;
        model.draw(
          element,
          0.5 - Math.cos(t * 1.4) * 0.45,
          Math.sin(t * 0.6) * 0.4,
        );
        last = time;
      }
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (
        visible &&
        (hovered || focused) &&
        !reduced.matches &&
        !document.hidden
      ) {
        start = performance.now();
        frame = requestAnimationFrame(tick);
      } else model?.draw(element, 0.35);
    };
    const enter = () => {
      hovered = true;
      update();
    };
    const leave = () => {
      hovered = false;
      update();
    };
    const focus = () => {
      focused = true;
      update();
    };
    const blur = () => {
      focused = false;
      update();
    };
    let started = false;
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible && !started) {
          started = true;
          void import("./cardRenderer")
            .then(async (service) => {
              if (cancelled) return;
              release = service.acquireCardRenderer();
              const result = await service.createCardModel(design);
              if (cancelled) {
                result.dispose();
                return;
              }
              model = result;
              model.draw(element, 0.35);
              element.dataset.ready = "true";
              update();
            })
            .catch(() => {
              if (!cancelled) setError(true);
            });
        }
        update();
      },
      { rootMargin: "0px" },
    );
    observer.observe(element);
    button.addEventListener("pointerenter", enter);
    button.addEventListener("pointerleave", leave);
    button.addEventListener("focus", focus);
    button.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      button.removeEventListener("pointerenter", enter);
      button.removeEventListener("pointerleave", leave);
      button.removeEventListener("focus", focus);
      button.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
      model?.dispose();
      release?.();
    };
  }, [key]);
  return (
    <div className="lx-card-photo">
      {error && <small role="status">{label} — 3D unavailable</small>}
      <canvas
        ref={canvas}
        width={480}
        height={340}
        role="img"
        aria-label={label}
      />
    </div>
  );
}
