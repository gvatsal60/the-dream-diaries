// The test server (tests/support/server.js) must only serve files from src/.
// It runs on developer machines, so a request must never read files outside
// src/, including sibling folders whose names start with "src".
const {test, expect} = require('./support/fixtures');
const {spawn} = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');

const REPO = path.join(__dirname, '..');
const SRC = path.join(REPO, 'src');
let sibling; // unique per run: <repo>/src-guard-XXXXXX
let link;    // unique per run: a symlink inside src/ pointing outside it
let server;
let base;

/** Raw GET so encoded dots and slashes reach the server unchanged. */
const rawGet = (target) => new Promise((resolve, reject) => {
  const {port} = new URL(base);
  const sock = net.connect(
      port, '127.0.0.1',
      () => { sock.write(`GET ${target} HTTP/1.0\r\nHost: x\r\n\r\n`); });
  let data = '';
  sock.on('data', (d) => { data += d; });
  sock.on('end', () => {
    const status = Number(data.split(' ')[1]);
    resolve({status, body : data.split('\r\n\r\n').slice(1).join('\r\n\r\n')});
  });
  sock.on('error', reject);
});

test.describe.configure({mode : 'serial'});

test.describe('test server path guard', () => {
  test.beforeAll(async () => {
    // A sibling of src/ whose name starts with "src": a plain string-prefix
    // check on the resolved path would wrongly treat it as inside src/.
    // mkdtemp makes a new, unique folder, so no existing data is touched.
    sibling = fs.mkdtempSync(path.join(REPO, 'src-guard-'));
    fs.writeFileSync(path.join(sibling, 'secret.txt'), 'OUTSIDE-SRC');
    // A symlink inside src/ that points at the outside file.
    link = path.join(SRC, `.guard-${path.basename(sibling)}.txt`);
    fs.symlinkSync(path.join(sibling, 'secret.txt'), link);

    // Port 0: the server binds a free port itself and prints it, so there is
    // no window in which another process can take the port.
    server = spawn(process.execPath,
                   [ path.join(__dirname, 'support', 'server.js') ],
                   {env : {...process.env, TEST_PORT : '0'}});
    base = await new Promise((resolve, reject) => {
      let out = '';
      const timer =
          setTimeout(() => reject(new Error('server did not start')), 10000);
      server.stdout.on('data', (d) => {
        out += d;
        const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)\//);
        if (m) {
          clearTimeout(timer);
          resolve(`http://127.0.0.1:${m[1]}`);
        }
      });
      server.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`server exited with ${code}`));
      });
    });
  });

  test.afterAll(() => {
    if (server) {
      server.kill();
    }
    // Remove only what this run created.
    if (link) {
      fs.rmSync(link, {force : true});
    }
    if (sibling) {
      fs.rmSync(sibling, {recursive : true, force : true});
    }
  });

  test('serves files inside src/', async () => {
    for (const target of ['/', '/index.html', '/styles/style.css',
                          '/images/favicon.svg']) {
      const res = await rawGet(target);
      expect(res.status, target).toBe(200);
    }
  });

  test('a missing file inside src/ is a 404',
       async () => { expect((await rawGet('/nope.html')).status).toBe(404); });

  // Each case targets a file that really exists outside src/, so a 404 for
  // a missing path can never hide a guard that let the request through.
  const ESCAPES = [
    [
      'sibling starting with "src"',
      () => `/..%2F${path.basename(sibling)}%2Fsecret.txt`
    ],
    [
      'encoded dots, lower case',
      () => `/%2e%2e%2f${path.basename(sibling)}%2fsecret.txt`
    ],
    [ 'encoded dots, upper case', () => '/%2E%2E%2Fpackage.json' ],
    [ 'file in the repo root', () => '/..%2FREADME.md' ],
    [ 'nested', () => '/styles/..%2F..%2FREADME.md' ],
    [
      'far outside the repo',
      () => '/..%2F..%2F..%2F..%2F..%2F..%2Fetc%2Fpasswd'
    ],
  ];

  for (const [name, target] of ESCAPES) {
    test(`refuses an escape: ${name}`, async () => {
      const res = await rawGet(target());
      expect(res.status).toBe(403);
      expect(res.body).not.toContain('OUTSIDE-SRC');
      expect(res.body).not.toContain('"name": "the-dream-diaries"');
      expect(res.body).not.toContain('root:');
    });
  }

  test(
      'refuses backslash paths, even on systems where "\\" is a filename character',
      async () => {
        for (const target
                 of ['/..%5CREADME.md', '/styles%5C..%5C..%5CREADME.md',
                     '/index.html%5C']) {
          const res = await rawGet(target);
          expect(res.status, target).toBe(403);
        }
      });

  test('refuses a NUL byte in the path', async () => {
    expect((await rawGet('/index.html%00.png')).status).toBe(403);
  });

  test('answers malformed encoding with 400 and keeps running', async () => {
    expect((await rawGet('/%E0%A4%A')).status).toBe(400);
    expect((await rawGet('/')).status).toBe(200);
  });

  test('refuses a symlink inside src/ that points outside it', async () => {
    const res = await rawGet('/' + path.basename(link));
    expect(res.status).toBe(403);
    expect(res.body).not.toContain('OUTSIDE-SRC');
  });

  test('a sibling folder starting with "src" is refused, not served',
       async () => {
         const res =
             await rawGet(`/..%2F${path.basename(sibling)}%2Fsecret.txt`);
         expect(res.status).toBe(403);
       });
});
