// Playwright configuration for the end-to-end tests in tests/.
// The site is served by tests/support/server.js, which mimics the GitHub Pages
// (Jekyll) build: it serves src/ and strips the Jekyll front matter from HTML.
const {defineConfig, devices} = require('@playwright/test');
const {execFileSync} = require('child_process');

// Each run gets its own free port, unless TEST_PORT is set. The port is stored
// in the environment so the worker processes (which reload this file) agree.
if (!process.env.TEST_PORT) {
  process.env.TEST_PORT =
      execFileSync(process.execPath, [
        '-e',
        'const s=require("net").createServer().listen(0,"127.0.0.1",' +
            '()=>{process.stdout.write(String(s.address().port));s.close();});'
      ]).toString();
}
const PORT = Number(process.env.TEST_PORT);

module.exports = defineConfig({
  testDir : 'tests',
  // Per-run folder, so overlapping runs do not delete each other's results.
  outputDir : `tests/results/run-${PORT}`,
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
    // Always start this checkout's own server; never test a stale one.
    reuseExistingServer : false,
  },
});
