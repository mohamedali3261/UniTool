import { test, expect } from "@playwright/test";
import fs from "node:fs/promises";
import JSZip from "jszip";
const base = process.env.DESIGN_QA_URL || "http://localhost:3000";
test.use({
  viewport: { width: 1440, height: 1000 },
  launchOptions: {
    executablePath: process.env.STUDIO_CHROMIUM_PATH,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  },
});
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("dc-qa-init")) {
      localStorage.setItem("unitool-lang", "ar");
      sessionStorage.setItem("dc-qa-init", "1");
    }
  });
  await page.goto(base + "/designcraft.html#packaging");
  await expect(page.getByTestId("luxury-packaging")).toBeVisible();
});
test("eight luxury constructions render and open with independent structure and no WebGL errors", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /shader|WebGLProgram/.test(m.text()))
      errors.push(m.text());
  });
  await expect(page.locator("[data-luxury-preset]")).toHaveCount(8);
  await page
    .getByRole("button", { name: "تصميم سداسي بغطاء منفصل", exact: true })
    .click();
  const shape = page.getByLabel("شكل العلبة", { exact: true });
  for (const kind of [
    "hex",
    "book",
    "tube",
    "doors",
    "drawer",
    "display",
    "wood",
    "perfume-wrap",
  ]) {
    await shape.selectOption(kind);
    await page.getByLabel("نسبة فتح العلبة", { exact: true }).fill("100");
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("unitool.luxury-box.v1") || "{}")
              .kind,
        ),
      )
      .toBe(kind);
    await expect(page.locator(".lx-preview canvas")).toBeVisible();
    await page.locator(".lx-preview canvas").screenshot();
    await page.getByLabel("نسبة تفكيك العلبة", { exact: true }).fill("100");
    await page.locator(".lx-preview canvas").screenshot();
    await page
      .getByRole("button", { name: "إعادة التجميع", exact: true })
      .click();
    await expect(
      page.getByLabel("نسبة تفكيك العلبة", { exact: true }),
    ).toHaveValue("0");
    await page.getByLabel("نسبة فتح العلبة", { exact: true }).fill("0");
  }
  expect(errors).toEqual([]);
});
test("face branding, logo upload, dimensions, materials and editable JSON roundtrip", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "تصميم علبة مغناطيسية كتاب", exact: true })
    .click();
  await page
    .getByLabel("اسم الشركة على العلبة", { exact: true })
    .fill("CAIRO PERFUME");
  await page.getByLabel("width", { exact: true }).fill("140");
  await page.getByLabel("Pattern", { exact: true }).selectOption("botanical");
  await page
    .getByLabel("Bottle insert", { exact: true })
    .selectOption("triple");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    c.getContext("2d")!.fillRect(4, 4, 24, 24);
    return c.toDataURL().split(",")[1];
  });
  await page.getByLabel("Logo file", { exact: true }).setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("unitool.luxury-box.v1") || "{}")
            .faces?.front?.logo,
      ),
    )
    .toMatch(/^data:image\/png/);
  await page.getByRole("button", { name: "الغطاء", exact: true }).click();
  await page
    .getByLabel("اسم الشركة على العلبة", { exact: true })
    .fill("LID SIGNATURE");
  await page.getByRole("button", { name: "الواجهة", exact: true }).click();
  await expect(
    page.getByLabel("اسم الشركة على العلبة", { exact: true }),
  ).toHaveValue("CAIRO PERFUME");
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تنزيل مشروع قابل للتعديل", exact: true })
    .click();
  const data = JSON.parse(
    await fs.readFile((await (await download).path())!, "utf8"),
  );
  expect(data.width).toBe(140);
  expect(data.faces.lid.brand).toBe("LID SIGNATURE");
  data.faces.front.brand = "IMPORTED BRAND";
  await page.getByLabel("Luxury project file", { exact: true }).setInputFiles({
    name: "box.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(
    page.getByLabel("اسم الشركة على العلبة", { exact: true }),
  ).toHaveValue("IMPORTED BRAND");
  await page
    .getByRole("button", { name: "إغلاق مصمم العلب", exact: true })
    .click();
  await page
    .getByRole("button", { name: "تصميم علبة مغناطيسية كتاب", exact: true })
    .click();
  await expect(
    page.getByLabel("اسم الشركة على العلبة", { exact: true }),
  ).toHaveValue("IMPORTED BRAND");
});
test("PNG scene is 2048 square and ZIP includes seven faces and editable specification", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page
    .getByRole("button", { name: "تصميم أسطوانة بغطاء", exact: true })
    .click();
  await page.locator(".lx-preview canvas").screenshot();
  let download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "صورة 3D — 2048px", exact: true })
    .click();
  const png = await fs.readFile((await (await download).path())!);
  expect(png.readUInt32BE(16)).toBe(2048);
  expect(png.readUInt32BE(20)).toBe(2048);
  download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تنزيل أوجه التصميم ZIP", exact: true })
    .click();
  const zip = await JSZip.loadAsync(
    await fs.readFile((await (await download).path())!),
  );
  for (const face of [
    "front",
    "lid",
    "side",
    "inside",
    "back",
    "bottom",
    "left",
  ])
    expect(zip.file(face + "-artwork.png")).toBeTruthy();
  expect(JSON.parse(await zip.file("project.json")!.async("string")).kind).toBe(
    "tube",
  );
  expect(await zip.file("README.txt")!.async("string")).toContain(
    "not production dielines",
  );
});
test("invalid project reports an error without destroying current artwork and Escape restores focus", async ({
  page,
}) => {
  const opener = page.getByRole("button", {
    name: "تصميم درج بسحّاب",
    exact: true,
  });
  await opener.click();
  await page
    .getByLabel("اسم الشركة على العلبة", { exact: true })
    .fill("KEEP ME");
  await page.getByLabel("Luxury project file", { exact: true }).setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":1,"kind":"drawer","width":0}'),
  });
  await expect(page.locator(".lx-studio [role=alert]")).toBeVisible();
  await expect(
    page.getByLabel("اسم الشركة على العلبة", { exact: true }),
  ).toHaveValue("KEEP ME");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "مصمم علب العطور الفاخرة", exact: true }),
  ).toHaveCount(0);
  await expect(opener).toBeFocused();
});
test("selected face opens as editable native graphic project", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "تصميم صندوق خشبي مفصلي", exact: true })
    .click();
  await page
    .getByLabel("اسم الشركة على العلبة", { exact: true })
    .fill("EDITABLE BRAND");
  await page
    .getByRole("button", {
      name: "فتح هذا الوجه في مصمم الجرافيك",
      exact: true,
    })
    .click();
  await expect(page.locator(".lx-studio")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#editor");
  await expect(page.locator("canvas.upper-canvas")).toBeVisible();
});
test("luxury designer mobile fits viewport and controls remain reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", {
      name: "تصميم علبة عطر بغلاف ولسان مثلث",
      exact: true,
    })
    .click();
  await expect(
    page.getByLabel("اسم الشركة على العلبة", { exact: true }),
  ).toBeAttached({ timeout: 25000 });
  expect(
    await page
      .locator(".lx-studio")
      .evaluate((e) => e.scrollWidth <= e.clientWidth + 2),
  ).toBeTruthy();
  await page
    .getByLabel("اسم الشركة على العلبة", { exact: true })
    .fill("MOBILE BRAND");
  await page
    .getByRole("button", { name: "إغلاق مصمم العلب", exact: true })
    .click();
  await expect(page.locator(".lx-studio")).toHaveCount(0);
});

test("single perfume-wrap card in gifts retains palette and resume controls", async ({
  page,
}) => {
  const ready = page.getByTestId("luxury-packaging");
  await expect(
    ready.getByRole("heading", { name: /العطور · أغلفة وبطانات/ }),
  ).toHaveCount(0);
  await expect(
    ready.locator('[data-luxury-preset="perfume-wrap"]'),
  ).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "تصميم علبة جناحين", exact: true }),
  ).toHaveCount(0);
  await ready
    .getByRole("button", {
      name: "تصميم علبة عطر بغلاف ولسان مثلث",
      exact: true,
    })
    .click();
  await expect(page.getByLabel("شكل العلبة", { exact: true })).toHaveValue(
    "perfume-wrap",
    { timeout: 25000 },
  );
  await expect(page.getByLabel("Pattern", { exact: true })).toHaveValue(
    "botanical",
  );
  await expect(page.getByLabel("lining", { exact: true })).toHaveValue(
    "#e4dfb9",
  );
  await expect(page.getByLabel("width", { exact: true })).toHaveValue("105");
  await expect(
    page.getByLabel("إظهار زجاجة توضيحية", { exact: true }),
  ).toBeChecked();
  await page
    .getByLabel("اسم الشركة على العلبة", { exact: true })
    .fill("MY PERFUME");
  await page
    .getByRole("button", { name: "إغلاق مصمم العلب", exact: true })
    .click();
  await page
    .getByRole("button", { name: "متابعة آخر تصميم عطر محفوظ", exact: true })
    .click();
  await expect(
    page.getByLabel("اسم الشركة على العلبة", { exact: true }),
  ).toHaveValue("MY PERFUME");
  await page
    .getByRole("button", { name: "إغلاق مصمم العلب", exact: true })
    .click();
  await ready
    .getByRole("button", {
      name: "تصميم علبة عطر بغلاف ولسان مثلث",
      exact: true,
    })
    .click();
  await page.getByLabel("Box palette", { exact: true }).selectOption("emerald");
  await expect(page.getByLabel("color", { exact: true })).toHaveValue(
    "#203f36",
  );
  await expect(page.getByLabel("Pattern", { exact: true })).toHaveValue(
    "lattice",
  );
  await expect(
    page.getByLabel("اسم الشركة على العلبة", { exact: true }),
  ).toHaveValue("YOUR BRAND");
  await page.getByLabel("نسبة فتح العلبة", { exact: true }).fill("100");
  await page.locator(".lx-preview canvas").screenshot();
});

test("integrated catalog filters all new cards and removes standalone sections", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { name: "قوالب عطور جاهزة", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "علب العطور والهدايا الفاخرة",
      exact: true,
    }),
  ).toHaveCount(0);
  const filters = page.getByRole("group", { name: "فئة القوالب", exact: true });
  await expect(
    filters.getByRole("button", { name: "العطور", exact: true }),
  ).toHaveCount(0);
  await filters
    .getByRole("button", { name: "الهدايا الفاخرة", exact: true })
    .click();
  await expect(page.locator("[data-luxury-preset]")).toHaveCount(8);
  await page
    .getByRole("searchbox", { name: "بحث في قوالب العلب" })
    .fill("سداسي");
  await expect(page.locator("[data-luxury-preset]")).toHaveCount(1);
  await expect(
    page.locator("[data-luxury-preset] .packaging-template-preview"),
  ).toBeVisible();
});

test("card is a real model render and animates on hover, respecting reduced motion", async ({
  page,
}) => {
  const card = page.locator('[data-luxury-preset="perfume-wrap"]');
  const canvas = card.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 30000,
  });
  await page.mouse.move(0, 0);
  const before = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await card.locator("button").hover();
  await expect
    .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL()))
    .not.toBe(before);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const still = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.waitForTimeout(250);
  expect(await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())).toBe(
    still,
  );
});
test("rear full-face fills, layers, other faces and saved JSON persist independently", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "تصميم علبة مغناطيسية كتاب", exact: true })
    .click();
  await page.getByRole("button", { name: "الظهر", exact: true }).click();
  await page
    .getByLabel("Face fill mode", { exact: true })
    .selectOption("solid");
  await page.getByLabel("Face first color", { exact: true }).fill("#ff0000");
  await page
    .getByLabel("Face fill mode", { exact: true })
    .selectOption("gradient");
  await page.getByLabel("Face second color", { exact: true }).fill("#0000ff");
  await page.getByLabel("Face gradient angle", { exact: true }).fill("45");
  await page.getByRole("button", { name: "إضافة نص", exact: true }).click();
  await page.getByLabel("Layer text", { exact: true }).fill("BACK CUSTOM TEXT");
  await page.getByLabel("Layer rotation", { exact: true }).fill("25");
  await page.getByRole("button", { name: "إضافة مستطيل", exact: true }).click();
  await page.getByLabel("Layer opacity", { exact: true }).fill("35");
  await page.getByRole("button", { name: "القاعدة", exact: true }).click();
  await expect(page.getByLabel("Face fill mode", { exact: true })).toHaveValue(
    "default",
  );
  await page.getByRole("button", { name: "الظهر", exact: true }).click();
  await expect(page.getByLabel("Face fill mode", { exact: true })).toHaveValue(
    "gradient",
  );
  await page
    .getByRole("button", { name: "إغلاق مصمم العلب", exact: true })
    .click();
  await page
    .getByRole("button", { name: "تصميم علبة مغناطيسية كتاب", exact: true })
    .click();
  await page.getByRole("button", { name: "الظهر", exact: true }).click();
  await expect(
    page.getByLabel("Face gradient angle", { exact: true }),
  ).toHaveValue("45");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("unitool.luxury-box.v1") || "{}")
            .faces?.back?.layers?.length,
      ),
    )
    .toBe(2);
});
