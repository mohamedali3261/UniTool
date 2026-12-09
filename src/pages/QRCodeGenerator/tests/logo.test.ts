import { test } from "node:test";
import assert from "node:assert/strict";
import { logoBox, qrSvg, alphaBounds } from "../logo";
test("logo remains centered and clamped and has no extra backing or padding", () => {
  for (const percent of [0, 10, 16, 20, 100]) {
    const b = logoBox(256, 256, percent);
    assert.equal(b.x + b.size / 2, 128);
    assert.equal(b.y + b.size / 2, 128);
    assert.ok(b.size >= 25.6 && b.size <= 76.8);
    assert.equal(b.padding, 0);
  }
});
test("SVG includes embedded logo and correctly sized credit area, retaining vector QR paths", async () => {
  const src = "data:image/png;base64,AA==",
    svg = await qrSvg(
      "https://example.com",
      256,
      "#000000",
      "#ffffff",
      { src, name: "test" },
      16,
    );
  assert.ok(svg.includes('viewBox="0 0 288 311"'));
  assert.ok(svg.includes("<path"));
  assert.ok(svg.includes(`<image `));
  assert.ok(svg.includes(`href="${src}"`));
  assert.ok(svg.includes('preserveAspectRatio="xMidYMid meet"'));
  assert.ok(
    !(await qrSvg("test", 256, "#000000", "#ffffff", null, 16)).includes(
      "<image",
    ),
  );
});

test("transparent margins are cropped without erasing opaque white artwork", () => {
  const d = new Uint8ClampedArray(10 * 8 * 4);
  d[(2 * 10 + 3) * 4 + 3] = 255;
  d[(5 * 10 + 7) * 4 + 3] = 1;
  assert.deepEqual(alphaBounds(d, 10, 8), { x: 3, y: 2, width: 5, height: 4 });
  assert.equal(alphaBounds(new Uint8ClampedArray(16), 2, 2), null);
  d.fill(255);
  assert.deepEqual(alphaBounds(d, 10, 8), { x: 0, y: 0, width: 10, height: 8 });
});
test("above and below layouts reserve space without shrinking or covering the QR", async () => {
  const { logoLayout } = await import("../logo");
  for (const size of [128, 256, 512])
    for (const percent of [10, 16, 30]) {
      const above = logoLayout(size, percent, "above"),
        below = logoLayout(size, percent, "below");
      assert.ok(above.y + above.size < above.qrY);
      assert.equal(below.qrY, 0);
      assert.ok(below.y > size);
      assert.ok(below.y + below.size <= below.height);
      assert.equal(above.height, below.height);
      assert.equal(above.width, size);
      assert.equal(above.x + above.size / 2, size / 2);
    }
});
test("SVG applies optional background and outside positioning to both geometry and page height", async () => {
  const { logoLayout } = await import("../logo");
  const logo = { src: "data:image/png;base64,AA==", name: "logo" };
  for (const position of ["above", "center", "below"] as const) {
    const layout = logoLayout(256, 16, position);
    const svg = await qrSvg("test", 256, "#000000", "#ffffff", logo, 16, {
      position,
      background: "#ffcc00",
    });
    assert.ok(svg.includes(`height="${layout.height + 55}"`));
    assert.ok(svg.includes('fill="#ffcc00"'));
    assert.ok(svg.includes(`<image x="${layout.x}" y="${layout.y}"`));
  }
});

test("bold QR label layout and SVG rendering support above/below, Arabic RTL, wrapping, and XML safety", async () => {
  const { computeLabelLayout, escapeXml, isArabicText } = await import(
    "../label"
  );

  // Empty or whitespace-only labels reserve zero height and emit identical SVG.
  const empty = computeLabelLayout(256, { text: "   " });
  assert.equal(empty.bandHeight, 0);
  assert.equal(empty.lines.length, 0);
  const plainSvg = await qrSvg("https://unitool.test", 256, "#000000", "#ffffff", null, 16);
  const emptySvg = await qrSvg("https://unitool.test", 256, "#000000", "#ffffff", null, 16, {
    label: { text: "   ", position: "above", bold: true },
  });
  assert.equal(emptySvg, plainSvg);

  // Bold by default, supports above & below placement and shifts QR cleanly.
  const below = computeLabelLayout(256, { text: "Scan Me", position: "below" });
  const above = computeLabelLayout(256, { text: "Scan Me", position: "above" });
  assert.equal(below.bold, true);
  assert.equal(below.topBand, 0);
  assert.ok(below.bottomBand > 0);
  assert.equal(above.topBand, above.bandHeight);
  assert.equal(above.bottomBand, 0);
  assert.equal(above.bandHeight, below.bandHeight);

  const aboveSvg = await qrSvg("https://unitool.test", 256, "#000000", "#ffffff", null, 16, {
    label: { text: "Scan & <Go>!", position: "above", bold: true, color: "#112233", background: "#fef9c3" },
  });
  assert.ok(aboveSvg.includes('font-weight="700"'));
  assert.ok(aboveSvg.includes('fill="#112233"'));
  assert.ok(aboveSvg.includes('fill="#fef9c3"'));
  assert.ok(aboveSvg.includes(escapeXml("Scan & <Go>!")));
  assert.ok(!aboveSvg.includes("<Go>"));
  assert.ok(aboveSvg.includes(`y="${above.topBand}"`));
  assert.ok(aboveSvg.includes(`height="${256 + above.bandHeight + 55}"`));

  // Non-bold weight and Arabic RTL direction
  assert.equal(isArabicText("امسح الكود!"), true);
  assert.equal(isArabicText("Scan Me"), false);
  const arSvg = await qrSvg("https://unitool.test", 256, "#000000", "#ffffff", null, 16, {
    label: { text: "امسح الكود الآن", position: "below", bold: false },
  });
  assert.ok(arSvg.includes('font-weight="400"'));
  assert.ok(arSvg.includes('direction="rtl"'));

  // Long text wraps safely into multiple lines
  const wrapped = computeLabelLayout(256, {
    text: "This is a much longer promotional caption that should wrap cleanly across lines",
    fontSize: 24,
  });
  assert.ok(wrapped.lines.length >= 2);
});
