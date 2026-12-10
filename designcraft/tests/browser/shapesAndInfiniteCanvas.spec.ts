import { test, expect, type Page } from '@playwright/test';
import { saveAndWait, storedProject } from './helpers/storage';

const base = process.env.DESIGN_QA_URL || 'http://localhost:3000';

function projectFile() {
  return {
    name: 'shapes-qa.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      format: 'unitool-designcraft',
      version: 1,
      project: {
        title: 'Shape QA',
        width: 800,
        height: 600,
        canvasData: { background: '#FFFFFF', objects: [] },
      },
    })),
  };
}

async function loadEditor(page: Page) {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.addInitScript(() => localStorage.setItem('unitool-lang', 'en'));
  await page.goto(`${base}/designcraft.html`);
  await page.locator('#designer-project-input').setInputFiles(projectFile());
  await expect(page.locator('#editor-layout')).toBeVisible();
  await expect(page.locator('canvas.upper-canvas')).toBeVisible();
}

async function openShapeLibrary(page: Page) {
  const openSidebar = page.getByRole('button', { name: 'Open sidebar', exact: true });
  if (await openSidebar.isVisible()) await openSidebar.click();
  const elementsTab = page.locator('#sidebar-nav-tabs [data-testid="sidebar-tab-elements"]');
  const elementsIsActive = await elementsTab.evaluate((tab) => tab.classList.contains('dc-rail-active'));
  if (!elementsIsActive) await elementsTab.click();
  await page.getByRole('button', { name: 'Open Advanced Shapes Library', exact: true }).filter({ visible: true }).first().click();
  const dialog = page.getByTestId('shapes-modal-dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

test('shape library color, custom outline, search, vector insertion and save stay in sync', async ({ page }) => {
  await loadEditor(page);
  const dialog = await openShapeLibrary(page);
  const hexColor = dialog.getByTestId('shape-color-hex');

  await expect(hexColor).toHaveValue('#24795E');
  await hexColor.fill('#F03A63');
  await expect(hexColor).toHaveValue('#F03A63');
  await dialog.getByRole('button', { name: 'Outline', exact: true }).click();
  await hexColor.fill('#112233');
  await expect(hexColor).toHaveValue('#112233');
  await expect(dialog.getByRole('button', { name: 'Custom', exact: true })).toHaveAttribute('aria-pressed', 'true');

  const search = dialog.getByRole('searchbox', { name: 'Search shapes (stars, shield, arrow)...' });
  await search.fill('circle');
  await expect(dialog.locator('[data-shape-id]')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Circle', exact: true }).click();
  await expect(dialog).toBeHidden();

  await saveAndWait(page);
  const saved = await storedProject(page, 'Shape QA');
  const circle = saved.canvasData.objects.find((object: any) => object.type === 'circle');
  expect(circle).toMatchObject({ fill: '#F03A63', stroke: '#112233', strokeWidth: 3, radius: 80 });

  // SVG catalog paths are inserted synchronously too, so the first save/history
  // snapshot cannot race the Fabric SVG loader.
  const pathDialog = await openShapeLibrary(page);
  await pathDialog.getByRole('button', { name: 'Diamond / Rhombus', exact: true }).click();
  await saveAndWait(page);
  const withPath = await storedProject(page, 'Shape QA');
  const diamond = withPath.canvasData.objects.find((object: any) => object.type === 'path');
  expect(diamond).toBeTruthy();
  expect(diamond.fill).toBe('#F03A63');
  expect(diamond.stroke).toBe('#112233');
});

test('canvas zoom controls support fine pointer-anchored zoom and panning beyond native scroll edges', async ({ page }) => {
  await loadEditor(page);
  const area = page.getByTestId('infinite-canvas-workspace');
  const canvas = page.locator('#fabric-canvas-artboard-wrapper');
  await expect(area).toHaveAttribute('data-infinite-canvas', 'true');

  const startArea = (await area.boundingBox())!;
  const startCanvas = (await canvas.boundingBox())!;
  const startScroll = await area.evaluate((element) => [element.scrollLeft, element.scrollTop]);
  const startX = startArea.x + startArea.width - 24;
  const startY = startArea.y + 24;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 110, startY + 55, { steps: 8 });
  await page.mouse.up();

  await expect.poll(async () => {
    const box = (await canvas.boundingBox())!;
    return [Math.round(box.x - startCanvas.x), Math.round(box.y - startCanvas.y)];
  }).toEqual([110, 55]);
  expect(await area.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual(startScroll);

  // Pan back from a clear patch above the canvas and away from the floating toolbar.
  const movedArea = (await area.boundingBox())!;
  await page.mouse.move(movedArea.x + 220, movedArea.y + 120);
  await page.mouse.down();
  await page.mouse.move(movedArea.x + 120, movedArea.y + 65, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => {
    const box = (await canvas.boundingBox())!;
    return Math.round(box.x - startCanvas.x);
  }).toBeCloseTo(10, 0);

  await page.getByRole('button', { name: 'Fit to Screen', exact: true }).click();
  await expect.poll(async () => {
    const box = (await canvas.boundingBox())!;
    return Math.hypot(box.x - startCanvas.x, box.y - startCanvas.y);
  }).toBeLessThan(12);

  const zoomPill = page.locator('#floating-zoom-pill');
  await zoomPill.getByRole('button', { name: 'Zoom In (+)', exact: true }).click();
  await expect.poll(() => zoomPill.locator('.dc-zoom-readout').innerText()).not.toBe('100%');
  await expect(zoomPill.getByRole('button', { name: '100%', exact: true })).toBeVisible();
});
