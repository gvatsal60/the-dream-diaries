"""Local preview server for the site (used by ``make serve``).

GitHub Pages builds ``src/`` with Jekyll, which removes the YAML front matter
(the ``---`` block) from the top of HTML files. This server does the same, so
the local preview renders exactly like the live site instead of falling into
quirks mode.
"""

import datetime
import email.utils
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
        try:
            with open(path, "rb") as f:
                mtime = os.fstat(f.fileno()).st_mtime
                raw = f.read()
        except OSError:
            # Unreadable, or removed after the isfile() check: same 404 the
            # standard handler would send.
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return None
        last_modified = int(mtime)
        stamp = self.date_time_string(last_modified)
        if self._not_modified_since(last_modified):
            self.send_response(HTTPStatus.NOT_MODIFIED)
            self.send_header("Last-Modified", stamp)
            self.end_headers()
            return None
        body = FRONT_MATTER.sub(b"", raw, count=1)
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Last-Modified", stamp)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)
        return None

    def _not_modified_since(self, last_modified: int) -> bool:
        """True when If-Modified-Since says the client copy is current.

        Follows the standard handler: ignored when If-None-Match is present
        or the date cannot be parsed.
        """
        header = self.headers.get("If-Modified-Since")
        if not header or "If-None-Match" in self.headers:
            return False
        try:
            since = email.utils.parsedate_to_datetime(header)
        except (TypeError, ValueError, IndexError, OverflowError):
            return False
        if since.tzinfo is None:
            since = since.replace(tzinfo=datetime.UTC)
        return last_modified <= since.timestamp()


# Serve files from src/, wherever the script is run from
handler = partial(PagesHandler, directory=DIRECTORY)

if __name__ == "__main__":
    with ThreadingHTTPServer((HOST, PORT), handler) as server:
        print(f"Serving at http://localhost:{server.server_port}", flush=True)
        server.serve_forever()
