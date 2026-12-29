// Minimal static server for the tests. Serves src/ the way GitHub Pages does
// after the Jekyll build: HTML files have their YAML front matter removed.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', 'src');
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

http.createServer((req, res) => {
      const url = new URL(req.url, 'http://localhost');
      let file = path.resolve(ROOT, '.' + decodeURIComponent(url.pathname));
      // Reject anything outside src/, including siblings like "src-old/"
      // that a plain string-prefix check would let through.
      const rel = path.relative(ROOT, file);
      if (rel.startsWith('..') || path.isAbsolute(rel)) {
        res.writeHead(403).end();
        return;
      }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        file = path.join(file, 'index.html');
      }
      fs.readFile(file, (err, data) => {
        if (err) {
          res.writeHead(404, {'Content-Type' : 'text/plain'}).end('Not found');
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
    .listen(PORT, '127.0.0.1',
            () => console.log(`Test server on http://127.0.0.1:${PORT}/`));
