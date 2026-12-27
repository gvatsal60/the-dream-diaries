import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

# Configuration
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "0"))
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

# Serve files from src/, wherever the script is run from
handler = partial(SimpleHTTPRequestHandler, directory=DIRECTORY)

with ThreadingHTTPServer((HOST, PORT), handler) as server:
    print(f"Serving at http://localhost:{server.server_port}", flush=True)
    server.serve_forever()
