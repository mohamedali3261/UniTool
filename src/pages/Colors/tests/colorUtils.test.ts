import assert from "node:assert/strict";
import test from "node:test";
import {
  bestContrastPair,
  contrastRatio,
  generatePalette,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  readableInk,
  relativeLuminance,
} from "../colorUtils";
import { paletteToCss, paletteToJson, paletteToText } from "../exportUtils";
import { BRAND_PRESETS } from "../data";

test("hex normalization accepts shorthand and rejects invalid values", () => {
  assert.equal(normalizeHex("#ddf25c"), "#DDF25C");
  assert.equal(normalizeHex("abc"), "#AABBCC");
  assert.equal(normalizeHex("#123456"), "#123456");
  assert.equal(normalizeHex("not-a-color"), null);
});

test("RGB and HSL conversions preserve representative colors", () => {
  assert.deepEqual(hexToRgb("#24795E"), { r: 36, g: 121, b: 94 });
  assert.equal(hslToHex(120, 100, 50), "#00FF00");
  const hsl = hexToHsl("#24795E");
  assert.ok(hsl.h >= 0 && hsl.h < 360);
  assert.ok(hsl.s >= 0 && hsl.s <= 100);
  assert.ok(hsl.l >= 0 && hsl.l <= 100);
});

test("WCAG contrast follows the 1:1 to 21:1 scale", () => {
  assert.equal(contrastRatio("#000000", "#FFFFFF"), 21);
  assert.equal(contrastRatio("#24795E", "#24795E"), 1);
  assert.ok(relativeLuminance("#000000") === 0);
  assert.ok(relativeLuminance("#FFFFFF") === 1);
  assert.ok(contrastRatio("#777777", "#FFFFFF") > 4.4);
  assert.ok(contrastRatio("#777777", "#FFFFFF") < 4.5);
  assert.equal(readableInk("#000000"), "#FFFFFF");
  assert.equal(readableInk("#FFFFFF"), "#101010");
});

test("compatibility palette helper is deterministic, curated, and honors locked positions", () => {
  const locked = ["#DDF25C", null, null, null, null];
  const palette = generatePalette("#24795E", 5, "analogous", locked);
  assert.equal(palette.length, 5);
  assert.equal(palette[0], "#DDF25C");
  assert.deepEqual(palette, generatePalette("#24795E", 5, "analogous", locked));
  const curated = new Set(BRAND_PRESETS.flatMap((preset) => preset.colors));
  for (const color of palette) assert.ok(color === "#DDF25C" || curated.has(color));
  for (const mode of ["balanced", "complementary", "monochrome", "pastel", "bold"] as const) {
    assert.equal(generatePalette("#ddf25c", 6, mode).length, 6);
  }
});

test("best contrast pair and export formats use the supplied palette", () => {
  const colors = ["#101010", "#F5F7F4", "#24795E"];
  const pair = bestContrastPair(colors);
  assert.equal(pair.ratio, contrastRatio(pair.fg, pair.bg));
  assert.ok(pair.ratio >= 15);
  assert.equal(paletteToText(colors), colors.join("\n"));
  assert.match(paletteToCss(colors), /--palette-1: #101010;/);
  assert.deepEqual(JSON.parse(paletteToJson(colors)).palette, colors);
});
