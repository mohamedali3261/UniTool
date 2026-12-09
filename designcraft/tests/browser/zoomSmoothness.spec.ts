import { test, expect } from '@playwright/test';

const base = process.env.DESIGN_QA_URL || 'http://localhost:3000';

const buildProjectFile = (title = 'Zoom Smoothness QA') => ({
  name: 'zoom-smoothness.json',
  mimeType: 'application/json',
  buffer: Buffer.from(
    JSON.stringify({
      format: 'unitool-designcraft',
      version: 1,
      project: {
        title,
        width: 1000,
        height: 1000,
        backgroundColor: '#0f172a',
        canvasData: {
          background: '#0f172a',
          objects: [
            { id: 'bg-rect', type: 'rect', left: 50, top: 50, width: 900, height: 900, fill: '#e11d48', strokeWidth: 0 },
            { id: 'inner-rect', type: 'rect', left: 200, top: 200, width: 600, height: 600, fill: '#2563eb', strokeWidth: 0 },
            { id: 'label-text', type: 'textbox', left: 250, top: 440, width: 500, fontSize: 72, text: 'DesignCraft', fill: '#ffffff' },
          ],
        },
      },
    })
  ),
});

async function installCanvasProbe(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const lower = document.querySelector('#fabric-canvas-artboard-wrapper canvas.lower-canvas') as HTMLCanvasElement | null;
    const wrapper = document.getElementById('fabric-canvas-artboard-wrapper');
    if (!lower || !wrapper) throw new Error('Missing canvas elements');

    const w = window as any;
    w.__zoomProbe = { blankClears: 0, widthSets: 0, samples: [] as Array<{ cw: number; rw: number; left: number; top: number; alpha: number }> };

    if (!w.__zoomProbeHooked) {
      w.__zoomProbeHooked = true;
      const desc = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
      if (desc?.set && desc.get) {
        Object.defineProperty(lower, 'width', {
          get() {
            return desc.get!.call(this);
          },
          set(v: number) {
            w.__zoomProbe.widthSets++;
            const ret = desc.set!.call(this, v);
            queueMicrotask(() => {
              const ctx = this.getContext('2d');
              if (ctx && this.width > 0 && this.height > 0) {
                const px = ctx.getImageData(Math.floor(this.width / 2), Math.floor(this.height / 2), 1, 1).data;
                if (px[3] === 0) w.__zoomProbe.blankClears++;
              }
            });
            return ret;
          },
        });
      }
    }

    const tick = () => {
      const r = wrapper.getBoundingClientRect();
      const ctx = lower.getContext('2d');
      let alpha = -1;
      if (ctx && lower.width > 0 && lower.height > 0) {
        alpha = ctx.getImageData(Math.floor(lower.width / 2), Math.floor(lower.height / 2), 1, 1).data[3];
      }
      w.__zoomProbe.samples.push({
        cw: lower.width,
        rw: r.width,
        left: r.left,
        top: r.top,
        alpha,
      });
      if (w.__zoomProbeSampling) requestAnimationFrame(tick);
    };

    w.__startZoomProbe = () => {
      w.__zoomProbe.blankClears = 0;
      w.__zoomProbe.widthSets = 0;
      w.__zoomProbe.samples = [];
      w.__zoomProbeSampling = true;
      requestAnimationFrame(tick);
    };
    w.__stopZoomProbe = () => {
      w.__zoomProbeSampling = false;
      return w.__zoomProbe;
    };
  });
}

test.describe('DesignCraft Smooth Zoom & Pan (No Jitter, No Lag, No White Flash)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.addInitScript(() => localStorage.setItem('unitool-lang', 'en'));
    await page.goto(`${base}/designcraft.html`);
    await page.locator('#designer-project-input').setInputFiles(buildProjectFile());
    await expect(page.locator('canvas.upper-canvas')).toBeVisible();
  });

  test('single-frame zoom & pan stays anchored without blank white flashes or hit-test offset errors', async ({ page }) => {
    await installCanvasProbe(page);

    const wrapperBox = (await page.locator('#fabric-canvas-artboard-wrapper').boundingBox())!;
    const cx = wrapperBox.x + wrapperBox.width * 0.45;
    const cy = wrapperBox.y + wrapperBox.height * 0.45;
    await page.mouse.move(cx, cy);

    const beforeRel = await page.evaluate(({ cx, cy }) => {
      const r = document.getElementById('fabric-canvas-artboard-wrapper')!.getBoundingClientRect();
      return { rx: (cx - r.left) / r.width, ry: (cy - r.top) / r.height };
    }, { cx, cy });

    await page.evaluate(() => (window as any).__startZoomProbe());
    for (let i = 0; i < 12; i++) {
      await page.mouse.wheel(0, -90);
      await page.waitForTimeout(20);
    }
    await page.waitForTimeout(200);
    const probeIn = await page.evaluate(() => (window as any).__stopZoomProbe());

    expect(probeIn.blankClears).toBe(0);
    expect(probeIn.widthSets).toBeLessThanOrEqual(1);
    expect(probeIn.samples.every((s: any) => s.alpha > 0)).toBe(true);

    let reversals = 0;
    for (let i = 2; i < probeIn.samples.length; i++) {
      const d1 = probeIn.samples[i - 1].left - probeIn.samples[i - 2].left;
      const d2 = probeIn.samples[i].left - probeIn.samples[i - 1].left;
      if (d1 * d2 < -0.5) reversals++;
    }
    expect(reversals).toBe(0);

    const afterRel = await page.evaluate(({ cx, cy }) => {
      const r = document.getElementById('fabric-canvas-artboard-wrapper')!.getBoundingClientRect();
      return { rx: (cx - r.left) / r.width, ry: (cy - r.top) / r.height, rw: r.width, rh: r.height };
    }, { cx, cy });
    const driftPx = Math.hypot((afterRel.rx - beforeRel.rx) * afterRel.rw, (afterRel.ry - beforeRel.ry) * afterRel.rh);
    expect(driftPx).toBeLessThan(8);

    const maxEdge = await page.evaluate(() => {
      const canvases = Array.from(document.querySelectorAll('#fabric-canvas-artboard-wrapper canvas')) as HTMLCanvasElement[];
      return Math.max(...canvases.map((c) => Math.max(c.width, c.height)));
    });
    expect(maxEdge).toBeLessThanOrEqual(3200);

    // Pan empty space or canvas and then click artwork to verify Fabric calcOffset matches visual rect
    await page.mouse.down();
    await page.mouse.move(cx + 60, cy + 40, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(50);

    const postPanBox = (await page.locator('#fabric-canvas-artboard-wrapper').boundingBox())!;
    const hitX = Math.max(10, Math.min(1400, postPanBox.x + postPanBox.width * 0.5));
    const hitY = Math.max(80, Math.min(900, postPanBox.y + postPanBox.height * 0.5));
    await page.mouse.click(hitX, hitY);
    await expect(page.getByTestId('floating-delete-btn')).toBeEnabled();
  });

  test('multi-frame wheel zoom scales all frames coherently with zero blank clears and zero layout transition jitter', async ({ page }) => {
    await page.getByTestId('add-frame-btn').click();
    await page.getByTestId('create-custom-frame-submit').click();
    await page.getByTestId('add-frame-btn').click();
    await page.getByTestId('create-custom-frame-submit').click();

    await expect(page.locator('[data-inactive-frame-id]')).toHaveCount(2);

    // Inactive frames must never animate geometry (`left`/`top`/`width`/`height`) with `transition-all`
    const transitionProp = await page.locator('[data-inactive-frame-id]').first().evaluate(
      (el) => getComputedStyle(el).transitionProperty
    );
    expect(transitionProp).not.toContain('all');
    expect(transitionProp).not.toContain('left');
    expect(transitionProp).not.toContain('width');

    // Switch back to Frame 1 (which contains the colored rectangles)
    await page.locator('[data-inactive-frame-id]').first().click();
    await expect(page.getByTestId('frames-count-badge')).toHaveText('1/3');

    await installCanvasProbe(page);
    const wrapperBox = (await page.locator('#fabric-canvas-artboard-wrapper').boundingBox())!;
    const cx = wrapperBox.x + wrapperBox.width * 0.5;
    const cy = wrapperBox.y + wrapperBox.height * 0.5;
    await page.mouse.move(cx, cy);

    const beforeRel = await page.evaluate(({ cx, cy }) => {
      const r = document.getElementById('fabric-canvas-artboard-wrapper')!.getBoundingClientRect();
      return { rx: (cx - r.left) / r.width, ry: (cy - r.top) / r.height };
    }, { cx, cy });

    await page.evaluate(() => (window as any).__startZoomProbe());
    for (let i = 0; i < 12; i++) {
      await page.mouse.wheel(0, -90);
      await page.waitForTimeout(20);
    }
    await page.waitForTimeout(200);
    const probe = await page.evaluate(() => (window as any).__stopZoomProbe());

    expect(probe.blankClears).toBe(0);
    expect(probe.widthSets).toBeLessThanOrEqual(1);
    expect(probe.samples.every((s: any) => s.alpha > 0)).toBe(true);

    let reversals = 0;
    for (let i = 2; i < probe.samples.length; i++) {
      const d1 = probe.samples[i - 1].left - probe.samples[i - 2].left;
      const d2 = probe.samples[i].left - probe.samples[i - 1].left;
      if (d1 * d2 < -0.5) reversals++;
    }
    expect(reversals).toBe(0);

    const afterRel = await page.evaluate(({ cx, cy }) => {
      const r = document.getElementById('fabric-canvas-artboard-wrapper')!.getBoundingClientRect();
      return { rx: (cx - r.left) / r.width, ry: (cy - r.top) / r.height, rw: r.width, rh: r.height };
    }, { cx, cy });
    const driftPx = Math.hypot((afterRel.rx - beforeRel.rx) * afterRel.rw, (afterRel.ry - beforeRel.ry) * afterRel.rh);
    expect(driftPx).toBeLessThan(8);
  });
});
