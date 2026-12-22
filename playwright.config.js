// Real browser checks, at phone and desktop size. They run on GitHub after each push.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './test-browser',
  timeout: 60000,
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone-chrome', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    { name: 'phone-safari', use: { ...devices['iPhone 14'] } },
  ],
});
