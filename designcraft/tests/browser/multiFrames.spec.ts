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

  test('creates one editable Google Play board with all four asset groups arranged side by side', async ({ page }) => {
    await page.goto(`${base}/designcraft.html`);
    await page.locator('#designer-project-input').setInputFiles({
      name: 'google-play.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({
        format: 'unitool-designcraft',
        version: 1,
        project: {
          title: 'Google Play Board QA',
          width: 800,
          height: 800,
          canvasData: { background: '#ffffff', objects: [] },
        },
      })),
    });

    await expect(page.locator('canvas.upper-canvas')).toBeVisible();
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await expect(page.getByTestId('google-play-starter-board')).toBeVisible();
    await page.getByTestId('google-play-create-board').click();
    await expect(page.getByTestId('frames-count-badge')).toHaveText('8/8');

    await saveAndWait(page, false);
    const saved = await storedProject(page, 'Google Play Board QA');
    const assets = saved.pages.filter((frame: any) => frame.googlePlayAssetType);
    expect(assets).toHaveLength(7);
    expect(assets.every((frame: any) => frame.canvasData.objects.length > 0)).toBe(true);
    expect(assets.filter((frame: any) => frame.googlePlayAssetType === 'app-icon')).toHaveLength(1);
    expect(assets.filter((frame: any) => frame.googlePlayAssetType === 'feature-graphic')).toHaveLength(1);
    expect(assets.filter((frame: any) => frame.googlePlayAssetType === 'phone-screenshot')).toHaveLength(2);
    expect(assets.filter((frame: any) => frame.googlePlayAssetType === 'foldable-screenshot')).toHaveLength(3);

    const boundsFor = (type: string) => {
      const group = assets.filter((frame: any) => frame.googlePlayAssetType === type);
      return {
        minX: Math.min(...group.map((frame: any) => frame.x)),
        maxX: Math.max(...group.map((frame: any) => frame.x + frame.width)),
      };
    };
    expect(boundsFor('app-icon').maxX).toBeLessThan(boundsFor('feature-graphic').minX);
    expect(boundsFor('feature-graphic').maxX).toBeLessThan(boundsFor('phone-screenshot').minX);
    expect(boundsFor('phone-screenshot').maxX).toBeLessThan(boundsFor('foldable-screenshot').minX);
    expect(assets.filter((frame: any) => frame.googlePlayAssetType === 'foldable-screenshot')
      .map((frame: any) => [frame.width, frame.height])).toEqual([[1200, 1200], [1280, 960], [1200, 1920]]);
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

  test('prevents frame header overflow/overlap and keeps crisp high-res backing & previews across 1024x500 multi-frame zoom', async ({ page }) => {
    await page.goto(`${base}/designcraft.html`);

    await page.locator('#designer-project-input').setInputFiles({
      name: 'banner-frames.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: 'unitool-designcraft',
          version: 1,
          project: {
            title: 'Banner Suite',
            width: 1024,
            height: 500,
            canvasData: {
              background: '#ffffff',
              objects: [
                {
                  id: 'txt-1',
                  type: 'i-text',
                  text: 'تأشيرة السفر السياحية',
                  left: 140,
                  top: 120,
                  fontSize: 48,
                  fill: '#1e3a8a',
                },
              ],
            },
          },
        })
      ),
    });

    await expect(page.locator('canvas.upper-canvas')).toBeVisible();

    // Add 3 more 1024x500 frames (so grid wraps onto a second row)
    for (let i = 2; i <= 4; i++) {
      await page.getByTestId('add-frame-btn').click();
      await page.getByLabel('New frame title').fill(`تأشيرة السفر السياحية ${i}`);
      await page.getByTestId('create-custom-frame-submit').click();
    }
    await expect(page.getByTestId('frames-count-badge')).toHaveText('4/4');

    // Fit all frames (~25-35% zoom) and verify crisp backing & high-res inactive previews
    await page.getByTestId('fit-all-frames-btn').click();
    await page.waitForTimeout(250);

    const qualityStats = await page.evaluate(() => {
      const lower = document.querySelector('canvas.lower-canvas') as HTMLCanvasElement | null;
      const imgs = Array.from(document.querySelectorAll('[data-inactive-frame-id] img')) as HTMLImageElement[];
      return {
        lowerW: lower?.width || 0,
        lowerH: lower?.height || 0,
        cssW: lower?.getBoundingClientRect().width || 0,
        minPreviewNatW: imgs.length ? Math.min(...imgs.map((img) => img.naturalWidth || 0)) : 0,
      };
    });
    expect(qualityStats.lowerW).toBeGreaterThanOrEqual(1800);
    expect(qualityStats.minPreviewNatW).toBeGreaterThanOrEqual(1024);

    // Every header stays within its frame width and never overlaps another frame or another header
    const layoutAudit = await page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll('[data-frame-header]')) as HTMLElement[];
      const activeBox = document.getElementById('fabric-canvas-artboard-wrapper')?.getBoundingClientRect();
      const frameMap = new Map<string, DOMRect>();
      headers.forEach((h) => {
        const fid = h.getAttribute('data-frame-header')!;
        const inactive = document.querySelector(`[data-inactive-frame-id="${fid}"]`);
        if (inactive) frameMap.set(fid, inactive.getBoundingClientRect());
        else if (activeBox) frameMap.set(fid, activeBox);
      });
      const overlaps = (a: DOMRect, b: DOMRect) =>
        a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;

      const overflowed: string[] = [];
      const overlappedOtherFrame: string[] = [];
      const overlappedHeader: string[] = [];

      for (let i = 0; i < headers.length; i++) {
        const h = headers[i];
        const fid = h.getAttribute('data-frame-header')!;
        const hb = h.getBoundingClientRect();
        const fb = frameMap.get(fid);
        if (fb && hb.width > fb.width + 2) {
          overflowed.push(`${fid}:${Math.round(hb.width)}>${Math.round(fb.width)}`);
        }
        for (const [otherId, ob] of frameMap.entries()) {
          if (otherId !== fid && overlaps(hb, ob)) {
            overlappedOtherFrame.push(`${fid}->${otherId}`);
          }
        }
        for (let j = i + 1; j < headers.length; j++) {
          if (overlaps(hb, headers[j].getBoundingClientRect())) {
            overlappedHeader.push(`${fid}<->${headers[j].getAttribute('data-frame-header')}`);
          }
        }
      }
      return { overflowed, overlappedOtherFrame, overlappedHeader };
    });
    expect(layoutAudit.overflowed).toEqual([]);
    expect(layoutAudit.overlappedOtherFrame).toEqual([]);
    expect(layoutAudit.overlappedHeader).toEqual([]);

    // Drag frame 4 upward close beneath frame 1 so vertical gap < header height -> header must tuck cleanly inside without overlapping frame 1
    const h4 = page.locator('[data-frame-header]').nth(3);
    const b4 = (await h4.boundingBox())!;
    await page.mouse.move(b4.x + 20, b4.y + b4.height / 2);
    await page.mouse.down();
    await page.mouse.move(b4.x + 20, b4.y + b4.height / 2 - 42, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(100);

    const postDragAudit = await page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll('[data-frame-header]')) as HTMLElement[];
      const activeBox = document.getElementById('fabric-canvas-artboard-wrapper')?.getBoundingClientRect();
      const frameMap = new Map<string, DOMRect>();
      headers.forEach((h) => {
        const fid = h.getAttribute('data-frame-header')!;
        const inactive = document.querySelector(`[data-inactive-frame-id="${fid}"]`);
        if (inactive) frameMap.set(fid, inactive.getBoundingClientRect());
        else if (activeBox) frameMap.set(fid, activeBox);
      });
      const overlaps = (a: DOMRect, b: DOMRect) =>
        a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
      const overlappedOtherFrame: string[] = [];
      for (const h of headers) {
        const fid = h.getAttribute('data-frame-header')!;
        const hb = h.getBoundingClientRect();
        for (const [otherId, ob] of frameMap.entries()) {
          if (otherId !== fid && overlaps(hb, ob)) {
            overlappedOtherFrame.push(`${fid}->${otherId}`);
          }
        }
      }
      return {
        overlappedOtherFrame,
        insideCount: headers.filter((h) => h.getAttribute('data-header-inside') === 'true').length,
      };
    });
    expect(postDragAudit.overlappedOtherFrame).toEqual([]);
  });
});
