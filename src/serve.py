"""Local preview server for the site (used by ``make serve``).

GitHub Pages builds ``src/`` with Jekyll, which removes the YAML front matter
(the ``---`` block) from the top of HTML files. This server does the same, so
the local preview renders exactly like the live site instead of falling into
quirks mode.
"""

import os
import re
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

# Configuration
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "0"))
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

# A front matter block: "---" on the first line, up to the next "---" line.
FRONT_MATTER_RE = rb"\A---\r?\n.*?^---[ \t]*\r?\n"
FRONT_MATTER = re.compile(FRONT_MATTER_RE, re.DOTALL | re.MULTILINE)


class PagesHandler(SimpleHTTPRequestHandler):
    """Static file handler that strips Jekyll front matter from HTML."""

    def send_head(self):  # type: ignore[no-untyped-def]
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            # Let the base class handle redirects ("/dir" -> "/dir/") first.
            if not self.path.split("?", 1)[0].endswith("/"):
                return super().send_head()
            path = os.path.join(path, "index.html")
        if not path.endswith((".html", ".htm")) or not os.path.isfile(path):
            return super().send_head()
        with open(path, "rb") as f:
            body = FRONT_MATTER.sub(b"", f.read(), count=1)
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)
        return None


# Serve files from src/, wherever the script is run from
handler = partial(PagesHandler, directory=DIRECTORY)

if __name__ == "__main__":
    with ThreadingHTTPServer((HOST, PORT), handler) as server:
        print(f"Serving at http://localhost:{server.server_port}", flush=True)
        server.serve_forever()
