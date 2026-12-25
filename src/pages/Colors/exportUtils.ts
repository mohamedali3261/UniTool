export function paletteToCss(colors: string[]): string {
  const variables = colors
    .map((color, index) => `  --palette-${index + 1}: ${color};`)
    .join("\n");
  return `:root {\n${variables}\n}\n`;
}

export function paletteToJson(colors: string[]): string {
  return JSON.stringify({ palette: colors }, null, 2);
}

export function paletteToText(colors: string[]): string {
  return colors.join("\n");
}

export { copyText } from "../../utils/clipboard";

export function downloadText(filename: string, content: string, type = "text/plain"): void {
  const blob = new Blob([content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
