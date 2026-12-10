import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs/promises";
import JSZip from "jszip";
import { saveAndWait, storedProject, storedProjects } from "./helpers/storage";
const base = process.env.DESIGN_QA_URL || "http://localhost:3000";
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("dc-qa-init")) {
      localStorage.setItem("unitool-lang", "ar");
      sessionStorage.setItem("dc-qa-init", "1");
    }
  });
});
function fixture(objects: any[]) {
  return {
    format: "unitool-designcraft",
    version: 1,
    project: {
      title: "Tools QA",
      width: 800,
      height: 600,
      category: "custom",
      canvasData: { background: "#FFFFFF", objects },
    },
  };
}
async function load(page: Page, objects: any[]) {
  await page.goto(base + "/designcraft.html");
  await page.locator('input[aria-label="ملف مشروع المصمم"]').setInputFiles({
    name: "test.unitool.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(fixture(objects))),
  });
  await expect(page.locator("#editor-layout")).toBeVisible();
  await expect(page.locator("canvas.upper-canvas")).toBeVisible();
}
async function saved(page: Page) {
  await saveAndWait(page, true);
  return storedProject(page, "Tools QA");
}
async function exportFile(page: Page, name: RegExp) {
  await page.getByRole('button', { name: 'استيراد / تصدير', exact: true }).click();
  await page
    .getByRole("button", { name: "تصدير", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name }).click();
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تحميل الصورة الآن", exact: true })
    .click();
  return fs.readFile((await (await pending).path())!);
}
test("editable JSON reimports as a new project and rejects unsafe resources", async ({
  page,
}) => {
  await load(page, [
    {
      type: "textbox",
      text: "Editable Arabic عربي",
      left: 100,
      top: 100,
      width: 250,
      fontSize: 32,
      fontFamily: "Arial",
      fill: "#123456",
    },
  ]);
  const project = JSON.parse(
    (await exportFile(page, /^مشروع قابل للتعديل/)).toString(),
  );
  expect(project.project.canvasData.objects[0].text).toBe(
    "Editable Arabic عربي",
  );
  await page.keyboard.press("Escape");
  await page.locator('input[aria-label="ملف مشروع المصمم"]').setInputFiles({
    name: "roundtrip.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect
    .poll(() =>
      storedProjects(page).then((projects) =>
        projects.filter((p: any) => p.title === "Tools QA").length,
      ),
    )
    .toBe(2);
  await page.locator('input[aria-label="ملف مشروع المصمم"]').setInputFiles({
    name: "unsafe.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify(
        fixture([{ type: "image", src: "https://example.com/x.png" }]),
      ),
    ),
  });
  await expect(page.getByRole("alert")).toContainText("تعذر الاستيراد");
});
test("dragging snaps physical edges/centers and never saves guide lines as artwork", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    {
      type: "rect",
      left: 100,
      top: 100,
      width: 100,
      height: 50,
      fill: "#ff0000",
      strokeWidth: 0,
    },
    {
      type: "rect",
      left: 300,
      top: 180,
      width: 100,
      height: 50,
      fill: "#0000ff",
      strokeWidth: 0,
    },
  ]);
  const canvas = page.locator("canvas.upper-canvas");
  await expect
    .poll(async () => (await canvas.boundingBox())!.width)
    .toBe(720); // Wait for the initial 90% auto-fit before mapping design coordinates.
  let b = (await canvas.boundingBox())!;
  const z = b.width / 800;
  // A completed click arms the object; a first drag intentionally pans now.
  await page.mouse.click(b.x + 350 * z, b.y + 205 * z);
  b = (await canvas.boundingBox())!;
  await page.evaluate(() => {
    (window as any).rulerTextCalls = 0;
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(...args: Parameters<typeof original>) {
      if (this.canvas.classList.contains('upper-canvas')) (window as any).rulerTextCalls++;
      return original.apply(this, args);
    };
  });
  await page.mouse.move(b.x + 350 * z, b.y + 205 * z);
  await page.mouse.down();
  await page.mouse.move(b.x + 350 * z, b.y + 127 * z, { steps: 15 });
  await page.mouse.up();
  const project = await saved(page);
  expect(project.canvasData.objects.length).toBe(2);
  expect(Math.abs(project.canvasData.objects[1].top - 100)).toBeLessThan(1);
  expect(JSON.stringify(project.canvasData)).not.toContain("#f472b6");
  expect(await page.evaluate(() => (window as any).rulerTextCalls)).toBe(0);
});
test("clearing styled text and retyping starts an ordinary text run", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    {
      type: "textbox",
      text: "Fancy",
      left: 200,
      top: 200,
      width: 250,
      fontSize: 32,
      fontWeight: 700,
      fontStyle: "italic",
      fontFamily: "Arial",
      fill: "#ff0000",
      stroke: "#333333",
      strokeWidth: 2,
      underline: true,
      shadow: { color: "#ff0000", blur: 5, offsetX: 2, offsetY: 2 },
      styles: { 0: { 0: { fill: "#00ff00" } } },
    },
  ]);
  const canvas = page.locator("canvas.upper-canvas");
  await expect
    .poll(async () => (await canvas.boundingBox())!.width)
    .toBe(720); // Wait for the initial 90% auto-fit before mapping design coordinates.
  const b = (await canvas.boundingBox())!,
    z = b.width / 800;
  await page.mouse.dblclick(b.x + 230 * z, b.y + 220 * z);
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("Normal");
  await page.mouse.click(b.x + 700 * z, b.y + 500 * z);
  const p = await saved(page),
    text = p.canvasData.objects[0];
  expect(text.text).toBe("Normal");
  expect(text.fontWeight).toBe(400);
  expect(text.fontFamily).toBe("Cairo");
  expect(Object.keys(text.styles)).toEqual([]);
  expect(text.shadow).toBeNull();
  expect(text.strokeWidth).toBe(0);
  expect(text.underline).toBe(false);
});
test("ordinary carton export can hide manufacturing guides without deleting them", async ({
  page,
}) => {
  await page.goto(base + "/designcraft.html");
  await page
    .getByRole("button", { name: "قوالب العلب والمقاسات", exact: true })
    .click();
await page
    .getByRole("button", { name: "قوالب العلب والمقاسات", exact: true })
    .click();
  await page
    .getByRole("button", { name: "إنشاء تصميم جديد بالقالب", exact: true })
    .click();
  await expect(page.locator("#editor-layout")).toBeVisible();
  await page.getByRole('button', { name: 'استيراد / تصدير', exact: true }).click();
  await page
    .getByRole("button", { name: "تصدير", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: /SVG Vector/ }).click();
  const toggle = page.getByRole("checkbox", {
    name: "تضمين خطوط القص والطي",
    exact: true,
  });
  await toggle.uncheck();
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تحميل الصورة الآن", exact: true })
    .click();
  const svg = (await fs.readFile((await (await pending).path())!)).toString();
  expect(svg).not.toContain('id="packaging-');
  await page.getByRole('button', { name: 'استيراد / تصدير', exact: true }).click();
  await page
    .getByRole("button", { name: "تصدير", exact: true })
    .first()
    .click();
  await toggle.check();
  const again = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تحميل الصورة الآن", exact: true })
    .click();
  const withGuides = (
    await fs.readFile((await (await again).path())!)
  ).toString();
  expect(withGuides.length).toBeGreaterThan(svg.length);
});
test("raster sources and image filters survive editable project export", async ({
  page,
}) => {
  await page.goto(base + "/designcraft.html");
  const src = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 20;
    c.height = 10;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#3456ff";
    ctx.fillRect(0, 0, 20, 10);
    return c.toDataURL();
  });
  await load(page, [
    {
      type: "image",
      src,
      width: 20,
      height: 10,
      left: 50,
      top: 60,
      scaleX: 4,
      scaleY: 4,
      filters: [{ type: "Brightness", brightness: 0.15 }],
    },
  ]);
  const project = JSON.parse(
    (await exportFile(page, /^مشروع قابل للتعديل/)).toString(),
  );
  const image = project.project.canvasData.objects[0];
  expect(image.src).toMatch(/^data:image\/png;base64,/);
  expect(image.filters[0].type).toBe("Brightness");
  expect(image.scaleX).toBe(4);
  await page.locator('input[aria-label="ملف مشروع المصمم"]').setInputFiles({
    name: "image-roundtrip.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(page.locator("#editor-layout")).toBeVisible();
  expect((await saved(page)).canvasData.objects[0].filters[0].brightness).toBe(
    0.15,
  );
});
test("hiding carton lines removes their actual raster pixels and project metadata remains editable", async ({
  page,
}) => {
  await page.goto(base + "/designcraft.html");
  await page
    .getByRole("button", { name: "قوالب العلب والمقاسات", exact: true })
    .click();
await page
    .getByRole("button", { name: "قوالب العلب والمقاسات", exact: true })
    .click();
  await page
    .getByRole("button", { name: "إنشاء تصميم جديد بالقالب", exact: true })
    .click();
  await expect(page.locator("#editor-layout")).toBeVisible();
  await page.getByRole('button', { name: 'استيراد / تصدير', exact: true }).click();
  await page
    .getByRole("button", { name: "تصدير", exact: true })
    .first()
    .click();
  const toggle = page.getByRole("checkbox", {
    name: "تضمين خطوط القص والطي",
    exact: true,
  });
  await toggle.uncheck();
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تحميل الصورة الآن", exact: true })
    .click();
  const bytes = await fs.readFile((await (await pending).path())!);
  const colored = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const c = document.createElement("canvas");
    c.width = image.width;
    c.height = image.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const p = ctx.getImageData(0, 0, c.width, c.height).data;
    let colored = 0;
    for (let i = 0; i < p.length; i += 4)
      if (
        p[i + 3] > 128 &&
        Math.max(p[i], p[i + 1], p[i + 2]) -
          Math.min(p[i], p[i + 1], p[i + 2]) >
          10
      )
        colored++;
    return colored;
  }, bytes.toString("base64"));
  expect(colored).toBe(0);
  const project = JSON.parse(
    (await exportFile(page, /^مشروع قابل للتعديل/)).toString(),
  );
  expect(project.project.packaging.size.width).toBe(80);
  expect(
    project.project.canvasData.objects.filter((o: any) =>
      o.id?.startsWith("packaging-"),
    ).length,
  ).toBe(13);
  await page.locator('input[aria-label="ملف مشروع المصمم"]').setInputFiles({
    name: "carton.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(page.locator("#editor-layout")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "تصدير للطباعة", exact: true }),
  ).toBeVisible();
});

test("shapes section offers 60+ patterned backgrounds, compact desktop modal, and portable pattern save", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await load(page, []);
  await page
    .getByRole("button", { name: "الأشكال", exact: true })
    .filter({ visible: true })
    .first()
    .click();

  const patternsSection = page
    .locator('[data-testid="shapes-patterns-section"]')
    .filter({ visible: true })
    .first();
  await expect(patternsSection).toBeVisible();
  const sidebarPatterns = patternsSection.locator("button[data-theme-art]");
  await expect(sidebarPatterns).toHaveCount(60);

  // Verify Fabric upper-canvas uses the unified green SVG arrow cursor too
  const canvasCursor = await page.evaluate(
    () => getComputedStyle(document.querySelector(".upper-canvas")!).cursor,
  );
  expect(canvasCursor).toContain("data:image/svg+xml");

  // Apply a patterned background directly from the Shapes sidebar
  await sidebarPatterns.nth(1).click();

  // Open the Shapes popup modal and verify compact desktop bounds cleanly below navbar
  await page
    .getByRole("button", { name: "فتح مكتبة الأشكال المتقدمة" })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByTestId("shapes-modal-dialog");
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(box.y).toBeGreaterThan(70);
  expect(box.width).toBeLessThanOrEqual(580);
  expect(box.height).toBeLessThanOrEqual(490);

  // Switch to Patterned Backgrounds inside the modal and verify 60 items + apply
  await dialog.getByRole("button", { name: /خلفيات منقوشات/ }).click();
  const modalPatterns = dialog.locator("button[data-theme-art]");
  await expect(modalPatterns).toHaveCount(60);
  await modalPatterns.nth(4).click();
  await expect(dialog).toBeHidden();

  // Export editable JSON project and verify pattern background survives portableProject + parseProjectFile round-trip
  const exported = JSON.parse(
    (await exportFile(page, /^مشروع قابل للتعديل/)).toString(),
  );
  expect(exported.project.canvasData.background?.type).toBe("pattern");
  expect(exported.project.canvasData.background?.source).toMatch(
    /^data:image\/png;base64,/,
  );
  await page.locator('input[aria-label="ملف مشروع المصمم"]').setInputFiles({
    name: "patterned.unitool.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  await expect(page.locator("#editor-layout")).toBeVisible();
});

test("multiline template text selection bounds fit the rendered lines", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, []);
  await page.getByRole("button", { name: "قوالب", exact: true }).first().click();

  const template = page.locator('#dc-sidebar-drawer [data-template-id="quote-neon-dream"]');
  await expect(template).toBeVisible();
  await expect(template.locator('.dc-template-preview-art')).toBeVisible();
  expect(await template.locator('.dc-template-preview-art > .absolute').count()).toBeGreaterThan(0);
  await expect(template.locator('.dc-template-card__description')).toBeVisible();
  await expect(template.locator('.dc-template-card__details')).toContainText('×');
  await template.locator("button.group").click();
  await saveAndWait(page, true);

  const project = await storedProject(page, "Tools QA");
  const quote = project.canvasData.objects.find(
    (object: any) => object.type === "textbox" && object.text === "اصنع واقعًا\nلا يشبه\nغيرك",
  );
  expect(quote).toBeTruthy();
  expect(quote.width).toBeLessThan(440);
});

test("increasing font size refits an older wide textbox around the text", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    {
      type: "textbox",
      text: "NŪRA",
      left: 400,
      top: 200,
      width: 650,
      fontSize: 61,
      fontFamily: "Cairo",
      fontWeight: 700,
      textAlign: "center",
      originX: "center",
      originY: "center",
      fill: "#831843",
      styles: {},
    },
  ]);

  const canvas = page.locator("canvas.upper-canvas");
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBe(720);
  const bounds = (await canvas.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 3);
  await page.locator("#editor-properties-panel").getByRole("button", { name: "120", exact: true }).click();
  await saveAndWait(page, true);

  const project = await storedProject(page, "Tools QA");
  const text = project.canvasData.objects[0];
  expect(text.fontSize).toBe(120);
  expect(text.width).toBeLessThan(500);
});
test("corner scaling tightens an oversized legacy text selection", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    {
      type: "textbox",
      text: "NŪRA",
      left: 400,
      top: 200,
      width: 650,
      fontSize: 61,
      fontFamily: "Cairo",
      fontWeight: 700,
      textAlign: "center",
      originX: "center",
      originY: "center",
      fill: "#831843",
      styles: {},
    },
  ]);

  const canvas = page.locator("canvas.upper-canvas");
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBe(720);
  const bounds = (await canvas.boundingBox())!;
  const zoom = bounds.width / 800;
  await page.mouse.click(bounds.x + 400 * zoom, bounds.y + 200 * zoom);

  // Drag the bottom-right scale handle slightly outward; it should enlarge the
  // letters without preserving the old 650px invisible text column.
  const corner = {
    x: bounds.x + (400 + 650 / 2) * zoom,
    y: bounds.y + (200 + 36) * zoom,
  };
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  await page.mouse.move(corner.x + 40, corner.y + 20, { steps: 8 });
  await page.mouse.up();

  const project = await saved(page);
  expect(project.canvasData.objects[0].width).toBeLessThan(400);
});
test("single-line text stays tight after widening its textbox handle", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    {
      type: "textbox",
      text: "NŪRA",
      left: 400,
      top: 200,
      width: 650,
      fontSize: 61,
      fontFamily: "Cairo",
      fontWeight: 700,
      textAlign: "center",
      originX: "center",
      originY: "center",
      fill: "#831843",
      styles: {},
    },
  ]);

  const canvas = page.locator("canvas.upper-canvas");
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBe(720);
  const bounds = (await canvas.boundingBox())!;
  const zoom = bounds.width / 800;
  await page.mouse.click(bounds.x + 400 * zoom, bounds.y + 200 * zoom);
  const middleRight = { x: bounds.x + (400 + 325) * zoom, y: bounds.y + 200 * zoom };
  await page.mouse.move(middleRight.x, middleRight.y);
  await page.mouse.down();
  await page.mouse.move(middleRight.x + 40, middleRight.y, { steps: 8 });
  await page.mouse.up();

  const project = await saved(page);
  expect(project.canvasData.objects[0].width).toBeLessThan(400);
});

test('selected objects distribute evenly and honor a fixed spacing value', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    { type: 'rect', left: 90, top: 100, width: 40, height: 30, fill: '#ef4444', strokeWidth: 0 },
    { type: 'rect', left: 250, top: 260, width: 60, height: 40, fill: '#22c55e', strokeWidth: 0 },
    { type: 'rect', left: 540, top: 440, width: 50, height: 20, fill: '#3b82f6', strokeWidth: 0 },
  ]);

  const canvas = page.locator('canvas.upper-canvas');
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBe(720);
  const bounds = (await canvas.boundingBox())!;
  const zoom = bounds.width / 800;
  await page.mouse.click(bounds.x + 110 * zoom, bounds.y + 115 * zoom);
  await page.keyboard.down('Shift');
  await page.mouse.click(bounds.x + 280 * zoom, bounds.y + 280 * zoom);
  await page.mouse.click(bounds.x + 565 * zoom, bounds.y + 450 * zoom);
  await page.keyboard.up('Shift');

  const horizontal = page.getByTestId('distribute-horizontal');
  await expect(horizontal).toBeEnabled();
  await horizontal.click();
  let project = await saved(page);
  expect(project.canvasData.objects.map((object: any) => object.left)).toEqual([90, 305, 540]);

  await page.getByTestId('distribution-spacing-input').fill('24');
  await page.getByTestId('distribute-vertical').click();
  project = await saved(page);
  expect(project.canvasData.objects.map((object: any) => object.top)).toEqual([100, 154, 218]);
});

test('template cards show the full artwork preview on desktop and mobile layouts', async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await load(page, []);
    await page.getByRole('button', { name: 'قوالب', exact: true }).filter({ visible: true }).first().click();

    const panel = viewport.width < 768 ? page.locator('#mobile-sidebar-dock') : page.locator('#dc-sidebar-drawer');
    for (const id of ['gp-phone-chat', 'youtube-neon-gaming']) {
      const card = panel.locator(`[data-template-id="${id}"]`);
      await expect(card).toBeVisible();
      await expect(card.locator('.dc-template-card__description')).toBeVisible();
      const stage = (await card.locator('.dc-template-preview-stage').boundingBox())!;
      const art = (await card.locator('[data-theme-art]').boundingBox())!;
      expect(art.x).toBeGreaterThanOrEqual(stage.x - 0.5);
      expect(art.y).toBeGreaterThanOrEqual(stage.y - 0.5);
      expect(art.x + art.width).toBeLessThanOrEqual(stage.x + stage.width + 0.5);
      expect(art.y + art.height).toBeLessThanOrEqual(stage.y + stage.height + 0.5);
    }
  }
});

test('general design tools copy appearance across objects and persist reusable components', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    { type: 'rect', name: 'Source shape', left: 120, top: 120, width: 90, height: 60, fill: '#ef4444', stroke: '#111111', strokeWidth: 2 },
    { type: 'circle', name: 'Target shape', left: 320, top: 120, width: 60, height: 60, fill: '#22c55e', stroke: '#ffffff', strokeWidth: 0 },
  ]);
  const canvas = page.locator('canvas.upper-canvas');
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBe(720);
  let bounds = (await canvas.boundingBox())!;
  let zoom = bounds.width / 800;
  await page.mouse.click(bounds.x + 150 * zoom, bounds.y + 150 * zoom);
  await page.getByRole('button', { name: 'تصميم', exact: true }).click();
  const tools = page.getByTestId('design-tools-tab');
  await expect(tools.getByTestId('copy-object-style')).toBeEnabled();
  await expect(tools.getByTestId('auto-layout-selection')).toBeVisible();
  await expect(tools.getByTestId('set-responsive-constraints')).toBeVisible();
  await expect(tools.getByTestId('save-reusable-component')).toBeVisible();
  await tools.getByTestId('copy-object-style').click();

  bounds = (await canvas.boundingBox())!;
  zoom = bounds.width / 800;
  await page.mouse.click(bounds.x + 350 * zoom, bounds.y + 150 * zoom);
  await page.keyboard.press('Control+Shift+V');
  let project = await saved(page);
  expect(project.canvasData.objects[1].fill).toBe('#ef4444');
  expect(project.canvasData.objects[1].left).toBe(320);
  expect(project.canvasData.objects[1].width).toBe(60);

  await tools.getByLabel('اسم المكون').fill('Reusable badge');
  await tools.getByTestId('save-reusable-component').click();
  const component = await page.evaluate(() => JSON.parse(localStorage.getItem('designcraft_components_v1') || '[]')[0]);
  expect(component.name).toBe('Reusable badge');
  expect(component.objects).toHaveLength(1);
  await tools.getByTestId(`insert-component-${component.id}`).click();
  project = await saved(page);
  expect(project.canvasData.objects).toHaveLength(3);
});

test('selected vector elements export independently in a ZIP archive', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    { type: 'rect', name: 'Red badge', left: 140, top: 130, width: 110, height: 70, fill: '#ef4444', strokeWidth: 0 },
    { type: 'circle', name: 'Blue dot', left: 360, top: 240, width: 70, height: 70, fill: '#3b82f6', strokeWidth: 0 },
  ]);
  const canvas = page.locator('canvas.upper-canvas');
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBe(720);
  const bounds = (await canvas.boundingBox())!;
  const zoom = bounds.width / 800;
  await page.mouse.click(bounds.x + 195 * zoom, bounds.y + 165 * zoom);
  await page.getByRole('button', { name: 'استيراد / تصدير', exact: true }).click();
  await page.getByRole('button', { name: 'تصدير', exact: true }).first().click();
  await expect(page.getByTestId('export-scope-selection')).toContainText('1');
  await page.getByTestId('export-scope-selection').click();
  await page.getByRole('button', { name: /SVG Vector/ }).click();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'تحميل الصورة الآن', exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('Tools-QA-elements.zip');
  const archive = await JSZip.loadAsync(await fs.readFile((await download.path())!));
  const files = Object.keys(archive.files).filter((name) => !archive.files[name].dir);
  expect(files).toHaveLength(1);
  expect(files[0]).toMatch(/Red-badge\.svg$/);
  expect(await archive.file(files[0])!.async('string')).toContain('<svg');
});

test('design-wide color replacement and saved anchors respond to canvas resizing without drift', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await load(page, [
    { type: 'rect', name: 'Responsive card', left: 700, top: 100, width: 50, height: 40, fill: '#ef4444', strokeWidth: 0 },
  ]);
  const canvas = page.locator('canvas.upper-canvas');
  await expect.poll(async () => (await canvas.boundingBox())!.width).toBe(720);
  const bounds = (await canvas.boundingBox())!;
  const zoom = bounds.width / 800;
  await page.mouse.click(bounds.x + 725 * zoom, bounds.y + 120 * zoom);
  await page.getByRole('button', { name: 'تصميم', exact: true }).click();
  const tools = page.getByTestId('design-tools-tab');
  for (const [label, color] of [['اللون الأصلي', '#ef4444'], ['اللون البديل', '#123456']] as const) {
    await tools.getByLabel(label).evaluate((element, nextColor) => {
      const input = element as HTMLInputElement;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, nextColor);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, color);
  }
  await tools.getByTestId('replace-design-color').click();
  await tools.getByLabel('أفقي').selectOption('right');
  await tools.getByLabel('رأسي').selectOption('center');
  await tools.getByTestId('set-responsive-constraints').click();
  await page.locator('#editor-properties-panel').getByLabel('العرض').fill('1000');

  let project = await saved(page);
  expect(project.width).toBe(1000);
  expect(project.canvasData.objects[0].fill).toBe('#123456');
  expect(project.canvasData.objects[0].left).toBe(900);
  expect(project.canvasData.objects[0].responsiveConstraints.x).toBe('right');
  expect(project.canvasData.objects[0].responsiveConstraints.y).toBe('center');

  await page.locator('#editor-properties-panel').getByLabel('العرض').fill('900');
  project = await saved(page);
  expect(project.width).toBe(900);
  expect(project.canvasData.objects[0].left).toBe(800);
});
