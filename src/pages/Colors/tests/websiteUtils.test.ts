import assert from "node:assert/strict";
import test from "node:test";
import { contrastRatio } from "../colorUtils";
import { getWebsiteTheme, tailwindConfig, websiteTokensCss } from "../websiteUtils";

const palette = ["#24795E", "#438C6F", "#F5F7F4", "#243D31", "#D1D5DB"];

test("website themes keep foreground and background readable in both modes", () => {
  for (const mode of ["light", "dark"] as const) {
    const theme = getWebsiteTheme(palette, mode);
    assert.ok(contrastRatio(theme.text, theme.background) >= 4.5);
    assert.ok(contrastRatio(theme.onPrimary, theme.primary) >= 4.5);
    assert.ok(contrastRatio(theme.onSurface, theme.surface) >= 4.5);
  }
});

test("semantic tokens include light and dark website variables", () => {
  const css = websiteTokensCss(palette);
  assert.match(css, /:root/);
  assert.match(css, /\[data-theme="dark"\]/);
  assert.match(css, /--color-primary:/);
  assert.match(css, /--color-background:/);
  assert.match(css, /--color-on-surface:/);
});

test("Tailwind config uses the current palette", () => {
  const config = tailwindConfig(palette);
  assert.match(config, /primary: '#24795E'/);
  assert.match(config, /secondary: '#438C6F'/);
  assert.match(config, /background:/);
  assert.match(config, /ink:/);
});
