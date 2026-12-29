// Shared fixtures:
//  - every test fails on uncaught page errors or console.error (unless it opts
//    out with test.use({ allowConsoleErrors: true }))
//  - WhatsApp links are intercepted and recorded, never really opened
//  - Google Fonts are stubbed so tests do not depend on the network
//  - "now" is fixed to 1 Jan 2027, 10:00 IST so date checks are deterministic
const base = require('@playwright/test');

const FIXED_NOW = '2027-01-01T10:00:00+05:30';

const test = base.test.extend({
  allowConsoleErrors : [ false, {option : true} ],
  fixedNow : [ FIXED_NOW, {option : true} ],

  whatsapp : [
    async ({context}, use) => {
      const opened = [];
      await context.route(/^https:\/\/(api\.whatsapp\.com|wa\.me)\//,
                          async (route) => {
                            const url = route.request().url();
                            await route.fulfill({
                              status : 200,
                              contentType : 'text/html',
                              body : '<title>WhatsApp (stub)</title>'
                            });
                            // Recorded only once the stub has answered, so a
                            // test that waits for it never ends mid-response.
                            opened.push(url);
                          });
      await use(opened);
      // wa.me replaces emoji with "\uFFFD", so no test may ever open it.
      base.expect(opened.filter((u) => u.startsWith('https://wa.me/')),
                  'no wa.me links opened')
          .toEqual([]);
    },
    {auto : true}
  ],

  fonts : [
    async ({context}, use) => {
      await context.route(
          /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
          async (route) => route.fulfill(
              {status : 200, contentType : 'text/css', body : ''}));
      await use();
    },
    {auto : true}
  ],

  consoleErrors : [
    async ({page, allowConsoleErrors}, use) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') {
          errors.push('console.error: ' + m.text());
        }
      });
      await use(errors);
      if (!allowConsoleErrors) {
        base.expect(errors, 'no page errors or console errors').toEqual([]);
      }
    },
    {auto : true}
  ],

  clockFixed : [
    async ({page, fixedNow}, use) => {
      if (fixedNow) {
        await page.clock.setFixedTime(new Date(fixedNow));
      }
      await use();
    },
    {auto : true}
  ],
});

/**
 * Mark the current test as a known, reported bug. The test is expected to fail
 * until the bug is fixed; once it passes, Playwright reports it so the marker
 * can be removed.
 */
function knownBug(issue) {
  test.info().annotations.push({
    type : 'issue',
    description :
        `https://github.com/gvatsal60/the-dream-diaries/issues/${issue}`,
  });
  test.fail();
}

module.exports = {
  test,
  expect : base.expect,
  FIXED_NOW,
  knownBug
};
