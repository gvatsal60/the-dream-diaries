"""Unit tests for src/serve.py (run by tests/dev-server.spec.js).

Covers cases that are hard to reach over HTTP from Playwright, such as an HTML
file that cannot be read after the existence check.
"""

import functools
import http.client
import importlib.util
import os
import socket
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from unittest import mock

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src")
SERVE_PY = os.path.join(SRC, "serve.py")
SPEC = importlib.util.spec_from_file_location("serve", SERVE_PY)
assert SPEC and SPEC.loader
serve = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(serve)


class ServeTest(unittest.TestCase):
    """Starts the real handler on a free port for each test."""

    def setUp(self) -> None:
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), serve.handler)
        self.thread = threading.Thread(target=self.server.serve_forever)
        self.thread.start()

    def tearDown(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def get(
        self,
        path: str,
        headers: dict[str, str] | None = None,
        method: str = "GET",
    ):
        conn = http.client.HTTPConnection(
            "127.0.0.1", self.server.server_port, timeout=5
        )
        conn.request(method, path, headers=headers or {})
        res = conn.getresponse()
        body = res.read()
        conn.close()
        return res, body

    def test_strips_front_matter(self) -> None:
        res, body = self.get("/")
        self.assertEqual(res.status, 200)
        self.assertTrue(body.lstrip().lower().startswith(b"<!doctype html>"))
        self.assertIsNotNone(res.getheader("Last-Modified"))

    def test_unreadable_html_returns_404(self) -> None:
        real_open = open

        def failing_open(path, *args, **kwargs):  # type: ignore
            if str(path).endswith("index.html"):
                raise PermissionError("denied")
            return real_open(path, *args, **kwargs)

        with mock.patch("builtins.open", failing_open):
            res, _ = self.get("/index.html")
        self.assertEqual(res.status, 404)

    def test_revalidation_returns_304(self) -> None:
        res, _ = self.get("/")
        last_modified = res.getheader("Last-Modified")
        res, body = self.get("/", {"If-Modified-Since": last_modified})
        self.assertEqual(res.status, 304)
        self.assertEqual(body, b"")

    def test_older_copy_gets_the_page(self) -> None:
        old = "Mon, 01 Jan 2001 00:00:00 GMT"
        res, body = self.get("/", {"If-Modified-Since": old})
        self.assertEqual(res.status, 200)
        self.assertIn(b"<!DOCTYPE html>", body)

    def test_bad_date_is_ignored(self) -> None:
        res, _ = self.get("/", {"If-Modified-Since": "not a date"})
        self.assertEqual(res.status, 200)

    def test_if_none_match_wins(self) -> None:
        res, _ = self.get("/")
        headers = {
            "If-Modified-Since": res.getheader("Last-Modified"),
            "If-None-Match": '"x"',
        }
        res, _ = self.get("/", headers)
        self.assertEqual(res.status, 200)

    # ---- Negative cases -------------------------------------------------

    def test_missing_page_returns_404(self) -> None:
        res, _ = self.get("/does-not-exist.html")
        self.assertEqual(res.status, 404)

    def test_missing_directory_returns_404(self) -> None:
        res, _ = self.get("/no-such-dir/")
        self.assertEqual(res.status, 404)

    def test_cannot_escape_src(self) -> None:
        # README.md and src/serve.py's parent folder are outside src/.
        for path in (
            "/../README.md",
            "/..%2FREADME.md",
            "/%2e%2e/%2e%2e/etc/passwd",
            "/images/../../README.md",
        ):
            with self.subTest(path=path):
                res, body = self.get(path)
                self.assertEqual(res.status, 404)
                self.assertNotIn(b"Sapno Ki Rani", body[:200])

    def test_head_sends_headers_without_body(self) -> None:
        # Raw socket: http.client never reads a body for HEAD, so it could
        # not tell whether the server wrongly sent one.
        with socket.create_connection(
            ("127.0.0.1", self.server.server_port), timeout=5
        ) as sock:
            sock.sendall(b"HEAD / HTTP/1.0\r\nHost: x\r\n\r\n")
            raw = b""
            while chunk := sock.recv(65536):
                raw += chunk
        head, _, body = raw.partition(b"\r\n\r\n")
        self.assertTrue(head.startswith(b"HTTP/1.0 200"))
        self.assertIn(b"Last-Modified:", head)
        self.assertIn(b"Content-Length:", head)
        self.assertEqual(body, b"")

    def test_future_if_modified_since_still_304(self) -> None:
        future = "Fri, 01 Jan 2100 00:00:00 GMT"
        res, _ = self.get("/", {"If-Modified-Since": future})
        self.assertEqual(res.status, 304)

    def test_non_html_is_unchanged(self) -> None:
        for name in ("styles/style.css", "scripts/script.js"):
            with self.subTest(name=name):
                res, body = self.get("/" + name)
                self.assertEqual(res.status, 200)
                with open(os.path.join(SRC, name), "rb") as f:
                    self.assertEqual(body, f.read())


class FrontMatterEdgeCases(unittest.TestCase):
    """HTML files that must not be changed, served from a temp folder."""

    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        pages = {
            "plain.html": b"<!DOCTYPE html><p>no front matter</p>",
            "late.html": b"<!DOCTYPE html>\n---\n<p>rule</p>\n---\n",
            "unclosed.html": b"---\ntitle: x\n<!DOCTYPE html><p>open</p>",
            "only.html": b"---\n---\n<!DOCTYPE html><p>ok</p>",
        }
        for name, data in pages.items():
            with open(os.path.join(self.tmp.name, name), "wb") as f:
                f.write(data)
        self.pages = pages
        folder = self.tmp.name
        handler = functools.partial(serve.PagesHandler, directory=folder)
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.thread = threading.Thread(target=self.server.serve_forever)
        self.thread.start()

    def tearDown(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.tmp.cleanup()

    def fetch(self, name: str) -> bytes:
        conn = http.client.HTTPConnection(
            "127.0.0.1", self.server.server_port, timeout=5
        )
        conn.request("GET", "/" + name)
        body = conn.getresponse().read()
        conn.close()
        return body

    def test_page_without_front_matter_is_unchanged(self) -> None:
        self.assertEqual(self.fetch("plain.html"), self.pages["plain.html"])

    def test_dashes_later_in_the_page_are_kept(self) -> None:
        self.assertEqual(self.fetch("late.html"), self.pages["late.html"])

    def test_unclosed_front_matter_is_left_alone(self) -> None:
        body = self.fetch("unclosed.html")
        self.assertEqual(body, self.pages["unclosed.html"])

    def test_front_matter_is_removed_only_once(self) -> None:
        self.assertEqual(self.fetch("only.html"), b"<!DOCTYPE html><p>ok</p>")


if __name__ == "__main__":
    unittest.main()
