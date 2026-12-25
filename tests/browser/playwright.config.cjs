const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: '*.spec.cjs',
  timeout: 45000,
  expect: { timeout: 5000 },
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4174',
    viewport: {width: 1366, height: 768},
    contextOptions: {reducedMotion: 'reduce'},
    actionTimeout: 6000,
    screenshot: 'only-on-failure',
    timezoneId: 'America/Toronto'
  },
  projects: ['chromium','firefox','webkit'].map(browserName => ({ name:browserName, use:{browserName} })),
  webServer: {
    command: 'node ../../server.mjs',
    env: {PORT:'4174'},
    url: 'http://127.0.0.1:4174/',
    timeout: 15000
  }
});
