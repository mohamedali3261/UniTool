import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { WEBSITE_TEMPLATES } from "../../Colors/data";
import { buildPreviewDocument } from "../previewUtils";

const require = createRequire(import.meta.url);
const { JSDOM } = require("jsdom");
const palette = ["#24795E", "#438C6F", "#F5F7F4", "#243D31", "#D1D5DB"];

function documentFor(template: (typeof WEBSITE_TEMPLATES)[number]["id"], lang: "en" | "ar" = "en") {
  return buildPreviewDocument({ palette, template, lang, mode: "light", direction: lang === "ar" ? "rtl" : "ltr" });
}

test("all six website templates produce distinct, syntactically valid documents", () => {
  const documents = WEBSITE_TEMPLATES.map((template) => documentFor(template.id));
  assert.equal(new Set(documents).size, WEBSITE_TEMPLATES.length);
  for (const html of documents) {
    for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(match[1]);
  }
});

test("RTL storefront includes logical layout rules and localized products", () => {
  const html = documentFor("store", "ar");
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /inset-inline-end/);
  assert.match(html, /direction:rtl/);
  assert.match(html, /لمبة لومن/);
});

test("accessibility quick fixes change the generated preview styles", () => {
  const html = buildPreviewDocument({ palette, template: "store", lang: "en", mode: "light", accessibility: { accent: true, targets: true } });
  assert.match(html, /--target:44px/);
  assert.match(html, /--accent:/);
});

test("store quick view, quantities, cart totals, and demo checkout work together", () => {
  const dom = new JSDOM(documentFor("store"), { runScripts: "dangerously", url: "https://unitool.test/preview" });
  const { document } = dom.window;
  const click = (selector: string) => {
    const element = document.querySelector(selector);
    assert.ok(element, selector);
    element.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
  };
  click('[data-action="add"][data-id="lamp"]');
  assert.ok([...document.querySelectorAll("[data-cart-count]")].every((element: { textContent: string }) => element.textContent === "1"));
  assert.equal(document.querySelector("[data-cart-total]").textContent, "$49");
  click('.quick-button[data-id="chair"]');
  click('[data-action="quick-inc"]');
  click('[data-action="quick-inc"]');
  assert.equal(document.querySelector("[data-quick-quantity]").value, "3");
  click('[data-action="quick-add"]');
  assert.equal(document.querySelector("[data-cart-count]").textContent, "4");
  assert.equal(document.querySelector("[data-cart-total]").textContent, "$436");
  click('[data-action="checkout"]');
  assert.equal(document.querySelector("[data-checkout-view]").hidden, false);
  assert.equal(document.querySelector("[data-cart-drawer]").hidden, true);
  document.querySelector("[data-checkout-form]").dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
  assert.equal(document.querySelector("[data-cart-count]").textContent, "0");
  assert.match(document.querySelector("[data-store-status]").textContent, /Demo order placed/);
  dom.window.close();
});
