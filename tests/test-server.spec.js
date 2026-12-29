// The test server (tests/support/server.js) must only serve files from src/.
// It runs on developer machines, so a request must never read files outside
// src/, including sibling folders whose names start with "src".
const {test, expect} = require('./support/fixtures');
const {spawn} = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');

const REPO = path.join(__dirname, '..');
// A sibling of src/ whose name starts with "src": a plain string-prefix check
// on the resolved path would wrongly treat it as inside src/.
const SIBLING = path.join(REPO, 'src-guard-test');
let server;
let base;

/** Ask the OS for a free port. */
const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const {port} = s.address();
    s.close(() => resolve(port));
  });
});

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
    fs.mkdirSync(SIBLING, {recursive : true});
    fs.writeFileSync(path.join(SIBLING, 'secret.txt'), 'OUTSIDE-SRC');
    const port = await freePort();
    base = `http://127.0.0.1:${port}`;
    server = spawn(process.execPath,
                   [ path.join(__dirname, 'support', 'server.js') ],
                   {env : {...process.env, TEST_PORT : String(port)}});
    await new Promise((resolve, reject) => {
      const timer =
          setTimeout(() => reject(new Error('server did not start')), 10000);
      server.stdout.on('data', () => {
        clearTimeout(timer);
        resolve();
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
    fs.rmSync(SIBLING, {recursive : true, force : true});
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

  const ESCAPES = [
    '/..%2Fsrc-guard-test%2Fsecret.txt',     // sibling starting with "src"
    '/%2e%2e%2fsrc-guard-test%2fsecret.txt', // encoded dots, lower case
    '/..%2FREADME.md',                       // file in the repo root
    '/%2E%2E%2Fpackage.json',                // encoded dots, upper case
    '/styles/..%2F..%2FREADME.md',           // nested
    '/..%2F..%2F..%2Fetc%2Fpasswd',          // far outside the repo
    '/..%5CREADME.md',                       // backslash
  ];

  for (const target of ESCAPES) {
    test(`refuses ${target}`, async () => {
      const res = await rawGet(target);
      expect([ 403, 404 ]).toContain(res.status);
      expect(res.body).not.toContain('OUTSIDE-SRC');
      expect(res.body).not.toContain('Playwright');
      expect(res.body).not.toContain('root:');
    });
  }

  test('a sibling folder starting with "src" is refused, not served',
       async () => {
         const res = await rawGet('/..%2Fsrc-guard-test%2Fsecret.txt');
         expect(res.status).toBe(403);
       });
});
