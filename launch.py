"""Serve only application assets on the PC loopback interface."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os
import zotero_bridge
import webbrowser

PUBLIC = {'/', '/index.html', '/app.js', '/marc.js', '/qr.js', '/style.css', '/books.svg', '/ui.css', '/ui.js', '/pdf.mjs', '/pdf.worker.mjs', '/epub.mjs', '/sw.js'}
HOST = '127.0.0.1'
PORT = 8765

class StaticApp(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}
    def do_GET(self):
        if self.path.startswith('/zotero/'):
            return zotero_bridge.serve(self)
        return super().do_GET()

    def send_head(self):
        if self.headers.get('Host') != f'{HOST}:{PORT}' or urlsplit(self.path).path not in PUBLIC:
            self.send_error(404)
            return None
        return super().send_head()

if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parent)
    with ThreadingHTTPServer((HOST, PORT), StaticApp) as server:
        url = f'http://{HOST}:{PORT}/'
        print(url, ' - Giu cua so nay mo. Nhan Ctrl+C de dung.')
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
