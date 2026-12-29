// `make serve` (src/serve.py) is the documented way to preview the site.
// It should serve a page that renders like the deployed one.
const {test, expect} = require('./support/fixtures');
const {spawn, spawnSync} = require('child_process');
const path = require('path');

let server;
let baseUrl;

// Serial, so the tests share one server.
test.describe.configure({mode : 'serial'});

test.describe('local preview server (make serve)', () => {
  test.beforeAll(async () => {
    // Start it exactly as documented. PORT=0 lets serve.py pick a free port,
    // which it prints, so parallel runs never collide.
    server = spawn('make', [ '-s', 'serve', 'HOST=127.0.0.1', 'PORT=0' ], {
      cwd : path.join(__dirname, '..'),
      detached : true, // own process group, so make and python stop together
    });
    let output = '';
    baseUrl = await new Promise((resolve, reject) => {
      const timer = setTimeout(
          () => reject(new Error('make serve did not start:\n' + output)),
          15000);
      const onData = (d) => {
        output += d;
        const m = output.match(/Serving at http:\/\/localhost:(\d+)/);
        if (m) {
          clearTimeout(timer);
          resolve(`http://127.0.0.1:${m[1]}`);
        }
      };
      server.stdout.on('data', onData);
      server.stderr.on('data', onData);
      server.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
      server.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`make serve exited with ${code}:\n` + output));
      });
    });
  });

  test.afterAll(() => {
    if (server && server.exitCode === null) {
      process.kill(-server.pid);
    }
  });

  test('serves the page', async ({request}) => {
    const res = await request.get(`${baseUrl}/`);
    expect(res.status()).toBe(200);
  });

  test('the page starts with the doctype, not Jekyll front matter',
       async ({request}) => {
         const res = await request.get(`${baseUrl}/`);
         expect((await res.text()).trimStart().slice(0, 15).toLowerCase())
             .toBe('<!doctype html>');
       });

  test('the page renders in standards mode with no stray text', async (
                                                                    {page}) => {
    await page.goto(`${baseUrl}/`);
    expect(await page.evaluate(() => document.compatMode)).toBe('CSS1Compat');
    const stray = await page.evaluate(
        () => [...document.body.childNodes]
                  .filter((n) => n.nodeType === 3 && n.textContent.trim())
                  .map((n) => n.textContent.trim()));
    expect(stray).toEqual([]);
  });

  test('serve.py unit tests pass (unreadable files, revalidation)', () => {
    const res =
        spawnSync('python3', [ '-m', 'unittest', 'tests/serve_test.py' ],
                  {cwd : path.join(__dirname, '..'), encoding : 'utf8'});
    expect(res.status, res.stderr).toBe(0);
  });
});
