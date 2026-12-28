// `make serve` (src/serve.py) is the documented way to preview the site.
// It should serve a page that renders like the deployed one.
const {test, expect, knownBug} = require('./support/fixtures');
const {spawn} = require('child_process');
const path = require('path');

const PORT = 4189;
let server;

// One worker, in order, so the tests share one server on a fixed port.
test.describe.configure({mode : 'default'});

test.describe('local preview server (make serve)', () => {
  test.beforeAll(async () => {
    server = spawn(
        'python3', [ path.join(__dirname, '..', 'src', 'serve.py') ],
        {env : {...process.env, HOST : '127.0.0.1', PORT : String(PORT)}});
    await new Promise((resolve, reject) => {
      server.stdout.on('data',
                       (d) => String(d).includes('Serving') && resolve());
      server.on('error', reject);
      setTimeout(() => reject(new Error('serve.py did not start')), 10000);
    });
  });

  test.afterAll(() => server && server.kill());

  test('serves the page', async ({request}) => {
    const res = await request.get(`http://127.0.0.1:${PORT}/`);
    expect(res.status()).toBe(200);
  });

  test('the page starts with the doctype, not Jekyll front matter',
       async ({request}) => {
         knownBug(12);
         const res = await request.get(`http://127.0.0.1:${PORT}/`);
         expect((await res.text()).trimStart().slice(0, 15).toLowerCase())
             .toBe('<!doctype html>');
       });

  test('the page renders in standards mode with no stray text', async (
                                                                    {page}) => {
    knownBug(12);
    await page.goto(`http://127.0.0.1:${PORT}/`);
    expect(await page.evaluate(() => document.compatMode)).toBe('CSS1Compat');
    const stray = await page.evaluate(
        () => [...document.body.childNodes]
                  .filter((n) => n.nodeType === 3 && n.textContent.trim())
                  .map((n) => n.textContent.trim()));
    expect(stray).toEqual([]);
  });
});
