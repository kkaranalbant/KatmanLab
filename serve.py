from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class LabHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".woff": "font/woff",
        ".bin": "application/octet-stream",
    }


if __name__ == "__main__":
    root = Path(__file__).resolve().parent / "dist"
    handler = partial(LabHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 8000), handler) as server:
        print("KatmanLab  http://127.0.0.1:8000")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
