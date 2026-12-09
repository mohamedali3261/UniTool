import { test, expect } from '@playwright/test';

const base = process.env.TOOLS_QA_URL || 'http://localhost:3000';

test.describe('VideoCutter smart silence removal & export', () => {
  test('generates demo speaker clip, detects silences, toggles modes/polish, and exports real MP4', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const loc = msg.location().url || '';
        if (!loc.startsWith('https://fonts.')) {
          errors.push(`${msg.text()} (${loc})`);
        }
      }
    });

    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`${base}/app.html#videoCutter`, { waitUntil: 'domcontentloaded' });

    // 1. Verify default English heading & Demo button
    await expect(
      page.getByRole('heading', { name: /Smart Video & Silence Cutter/ })
    ).toBeVisible();

    const demoBtn = page.getByRole('button', {
      name: /Try Instant Demo Speaker Clip/,
    });
    await expect(demoBtn).toBeVisible();
    await demoBtn.click();

    // 2. Wait for FFmpeg demo clip generation & Web Audio silence detection
    const videoEl = page.locator('video').first();
    await expect(videoEl).toBeVisible({ timeout: 60_000 });
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 30_000 });

    // HUD pill should reflect saved duration percentage from cut silences
    await expect(page.getByText(/-\d+(\.\d+)?%/)).toBeVisible({ timeout: 20_000 });

    // Verify no horizontal overflow on desktop with active studio open
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
    );
    expect(desktopOverflow).toBe(true);

    // 3. Switch to Clips tab and verify both Speech & Silence segments were detected
    await page.getByRole('tab', { name: 'Clips', exact: true }).click();
    await expect(page.getByText(/Detected Segments \(\d+\)/)).toBeVisible();
    await expect(page.getByText('Silence').first()).toBeVisible();

    // 4. Switch to Silence tab, test Shorten mode, then return to Cut mode
    await page.getByRole('tab', { name: 'Silence', exact: true }).click();
    await page.getByRole('button', { name: 'Shorten', exact: true }).click();
    await expect(page.getByText(/Keep natural pause/)).toBeVisible();
    await page.getByRole('button', { name: 'Cut out', exact: true }).click();

    // 5. Switch to Polish tab & enable Auto Jump-Cut Punch Zoom + 9:16 reframe
    await page.getByRole('tab', { name: 'Polish', exact: true }).click();
    await page.getByText(/Auto Jump-Cut Punch Zoom/).click();
    await page.getByRole('button', { name: /9:16 Reels/ }).click();

    // 6. Verify mobile viewport responsiveness while active workspace is loaded
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
    );
    expect(mobileOverflow).toBe(true);

    // 7. Switch to Export tab & run real FFmpeg WASM export
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.getByRole('tab', { name: 'Export', exact: true }).click();
    const exportBtn = page.getByRole('button', { name: /Export Result/ });
    await expect(exportBtn).toBeEnabled();
    await exportBtn.click();

    const downloadLink = page.getByRole('link', { name: /Download/ });
    await expect(downloadLink).toBeVisible({ timeout: 120_000 });
    const href = await downloadLink.getAttribute('href');
    expect(href).toMatch(/^blob:/);
    await expect(page.getByText(/speaker_demo_pauses_cut\.mp4/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('tab icon uses /favicon.png across all pages and loading screen appears ONLY on homepage', async ({
    page,
    request,
  }) => {
    const iconRes = await request.get(`${base}/favicon.png`);
    expect(iconRes.status()).toBe(200);
    expect(iconRes.headers()['content-type']).toContain('image/png');

    // Homepage shows #home-preloader on initial paint, then dismisses cleanly
    await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
    const preloader = page.locator('#home-preloader');
    await expect(preloader).toBeAttached();
    await expect(preloader.locator('img.hp-logo')).toHaveAttribute('src', '/favicon.png');
    await expect(preloader).toHaveCount(0, { timeout: 5000 });

    // All other pages open directly without any loading screen and carry /favicon.png
    const allPages = [
      '/index.html',
      '/app.html',
      '/cv-studio/',
      '/designcraft.html',
      '/elements.html',
      '/excel-studio/',
      '/font-lab/',
      '/logo-designer/',
      '/product-studio/',
      '/storage.html',
      '/teacher-board/',
      '/the-audio-reader.html',
      '/unitool-svg.html',
      '/video-studio.html',
    ];

    for (const url of allPages) {
      await page.goto(`${base}${url}`, { waitUntil: 'domcontentloaded' });
      const iconHref = await page.locator('link[rel="icon"]').first().getAttribute('href');
      expect(iconHref, `Expected /favicon.png on ${url}`).toBe('/favicon.png');
      if (url !== '/index.html') {
        await expect(page.locator('#home-preloader')).toHaveCount(0);
      }
    }

    // Tools app renders immediately without the removed 2.5s splash delay
    await page.goto(`${base}/app.html`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.tools-app-shell')).toBeVisible({ timeout: 1000 });
  });
});
