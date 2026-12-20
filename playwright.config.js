const { defineConfig } = require('playwright/test');
module.exports = defineConfig({
  testDir: './tests',
  testMatch: '*.spec.js',
  use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } },
  reporter: 'line',
  timeout: 8000,
  expect: { timeout: 2000 },
});
