import http.server
import os

# Configuration
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "0"))
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

handler = lambda *args, **kwargs: http.server.SimpleHTTPRequestHandler(
    *args, directory=DIRECTORY, **kwargs
)

with http.server.ThreadingHTTPServer((HOST, PORT), handler) as server:
    print(f"Serving at http://localhost:{server.server_port}", flush=True)
    server.serve_forever()
