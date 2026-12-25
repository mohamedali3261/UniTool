import assert from "node:assert/strict";
import test from "node:test";
import { BRAND_PRESETS, PRESETS, STORE_PRODUCTS, WEBSITE_TEMPLATES } from "../data";
import { normalizeHex } from "../colorUtils";

test("palette library contains sixteen valid, uniquely named templates", () => {
  assert.equal(PRESETS.length, 16);
  assert.equal(new Set(PRESETS.map((preset) => preset.id)).size, PRESETS.length);
  for (const preset of PRESETS) {
    assert.ok(preset.nameEn.length > 0 && preset.nameAr.length > 0);
    assert.equal(preset.colors.length, 5);
    for (const color of preset.colors) assert.ok(normalizeHex(color));
  }
});

test("popular-site palettes include documented sources and provenance", () => {
  assert.deepEqual(BRAND_PRESETS.map((preset) => preset.id), ["brand-apple", "brand-spotify", "brand-airbnb", "brand-netflix", "brand-stripe", "brand-notion"]);
  for (const preset of BRAND_PRESETS) {
    assert.ok(preset.sourceUrl?.startsWith("https://"));
    assert.ok(preset.sourceLabel?.en && preset.sourceLabel.ar);
    assert.ok(preset.provenance === "official" || preset.provenance === "third-party");
    assert.ok(preset.colors.length >= 3 && preset.colors.length <= 8);
    for (const color of preset.colors) assert.match(color, /^#[0-9A-F]{6}$/);
  }
});

test("website catalog includes editorial layouts and two storefronts", () => {
  const ids = WEBSITE_TEMPLATES.map((template) => template.id);
  assert.deepEqual(ids, ["studio", "agency", "portfolio", "blog", "store", "marketplace"]);
});

test("store catalog includes bilingual products, categories, and prices", () => {
  assert.equal(STORE_PRODUCTS.length, 4);
  for (const product of STORE_PRODUCTS) {
    assert.ok(product.nameEn && product.nameAr);
    assert.ok(product.categoryEn && product.categoryAr);
    assert.match(product.price, /^\$\d+/);
    assert.ok(normalizeHex(product.color));
  }
});
