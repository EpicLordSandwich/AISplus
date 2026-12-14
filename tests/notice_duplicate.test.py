"""A leftover bell from an earlier script instance must not stay next to the current one."""
import json, os, pathlib, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def log_message(self, *_): pass
srv = ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    store = {'local': {'settings': {'theme': 'classic', 'ui': {'notifications': True}}}, 'sync': {}}
    tags = '\n'.join(f'<script src="/{s}"></script>' for s in scripts)
    f = HERE / 'fixtures' / '_dup.html'
    f.write_text(f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/build/ais-plus.css">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="/tests/chrome-stub.js"></script></head>
<body><div id="header"><div class="right"></div></div><div id="stranka"><main><div id="menitko"></div></main></div>
<button class="ap-ctl-btn ap-notice-trigger" id="stale">old</button><div class="ap-notice-overlay" id="staleov"></div>{tags}</body></html>''')
    pg = b.new_page(viewport={'width': 1200, 'height': 800}); pg.goto(f'http://127.0.0.1:{srv.server_port}/tests/fixtures/_dup.html'); pg.wait_for_timeout(1500)
    n = pg.evaluate("() => [document.querySelectorAll('.ap-notice-trigger').length, document.querySelectorAll('.ap-notice-overlay').length, !!document.getElementById('stale')]")
    check(n == [1, 1, False], f'one bell and one drawer, the stale ones are gone {n}')
    f.unlink(missing_ok=True)
sys.exit(1 if fails else 0)
