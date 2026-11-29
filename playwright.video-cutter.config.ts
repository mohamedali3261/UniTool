import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './src/tests',
  testMatch: 'video-cutter.spec.ts',
  outputDir: './test-results/video-cutter',
  workers: 1,
  timeout: 180_000,
  use: {
    baseURL: process.env.TOOLS_QA_URL || 'http://localhost:3000',
    headless: true,
    screenshot: 'only-on-failure',
    launchOptions: {
      executablePath: process.env.STUDIO_CHROMIUM_PATH || undefined,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    },
  },
  webServer: process.env.TOOLS_QA_URL
    ? undefined
    : {
        command: 'npm run dev -- --strictPort',
        url: 'http://localhost:3000/app.html',
        reuseExistingServer: !process.env.CI,
      },
});
