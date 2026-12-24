import { useEffect, type RefObject } from "react";
const clamp = (v: number) => Math.max(0, Math.min(1, v));
// Reveal only after a section has meaningfully entered the viewport. The old
// bottom-edge trigger made sections animate while they were still far away.
const REVEAL_START = 0.8;
const REVEAL_END = 0.35;

/** Event-driven RAF, nearby sections only after initialization. */
export function useScrollMotion(
  ref: RefObject<HTMLElement | null>,
  paused: boolean,
) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>("[data-scroll-scene]"),
    );
    const active = new Set<HTMLElement>();
    const chapterLinks = Array.from(
      root.querySelectorAll<HTMLAnchorElement>(".journey-nav a"),
    );
    let currentChapter = "";
    let frame = 0;
    let initialize = true;
    const settled = () => {
      for (const el of nodes) {
        el.style.setProperty("--enter", "1");
        el.style.setProperty("--progress", ".5");
        el.style.setProperty("--drift", "0px");
        el.style.setProperty("--turn", "0deg");
        el.style.setProperty("--zoom", "1");
        el.style.setProperty("--draw", "0");
      }
    };
    const paint = () => {
      frame = 0;
      if (document.hidden || paused || media.matches) return;
      const h = innerHeight;
      let nearest = "",
        distance = Infinity;
      for (const el of active) {
        if (!el.classList.contains("journey-chapter")) continue;
        const r = el.getBoundingClientRect();
        if (r.top < h * 0.7 && r.bottom > 150) {
          const d = Math.abs(r.top - 140);
          if (d < distance) {
            nearest = el.id;
            distance = d;
          }
        }
      }
      if (nearest !== currentChapter) {
        currentChapter = nearest;
        for (const link of chapterLinks) {
          if (link.hash === `#${nearest}`)
            link.setAttribute("aria-current", "step");
          else link.removeAttribute("aria-current");
        }
      }
      // The first paint includes offscreen nodes so they never fall back to a
      // fully-revealed CSS state before their observer callback arrives.
      const targets = initialize ? nodes : active;
      initialize = false;
      for (const el of targets) {
        const r = el.getBoundingClientRect();
        const progress = clamp((h - r.top) / (h + r.height));
        const enter = clamp(
          (h * REVEAL_START - r.top) /
            (h * (REVEAL_START - REVEAL_END)),
        );
        el.style.setProperty("--progress", progress.toFixed(4));
        el.style.setProperty("--enter", enter.toFixed(4));
        el.style.setProperty(
          "--drift",
          `${((0.5 - progress) * 110 * enter).toFixed(2)}px`,
        );
        el.style.setProperty(
          "--turn",
          `${((0.5 - progress) * 24 * enter).toFixed(2)}deg`,
        );
        el.style.setProperty("--zoom", `${(0.86 + enter * 0.14).toFixed(4)}`);
        el.style.setProperty("--draw", `${(1 - enter).toFixed(4)}`);
      }
    };
    const request = () => {
      if (!frame && !paused && !media.matches && !document.hidden)
        frame = requestAnimationFrame(paint);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) {
            active.add(el);
            el.dataset.visible = "true";
          } else {
            active.delete(el);
            el.dataset.visible = "false";
          }
        }
        request();
      },
      // Match the delayed reveal instead of activating 200px early.
      { rootMargin: "0px 0px -20% 0px" },
    );
    nodes.forEach((el) => observer.observe(el));
    const preference = () => {
      if (paused || media.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        settled();
      } else {
        initialize = true;
        request();
      }
    };
    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        initialize = true;
        request();
      }
    };
    const resize = () => {
      initialize = true;
      request();
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", resize);
    media.addEventListener("change", preference);
    document.addEventListener("visibilitychange", visibility);
    // Paint the initial state before enabling the CSS choreography. This
    // prevents a flash of fully visible offscreen sections on load/reload.
    if (paused || media.matches) settled();
    else paint();
    root.dataset.scrollMotion = "ready";
    preference();
    request();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", resize);
      media.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", visibility);
      delete root.dataset.scrollMotion;
    };
  }, [ref, paused]);
}
