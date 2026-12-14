"""Shared setup for the browser tests: a local server for the repository, Chrome, a page shaped
like AIS with the extension's content scripts and the settings to start from, and check()."""
import json, os, pathlib, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT / 'tests'
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
SCRIPTS = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
TAGS = '\n'.join(f'<script src="/{s}"></script>' for s in SCRIPTS)

_fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: _fails.append(msg)
def done():
    sys.exit(1 if _fails else 0)

class _Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def log_message(self, *_): pass
_server = None
def base_url():
    global _server
    if not _server:
        _server = ThreadingHTTPServer(('127.0.0.1', 0), _Handler)
        threading.Thread(target=_server.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{_server.server_port}'

def ais_html(store, body, head=''):
    """A page with AIS's main regions, the AIS+ stylesheet, the storage stub and the content scripts."""
    return f'''<!doctype html><html><head><meta charset="utf-8">{head}<link rel="stylesheet" href="/build/ais-plus.css">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="/tests/chrome-stub.js"></script></head><body>
{body}{TAGS}</body></html>'''

def open_ais(browser, store, body, name='_page', query='', viewport=None, head=''):
    """Writes the page into the fixtures folder and opens it from the local server."""
    f = HERE / 'fixtures' / f'{name}.html'
    f.write_text(ais_html(store, body, head))
    pg = browser.new_page(viewport=viewport or {'width': 1300, 'height': 900})
    pg.goto(f'{base_url()}/tests/fixtures/{name}.html{query}')
    pg.wait_for_timeout(1500)
    return pg

def cleanup(*names):
    for n in names: (HERE / 'fixtures' / f'{n}.html').unlink(missing_ok=True)
