const { defineConfig, devices } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const projectPath = process.env.QA_PROJECT || './projects/sample';
const env = process.env.QA_ENV || 'staging';

let configJson = {};
let environmentsJson = {};

try {
  configJson = JSON.parse(fs.readFileSync(path.join(projectPath, 'config.json'), 'utf-8'));
  environmentsJson = JSON.parse(fs.readFileSync(path.join(projectPath, 'environments.json'), 'utf-8'));
} catch (e) {
  console.warn('Could not load project config, using defaults');
}

const baseUrl = environmentsJson[env]?.baseUrl || 'https://staging.example.com';

const screenshotMode = configJson.screenshots || 'on-failure';
const traceMode = configJson.trace || 'on-failure';
const videoMode = configJson.video || 'off';
const retriesLocal = configJson.retries || 0;
const timeoutMs = configJson.timeout || 30000;

module.exports = defineConfig({
  testDir: './',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : retriesLocal,
  workers: process.env.CI ? 1 : undefined,
  timeout: timeoutMs,
  reporter: [
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['list']
  ],
  use: {
    baseURL: baseUrl,
    trace: traceMode,
    screenshot: screenshotMode,
    video: videoMode,
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: process.env.QA_WEBSERVER ? {
    command: process.env.QA_WEBSERVER,
    url: baseUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  } : undefined,
});