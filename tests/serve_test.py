"""Unit tests for src/serve.py (run by tests/dev-server.spec.js).

Covers cases that are hard to reach over HTTP from Playwright, such as an HTML
file that cannot be read after the existence check.
"""

import http.client
import importlib.util
import os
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

    def get(self, path: str, headers: dict[str, str] | None = None):
        conn = http.client.HTTPConnection(
            "127.0.0.1", self.server.server_port, timeout=5
        )
        conn.request("GET", path, headers=headers or {})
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


if __name__ == "__main__":
    unittest.main()
