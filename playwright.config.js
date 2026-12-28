// Playwright configuration for the end-to-end tests in tests/.
// The site is served by tests/support/server.js, which mimics the GitHub Pages
// (Jekyll) build: it serves src/ and strips the Jekyll front matter from HTML.
const {defineConfig, devices} = require('@playwright/test');

const PORT = Number(process.env.TEST_PORT || 4173);

module.exports = defineConfig({
  testDir : 'tests',
  outputDir : 'tests/results',
  fullyParallel : true,
  forbidOnly : Boolean(process.env.CI),
  retries : process.env.CI ? 1 : 0,
  reporter : [
    [ 'list' ], [ 'html', {outputFolder : 'tests/report', open : 'never'} ]
  ],
  timeout : 45000,
  expect : {timeout : 8000},
  use : {
    baseURL : `http://127.0.0.1:${PORT}`,
    ...devices['Pixel 7'],
    locale : 'en-IN',
    timezoneId : 'Asia/Kolkata',
    trace : 'retain-on-failure',
    launchOptions : {
      // Optional: use a locally installed Chromium instead of the bundled one.
      executablePath : process.env.PW_CHROMIUM_PATH || undefined,
    },
  },
  projects : [ {name : 'chromium'} ],
  webServer : {
    command : `node tests/support/server.js`,
    env : {TEST_PORT : String(PORT)},
    url : `http://127.0.0.1:${PORT}/`,
    reuseExistingServer : !process.env.CI,
  },
});
