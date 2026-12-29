// Minimal static server for the tests. Serves src/ the way GitHub Pages does
// after the Jekyll build: HTML files have their YAML front matter removed.
// Only files inside src/ are ever read (see tests/test-server.spec.js).
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', 'src');
const REAL_ROOT = fs.realpathSync(ROOT);
// TEST_PORT=0 picks a free port; the chosen port is printed on start.
const PORT = Number(process.env.TEST_PORT || 4173);
const TYPES = {
  '.html' : 'text/html; charset=utf-8',
  '.css' : 'text/css; charset=utf-8',
  '.js' : 'application/javascript; charset=utf-8',
  '.svg' : 'image/svg+xml',
  '.png' : 'image/png',
  '.ico' : 'image/x-icon',
};
const FRONT_MATTER = /^---\r?\n[\s\S]*?^---\r?\n/m;

/** True when `file` is `root` itself or somewhere below it. */
function isInside(root, file) {
  const rel = path.relative(root, file);
  return !rel.startsWith('..') && !path.isAbsolute(rel);
}

function send(res, status, text) {
  res.writeHead(status, {'Content-Type' : 'text/plain'}).end(text);
}

http.createServer((req, res) => {
      let pathname;
      try {
        pathname =
            decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      } catch (e) {
        send(res, 400, 'Bad request'); // malformed %-encoding
        return;
      }
      // Backslashes and NUL bytes are never part of a real site path, and a
      // backslash is a path separator on Windows.
      if (/[\\\0]/.test(pathname)) {
        send(res, 403, 'Forbidden');
        return;
      }
      let file = path.resolve(ROOT, '.' + pathname);
      // Lexical check: rejects "..", including siblings like "src-old/" that a
      // plain string-prefix check would let through.
      if (!isInside(ROOT, file)) {
        send(res, 403, 'Forbidden');
        return;
      }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        file = path.join(file, 'index.html');
      }
      // Canonical check: a symlink inside src/ must not lead outside it.
      let real;
      try {
        real = fs.realpathSync(file);
      } catch (e) {
        send(res, 404, 'Not found');
        return;
      }
      if (!isInside(REAL_ROOT, real)) {
        send(res, 403, 'Forbidden');
        return;
      }
      fs.readFile(real, (err, data) => {
        if (err) {
          send(res, 404, 'Not found');
          return;
        }
        const ext = path.extname(file);
        let body = data;
        if (ext === '.html') {
          body = data.toString('utf8').replace(FRONT_MATTER, '');
        }
        res.writeHead(200, {
             'Content-Type' : TYPES[ext] || 'application/octet-stream',
             'Cache-Control' : 'no-store'
           })
            .end(body);
      });
    })
    .listen(PORT, '127.0.0.1', function() {
      console.log(`Test server on http://127.0.0.1:${this.address().port}/`);
    });
