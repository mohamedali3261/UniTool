import { readableInk, relativeLuminance } from "./colorUtils";

export type WebsiteMode = "light" | "dark";

export interface WebsiteTheme {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  onPrimary: string;
  onSurface: string;
}

/** Chooses readable semantic colors while keeping the palette's character. */
export function getWebsiteTheme(colors: string[], mode: WebsiteMode): WebsiteTheme {
  const palette = Array.from(new Set(colors));
  const sorted = [...palette].sort((a, b) => relativeLuminance(a) - relativeLuminance(b));
  const primary = palette[0] || "#24795E";
  const secondary = palette[1] || primary;
  const background = mode === "light"
    ? sorted[sorted.length - 1] || "#F5F7F4"
    : sorted[0] || "#101010";
  const candidates = sorted.filter((color) => color !== background);
  const surface = mode === "light"
    ? candidates.find((color) => relativeLuminance(color) >= 0.35) || background
    : candidates.find((color) => relativeLuminance(color) > relativeLuminance(background)) || background;
  return {
    primary,
    secondary,
    background,
    surface,
    text: readableInk(background),
    onPrimary: readableInk(primary),
    onSurface: readableInk(surface),
  };
}

export function websiteTokensCss(colors: string[]): string {
  const light = getWebsiteTheme(colors, "light");
  const dark = getWebsiteTheme(colors, "dark");
  const block = (theme: WebsiteTheme, selector: string) => `${selector} {\n` +
    `  --color-primary: ${theme.primary};\n` +
    `  --color-secondary: ${theme.secondary};\n` +
    `  --color-background: ${theme.background};\n` +
    `  --color-surface: ${theme.surface};\n` +
    `  --color-text: ${theme.text};\n` +
    `  --color-on-primary: ${theme.onPrimary};\n` +
    `  --color-on-surface: ${theme.onSurface};\n` +
    `}\n`;
  return `${block(light, ":root")}\n${block(dark, '[data-theme="dark"]')}`;
}

export function tailwindConfig(colors: string[]): string {
  const theme = getWebsiteTheme(colors, "light");
  return `/** @type {import('tailwindcss').Config} */\nexport default {\n  theme: {\n    extend: {\n      colors: {\n        primary: '${theme.primary}',\n        secondary: '${theme.secondary}',\n        background: '${theme.background}',\n        surface: '${theme.surface}',\n        ink: '${theme.text}',\n      },\n    },\n  },\n};\n`;
}
