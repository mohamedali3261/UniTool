import { test, expect } from '@playwright/test';
import { saveAndWait, storedProject } from './helpers/storage';

const base = process.env.DESIGN_QA_URL || 'http://localhost:3000';

test.describe('DesignCraft Figma-style Multi-Frame Workspace', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.addInitScript(() => {
      localStorage.setItem('unitool-lang', 'en');
    });
  });

  test('supports adding frames, template as new frame, switching, hierarchical layers, drag move, persistence and multi-frame export', async ({ page }) => {
    await page.goto(`${base}/designcraft.html`);

    // Import a clean starter graphic project so we start directly inside EditorLayout
    await page.locator('#designer-project-input').setInputFiles({
      name: 'campaign.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: 'unitool-designcraft',
          version: 1,
          project: {
            title: 'MultiFrame QA',
            width: 800,
            height: 800,
            canvasData: {
              background: '#ffffff',
              objects: [
                { id: 'obj-1', name: 'Hero Box', type: 'rect', left: 100, top: 100, width: 180, height: 180, fill: '#0ea5e9' },
              ],
            },
          },
        })
      ),
    });

    await expect(page.locator('canvas.upper-canvas')).toBeVisible();
    await expect(page.locator('#floating-frames-bar')).toBeVisible();
    await expect(page.getByTestId('frames-count-badge')).toHaveText('1/1');

    // Keep track of the single underlying <canvas> element so we verify it is never unmounted
    await page.evaluate(() => {
      (window as any).__dcCanvasNode = document.querySelector('canvas.lower-canvas');
    });

    // 1. Add a custom frame via + Add Frame popover
    await page.getByTestId('add-frame-btn').click();
    await expect(page.getByTestId('add-frame-popover')).toBeVisible();
    await page.getByLabel('New frame title').fill('Story Ad');
    await page.getByLabel('New frame width').fill('600');
    await page.getByLabel('New frame height').fill('1000');
    await page.getByTestId('create-custom-frame-submit').click();

    await expect(page.getByTestId('frames-count-badge')).toHaveText('2/2');
    await expect(page.locator('[data-frame-header]')).toHaveCount(2);
    await expect(page.locator('[data-inactive-frame-id]')).toHaveCount(1);

    // Verify <canvas> was NOT unmounted during 1 -> 2 frame transition
    const sameCanvasNode = await page.evaluate(
      () => (window as any).__dcCanvasNode === document.querySelector('canvas.lower-canvas')
    );
    expect(sameCanvasNode).toBe(true);

    // 2. Add a template as a NEW frame without wiping existing frames
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    const firstAddTplBtn = page.locator('[data-testid^="add-template-frame-"]').first();
    await expect(firstAddTplBtn).toBeVisible();
    await firstAddTplBtn.click();

    await expect(page.getByTestId('frames-count-badge')).toHaveText('3/3');
    await expect(page.locator('[data-frame-header]')).toHaveCount(3);
    await expect(page.locator('[data-inactive-frame-id]')).toHaveCount(2);

    // 3. Hierarchical Layers Tree shows all 3 frames
    await page.getByRole('button', { name: 'Layers', exact: true }).click();
    const treeNodes = page.locator('[data-layer-panel]:visible [data-frame-tree-node]');
    await expect(treeNodes).toHaveCount(3);

    // Clicking the first frame node in the Layers tree switches back to frame 1 and reveals its Hero Box layer
    await treeNodes.first().getByRole('button').nth(1).click();
    await expect(page.getByTestId('frames-count-badge')).toHaveText('1/3');
    await expect(page.locator('[data-layer-panel]:visible [data-layer-id="obj-1"]')).toBeVisible();

    // 4. Duplicate active frame (3 -> 4), then delete the duplicate (4 -> 3)
    await page.getByTestId('add-frame-btn').click();
    await page.getByTestId('duplicate-active-frame-btn').click();
    await expect(page.getByTestId('frames-count-badge')).toHaveText('2/4');

    const activeHeaderDelete = page.locator('[data-frame-header]').nth(1).getByRole('button', { name: 'Delete frame' });
    await activeHeaderDelete.click();
    await expect(page.locator('[data-frame-header]')).toHaveCount(3);

    // 5. Fit all frames so every frame header is cleanly visible, then drag Story Ad header
    await page.getByTestId('fit-all-frames-btn').click();
    await page.waitForTimeout(150);
    const storyHeader = page.locator('[data-frame-header]').filter({ hasText: 'Story Ad' }).first();
    await expect(storyHeader).toBeVisible();
    const hBox = (await storyHeader.boundingBox())!;
    await page.mouse.move(hBox.x + 28, hBox.y + hBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(hBox.x + 28, hBox.y + hBox.height / 2 + 90, { steps: 10 });
    await page.mouse.up();

    // Save project to IndexedDB and verify multi-frame persistence
    await saveAndWait(page, false);
    const saved = await storedProject(page, 'MultiFrame QA');
    expect(Array.isArray(saved.pages)).toBe(true);
    expect(saved.pages).toHaveLength(3);
    expect(saved.pages[0].canvasData.objects[0].id).toBe('obj-1');
    const savedStory = saved.pages.find((f: any) => f.title === 'Story Ad');
    expect(savedStory).toBeTruthy();
    expect(savedStory.y).toBeGreaterThan(0);

    // 6. Export Modal supports Active Frame vs All Frames (ZIP & Multi-page PDF)
    await page.getByRole('button', { name: 'Import / Export' }).click();
    await page.locator('#designer-file-actions').getByRole('button', { name: 'Export', exact: true }).click();
    await expect(page.getByTestId('export-frame-scope')).toBeVisible();
    await page.getByTestId('export-scope-all').click();

    const zipDownloadPromise = page.waitForEvent('download');
    await page.locator('#export-modal').getByRole('button', { name: /Download/i }).click();
    const zipDownload = await zipDownloadPromise;
    expect(zipDownload.suggestedFilename()).toMatch(/-frames\.zip$/);

    // Dismiss UniTool Download Center overlay before triggering next export
    const continueBtn = page.getByRole('button', { name: 'Continue working' });
    if (await continueBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await continueBtn.click();
    }

    // Reopen Export and verify multi-page PDF download
    await page.getByRole('button', { name: 'Import / Export' }).click();
    await page.locator('#designer-file-actions').getByRole('button', { name: 'Export', exact: true }).click();
    await page.getByTestId('export-scope-all').click();
    await page.locator('#export-modal').getByRole('button', { name: /PDF Document/i }).click();
    const pdfDownloadPromise = page.waitForEvent('download');
    await page.locator('#export-modal').getByRole('button', { name: /Download/i }).click();
    const pdfDownload = await pdfDownloadPromise;
    expect(pdfDownload.suggestedFilename()).toMatch(/-all-frames\.pdf$/);

    const continueBtn2 = page.getByRole('button', { name: 'Continue working' });
    if (await continueBtn2.isVisible({ timeout: 3000 }).catch(() => false)) {
      await continueBtn2.click();
    }

    // 7. Preview Modal lets the user switch between frames and inspects dimensions
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    const previewStrip = page.getByTestId('preview-frames-strip');
    await expect(previewStrip).toBeVisible();
    await previewStrip.getByRole('button', { name: '# Story Ad' }).click();
    await expect(page.locator('#preview-modal')).toContainText('600 × 1000 px');
    await page.locator('#preview-modal').getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('#preview-modal')).toBeHidden();

    // Verify clean canvas visuals in both Light and Dark themes
    await page.getByTestId('fit-all-frames-btn').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'test-results/designcraft/multiframe-light.png' });
    await page.getByRole('button', { name: /Switch to dark mode/i }).click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'test-results/designcraft/multiframe-dark.png' });
  });

  test('keeps Packaging/Carton studio strictly single-sheet without multi-frame bar', async ({ page }) => {
    const { createCartonProject } = await import('../../src/packaging/project');
    const { DEFAULT_CARTON } = await import('../../src/packaging/geometry');
    const cartonProj = createCartonProject(DEFAULT_CARTON, 'Carton Single QA');

    await page.goto(`${base}/designcraft.html`);
    await page.locator('#designer-project-input').setInputFiles({
      name: 'carton.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ format: 'unitool-designcraft', version: 1, project: cartonProj })),
    });

    await expect(page.locator('canvas.upper-canvas')).toBeVisible();
    await expect(page.locator('#floating-frames-bar')).toHaveCount(0);
    await page.getByRole('button', { name: 'Layers', exact: true }).click();
    await expect(page.locator('[data-layer-panel]:visible [data-protected="true"]')).toHaveCount(13);
    await expect(page.locator('[data-layer-panel]:visible [data-frame-tree-node]')).toHaveCount(0);
  });
});
