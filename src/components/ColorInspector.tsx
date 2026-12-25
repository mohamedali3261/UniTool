import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Copy, X } from "lucide-react";
import { copyText } from "../utils/clipboard";

type Lang = "ar" | "en";
type InspectorState = { color: string; x: number; y: number };
type CopyState = "idle" | "copied" | "failed";

const labels = {
  en: { copy: "Copy", copied: "Copied", failed: "Copy failed" },
  ar: { copy: "نسخ", copied: "تم النسخ", failed: "تعذر النسخ" },
} as const;
const previewSelector = "[data-color-preview]";
const textSelector = "p,h1,h2,h3,h4,h5,h6,span,a,code,small,em,b,strong";

function normalizeColor(value: string): string | null {
  let color = value.trim();
  if (/^#[0-9a-f]{3}$/i.test(color)) color = `#${color.slice(1).split("").map((character) => character + character).join("")}`;
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toUpperCase();
  const rgb = color.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+)%?)?\s*\)$/i);
  if (!rgb || (rgb[4] !== undefined && Number(rgb[4]) === 0)) return null;
  const channel = (channelValue: string) => Math.max(0, Math.min(255, Number(channelValue))).toString(16).padStart(2, "0");
  return `#${channel(rgb[1])}${channel(rgb[2])}${channel(rgb[3])}`.toUpperCase();
}

function isPreviewDocument(doc: Document): boolean {
  return doc.body?.hasAttribute("data-preview-mode") || false;
}

function colorFromTarget(target: HTMLElement): string | null {
  let value = target.dataset.color || target.dataset.copyColor || "";
  if (!value && target.tagName === "INPUT" && target.getAttribute("type") === "color") value = (target as HTMLInputElement).value;
  if (value.startsWith("var(") && value.endsWith(")")) {
    const name = value.slice(4, -1).trim();
    value = target.ownerDocument.defaultView?.getComputedStyle(target).getPropertyValue(name).trim() || "";
  }
  const explicit = normalizeColor(value);
  if (explicit) return explicit;

  const doc = target.ownerDocument;
  const view = doc.defaultView;
  if (!view || (!target.closest(previewSelector) && !isPreviewDocument(doc))) return null;
  const style = view.getComputedStyle(target);
  const foreground = normalizeColor(style.color);
  if (target.matches(textSelector)) return foreground;

  // Walk up through transparent children to find the actual visible swatch/button.
  let current: HTMLElement | null = target;
  while (current) {
    const background = normalizeColor(view.getComputedStyle(current).backgroundColor);
    if (background) return background;
    current = current.parentElement;
  }
  return foreground;
}

function targetFromEvent(event: Event): HTMLElement | null {
  const element = event.target as Element | null;
  if (!element || typeof element.closest !== "function" || element.closest("[data-color-inspector-ignore]")) return null;
  const input = element.closest<HTMLInputElement>('input[type="color"]');
  if (input) return input;
  const copyTarget = element.closest<HTMLElement>("[data-copy-color]");
  if (copyTarget) return copyTarget;
  const colorTarget = element.closest<HTMLElement>("[data-color]");
  if (colorTarget) return colorTarget;
  if (element.closest(previewSelector) || isPreviewDocument(element.ownerDocument)) return element as HTMLElement;
  return null;
}

export function ColorInspector({ lang }: { lang: Lang }) {
  const [inspector, setInspector] = useState<InspectorState | null>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const hideTimer = useRef<number | undefined>(undefined);
  const copyTimer = useRef<number | undefined>(undefined);

  const copyValue = async (value: string) => {
    const copied = await copyText(value);
    setCopyState(copied ? "copied" : "failed");
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("idle"), 1600);
  };

  useEffect(() => {
    const documents: Document[] = [];
    const hideSoon = () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => setInspector(null), 140);
    };
    const show = (target: HTMLElement) => {
      const color = colorFromTarget(target);
      if (!color) return;
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      let frameRect: DOMRect | undefined;
      try {
        const frame = target.ownerDocument.defaultView?.frameElement as HTMLElement | null;
        frameRect = frame?.getBoundingClientRect();
      } catch {
        // Cross-origin frames are not inspected.
      }
      const rect = target.getBoundingClientRect();
      const left = rect.left + (frameRect?.left || 0) + rect.width / 2;
      let top = rect.bottom + (frameRect?.top || 0) + 8;
      if (top > window.innerHeight - 72) top = rect.top + (frameRect?.top || 0) - 64;
      setCopyState("idle");
      setInspector({ color, x: Math.max(90, Math.min(window.innerWidth - 90, left)), y: Math.max(8, Math.min(window.innerHeight - 72, top)) });
    };
    const over = (event: Event) => {
      const target = targetFromEvent(event);
      if (target) show(target);
    };
    const out = (event: Event) => {
      const target = targetFromEvent(event);
      if (!target) return;
      const related = (event as PointerEvent).relatedTarget as Element | null;
      if (related?.closest?.("[data-color-inspector-ignore]")) return;
      if (related && (target.contains(related) || target.closest(previewSelector)?.contains(related))) return;
      hideSoon();
    };
    const click = (event: Event) => {
      const element = event.target as Element | null;
      const copyTarget = element?.closest<HTMLElement>("[data-copy-color]");
      const value = copyTarget?.dataset.copyColor;
      if (!copyTarget || !value || ["INPUT", "TEXTAREA", "SELECT"].includes(copyTarget.tagName)) return;
      event.preventDefault();
      event.stopPropagation();
      show(copyTarget);
      void copyValue(value);
    };
    const bind = (doc: Document) => {
      if (documents.includes(doc)) return;
      documents.push(doc);
      doc.addEventListener("pointerover", over);
      doc.addEventListener("pointerout", out);
      doc.addEventListener("focusin", over);
      doc.addEventListener("focusout", out);
      doc.addEventListener("click", click);
    };
    const bindFrames = () => {
      document.querySelectorAll("iframe").forEach((frame) => {
        try { if (frame.contentDocument) bind(frame.contentDocument); } catch { /* Cross-origin frames are ignored. */ }
      });
    };
    bind(document);
    bindFrames();
    document.addEventListener("load", bindFrames, true);
    const observer = typeof MutationObserver === "undefined" ? null : new MutationObserver(bindFrames);
    observer?.observe(document.body, { childList: true, subtree: true });
    return () => {
      documents.forEach((doc) => {
        doc.removeEventListener("pointerover", over);
        doc.removeEventListener("pointerout", out);
        doc.removeEventListener("focusin", over);
        doc.removeEventListener("focusout", out);
        doc.removeEventListener("click", click);
      });
      document.removeEventListener("load", bindFrames, true);
      observer?.disconnect();
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  if (!inspector) return null;
  const text = labels[lang];
  return <div className="color-inspector" data-color-inspector-ignore data-testid="color-inspector" role="tooltip" aria-live="polite" style={{ left: inspector.x, top: inspector.y } as CSSProperties} onPointerEnter={() => { if (hideTimer.current) window.clearTimeout(hideTimer.current); }} onPointerLeave={() => setInspector(null)} onFocus={() => { if (hideTimer.current) window.clearTimeout(hideTimer.current); }} onBlur={() => setInspector(null)}>
    <span className="color-inspector-swatch" style={{ backgroundColor: inspector.color }} />
    <code dir="ltr">{inspector.color}</code>
    <button type="button" onClick={(event) => { event.stopPropagation(); void copyValue(inspector.color); }}>{copyState === "copied" ? <Check size={13} /> : copyState === "failed" ? <X size={13} /> : <Copy size={13} />}{copyState === "idle" ? text.copy : copyState === "copied" ? text.copied : text.failed}</button>
  </div>;
}
