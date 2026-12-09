export type LabelPosition = "above" | "below";

export type QRLabelOptions = {
  text?: string;
  position?: LabelPosition;
  bold?: boolean;
  fontSize?: number;
  color?: string;
  background?: string;
};

export type QRLabelLayout = {
  text: string;
  lines: string[];
  position: LabelPosition;
  bold: boolean;
  fontSize: number;
  lineHeight: number;
  bandHeight: number;
  topBand: number;
  bottomBand: number;
  outerPad: number;
  innerGap: number;
  paddingX: number;
  color: string;
  background: string;
  fontFamily: string;
};

export const QR_LABEL_FONT_FAMILY =
  '"Cairo", "Inter", system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif';

const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const MAX_LABEL_LINES = 6;

export function safeHexColor(value: string | undefined, fallback: string): string {
  if (value && HEX_COLOR_RE.test(value.trim())) return value.trim();
  return fallback;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function isArabicText(text: string): boolean {
  return ARABIC_CHAR_RE.test(text);
}

function estimateTextWidth(text: string, fontSize: number, bold: boolean): number {
  const weightScale = bold ? 1.06 : 1;
  let total = 0;
  for (const ch of text) {
    if (ch === " ") total += fontSize * 0.3;
    else if (/[.,:;!|'`ilI1]/.test(ch)) total += fontSize * 0.34;
    else if (ARABIC_CHAR_RE.test(ch)) total += fontSize * 0.56;
    else if (/[A-ZWM]/.test(ch)) total += fontSize * 0.72;
    else total += fontSize * 0.58;
  }
  return total * weightScale;
}

function createTextMeasurer(fontSpec: string): (text: string) => number {
  if (typeof document !== "undefined") {
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("2d");
    if (ctx) {
      ctx.font = fontSpec;
      return (text: string) => ctx.measureText(text).width;
    }
  }
  const match = /(\d+(?:\.\d+)?)px/.exec(fontSpec);
  const size = match ? Number(match[1]) : 18;
  const bold = fontSpec.startsWith("bold ");
  return (text: string) => estimateTextWidth(text, size, bold);
}

function splitLongToken(
  token: string,
  maxWidth: number,
  measure: (text: string) => number,
): string[] {
  const parts: string[] = [];
  let current = "";
  for (const ch of Array.from(token)) {
    const candidate = current + ch;
    if (current && measure(candidate) > maxWidth) {
      parts.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current) parts.push(current);
  return parts;
}

export function wrapLabelLines(
  rawText: string,
  maxWidth: number,
  fontSize: number,
  bold: boolean,
): string[] {
  const normalized = rawText.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];
  const fontSpec = `${bold ? "bold" : "normal"} ${fontSize}px ${QR_LABEL_FONT_FAMILY}`;
  const measure = createTextMeasurer(fontSpec);
  const paragraphs = normalized.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmedPara = para.trim();
    if (!trimmedPara) {
      if (lines.length > 0 && lines.length < MAX_LABEL_LINES) {
        lines.push("");
      }
      continue;
    }
    const words = trimmedPara.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) {
        lines.push(current);
        current = "";
        if (lines.length >= MAX_LABEL_LINES) break;
      }
      if (measure(word) <= maxWidth) {
        current = word;
      } else {
        const chunks = splitLongToken(word, maxWidth, measure);
        for (let i = 0; i < chunks.length; i++) {
          if (i < chunks.length - 1) {
            lines.push(chunks[i]);
            if (lines.length >= MAX_LABEL_LINES) break;
          } else {
            current = chunks[i];
          }
        }
      }
      if (lines.length >= MAX_LABEL_LINES) break;
    }
    if (current && lines.length < MAX_LABEL_LINES) {
      lines.push(current);
    }
    if (lines.length >= MAX_LABEL_LINES) break;
  }

  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines;
}

export function computeLabelLayout(
  qrWidth: number,
  options: QRLabelOptions = {},
): QRLabelLayout {
  const rawText = options.text ?? "";
  const position: LabelPosition =
    options.position === "above" ? "above" : "below";
  const bold = options.bold !== false;
  const baseFontSize = Math.max(12, Math.min(32, options.fontSize ?? 18));
  const scaledFontSize = Math.max(
    10,
    Math.round(baseFontSize * (qrWidth / 256)),
  );
  const paddingX = Math.max(10, Math.round(qrWidth * 0.06));
  const maxWidth = Math.max(40, qrWidth - paddingX * 2);
  const lines = wrapLabelLines(rawText, maxWidth, scaledFontSize, bold);
  const color = safeHexColor(options.color, "#000000");
  const background = safeHexColor(options.background, "#ffffff");

  if (!lines.length) {
    return {
      text: "",
      lines: [],
      position,
      bold,
      fontSize: scaledFontSize,
      lineHeight: 0,
      bandHeight: 0,
      topBand: 0,
      bottomBand: 0,
      outerPad: 0,
      innerGap: 0,
      paddingX,
      color,
      background,
      fontFamily: QR_LABEL_FONT_FAMILY,
    };
  }

  const lineHeight = Math.round(scaledFontSize * 1.32);
  const outerPad = Math.max(8, Math.round(scaledFontSize * 0.45));
  const innerGap = Math.max(4, Math.round(scaledFontSize * 0.25));
  const bandHeight = lines.length * lineHeight + outerPad + innerGap;

  return {
    text: rawText.trim(),
    lines,
    position,
    bold,
    fontSize: scaledFontSize,
    lineHeight,
    bandHeight,
    topBand: position === "above" ? bandHeight : 0,
    bottomBand: position === "below" ? bandHeight : 0,
    outerPad,
    innerGap,
    paddingX,
    color,
    background,
    fontFamily: QR_LABEL_FONT_FAMILY,
  };
}

export function drawLabel(
  canvas: HTMLCanvasElement,
  options: QRLabelOptions = {},
): QRLabelLayout {
  const layout = computeLabelLayout(canvas.width, options);
  if (!layout.lines.length) return layout;

  const original = document.createElement("canvas");
  original.width = canvas.width;
  original.height = canvas.height;
  original.getContext("2d")!.drawImage(canvas, 0, 0);

  const prevHeight = canvas.height;
  canvas.height = prevHeight + layout.bandHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("CANVAS");

  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const contentOffsetY = layout.position === "above" ? layout.bandHeight : 0;
  ctx.drawImage(original, 0, contentOffsetY);

  const startY =
    layout.position === "above"
      ? layout.outerPad + layout.lineHeight / 2
      : prevHeight + layout.innerGap + layout.lineHeight / 2;

  ctx.font = `${layout.bold ? "bold" : "normal"} ${layout.fontSize}px ${layout.fontFamily}`;
  ctx.fillStyle = layout.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const centerX = canvas.width / 2;
  layout.lines.forEach((line, idx) => {
    if (!line) return;
    ctx.direction = isArabicText(line) ? "rtl" : "ltr";
    ctx.fillText(line, centerX, startY + idx * layout.lineHeight);
  });
  ctx.direction = "inherit";

  return layout;
}

export function buildLabelSvg(
  width: number,
  contentHeight: number,
  layout: QRLabelLayout,
): string {
  if (!layout.lines.length) return "";
  const bandY = layout.position === "above" ? 0 : contentHeight;
  const startY =
    layout.position === "above"
      ? layout.outerPad + layout.lineHeight / 2
      : contentHeight + layout.innerGap + layout.lineHeight / 2;
  const centerX = width / 2;
  const fontWeight = layout.bold ? "700" : "400";
  const fontFamily = escapeXml(layout.fontFamily);

  const texts = layout.lines
    .map((line, idx) => {
      if (!line) return "";
      const y = +(startY + idx * layout.lineHeight).toFixed(2);
      const dir = isArabicText(line) ? "rtl" : "ltr";
      return `<text x="${centerX}" y="${y}" text-anchor="middle" dominant-baseline="central" direction="${dir}" unicode-bidi="plaintext" font-family="${fontFamily}" font-size="${layout.fontSize}" font-weight="${fontWeight}" fill="${layout.color}">${escapeXml(line)}</text>`;
    })
    .join("");

  return `<g data-qr-label="true"><rect x="0" y="${bandY}" width="${width}" height="${layout.bandHeight}" fill="${layout.background}"/>${texts}</g>`;
}
