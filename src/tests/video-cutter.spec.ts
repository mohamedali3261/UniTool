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

  test('tab icon uses /favicon.png and unified single-ring loading screen appears across all navbar pages', async ({
    page,
    request,
  }) => {
    const iconRes = await request.get(`${base}/favicon.png`);
    expect(iconRes.status()).toBe(200);
    expect(iconRes.headers()['content-type']).toContain('image/png');

    const navbarPages = [
      '/index.html',
      '/app.html',
      '/product-studio/',
      '/font-lab/',
      '/designcraft.html',
      '/video-studio.html',
      '/logo-designer/',
      '/unitool-svg.html',
      '/teacher-board/',
      '/excel-studio/',
      '/cv-studio/',
      '/the-audio-reader.html',
      '/storage.html',
    ];

    for (const url of navbarPages) {
      await page.goto(`${base}${url}`, { waitUntil: 'commit' });
      const preloader = page.locator('#home-preloader');
      await expect(preloader, `Expected #home-preloader on ${url}`).toBeAttached({ timeout: 5000 });
      const structure = await preloader.evaluate((el) => ({
        rings: el.querySelectorAll('.hp-badge .hp-ring').length,
        logoSrc: el.querySelector('.hp-badge img.hp-logo')?.getAttribute('src') ?? null,
        tracks: el.querySelectorAll('.hp-track, .hp-fill').length,
      }));
      expect(structure.rings, `Expected single ring loader on ${url}`).toBe(1);
      expect(structure.logoSrc, `Expected /favicon.png inside preloader on ${url}`).toBe('/favicon.png');
      expect(structure.tracks, `Expected no second progress bar on ${url}`).toBe(0);

      const iconHref = await page.locator('link[rel="icon"]').first().getAttribute('href');
      expect(iconHref, `Expected /favicon.png on ${url}`).toBe('/favicon.png');
      await expect(preloader, `Expected #home-preloader to dismiss on ${url}`).toHaveCount(0, {
        timeout: 15000,
      });
    }

    // Redirect-only entry still keeps /favicon.png and lands cleanly in Video Studio
    await page.goto(`${base}/elements.html`, { waitUntil: 'domcontentloaded' });
    const elementsIconHref = await page.locator('link[rel="icon"]').first().getAttribute('href');
    expect(elementsIconHref).toBe('/favicon.png');

    // Tools app becomes interactive cleanly after the preloader fades out
    await page.goto(`${base}/app.html`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#home-preloader')).toHaveCount(0, { timeout: 6000 });
    await expect(page.locator('.tools-app-shell')).toBeVisible();
  });
});
