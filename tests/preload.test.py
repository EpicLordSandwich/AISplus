"""Document server preload: the rules are added on AIS pages, and Chrome really prerenders the page."""
import http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
hits = []
reports = []
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        sec = self.headers.get('Sec-Purpose', '')
        if self.path.startswith('/report'):
            reports.append(self.path.split('?')[1]); self.send_response(204); self.end_headers(); return
        if self.path.startswith('/auth/dok_server/'):
            hits.append((self.path, sec)); body = '<!doctype html><title>Dokumenty</title><h1>Dokumenty</h1><script>fetch("/report?pre=" + document.prerendering); document.addEventListener("prerenderingchange", () => fetch("/report?activated"));</script>'
        elif self.path.startswith('/ap/'):
            f = ROOT / self.path[4:].split('?')[0]
            if not f.is_file(): f = HERE / self.path[4:].split('?')[0]
            self.send_response(200); self.send_header('Content-Type', {'.js': 'text/javascript', '.css': 'text/css'}.get(f.suffix, 'application/octet-stream')); self.end_headers(); self.wfile.write(f.read_bytes()); return
        else:
            store = {'local': {'settings': {'theme': 'classic'}, 'profile': {}}, 'sync': {}}
            tags = '\n'.join(f'<script src="/ap/{s}"></script>' for s in scripts)
            body = f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/ap/build/ais-plus.css"><script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="/ap/chrome-stub.js"></script>{tags}</head>
<body><div id="stranka"><main><div id="menitko"></div><a id="docs" href="/auth/dok_server/nove_dok.pl?lang=sk">Dokumenty</a><script>if (location.hash === '#go') setTimeout(() => document.getElementById('docs').click(), 3000);</script></main></div></body></html>'''
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers(); self.wfile.write(body.encode())
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH)
    pg = b.new_page()
    pg.goto(base + '/auth/index.pl'); pg.wait_for_timeout(2500)
    rules = pg.evaluate("() => { const s = document.getElementById('ap-preload'); return s ? [s.type, JSON.parse(s.textContent)] : null; }")
    check(rules and rules[0] == 'speculationrules', f'rules added on a regular AIS page {rules}')
    pre = [h for h in hits if 'prerender' in h[1]]
    check(bool(pre), f'Chrome fetched the document page ahead as a prerender {hits}')
    pg.goto(base + '/auth/dok_server/slozka.pl'); pg.wait_for_timeout(500)
    check(pg.evaluate("() => !document.getElementById('ap-preload')"), 'no rules on the document pages themselves')
    pg.close()
    b.close()
# Prerendering is switched off while DevTools is attached (as it is under Playwright), so the
# real behaviour is checked in a plain Chrome that nothing drives: the page clicks the link itself.
import subprocess, tempfile, time
hits.clear(); reports.clear()
chrome = os.environ.get('CHROME') or 'google-chrome'
with tempfile.TemporaryDirectory() as prof:
    proc = subprocess.Popen([chrome, '--headless=new', '--no-sandbox', '--user-data-dir=' + prof, '--no-first-run', base + '/auth/index.pl#go'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(9); proc.terminate()
    try: proc.wait(10)
    except Exception: proc.kill()
check('pre=true' in reports, f'the document page ran as a prerender {reports}')
check('activated' in reports, f'the click activated the prerendered page {reports}')
clicked = [h for h in hits if 'nove_dok.pl' in h[0]]
check(len(clicked) == 1, f'the clicked page was requested once, not again on the click {hits}')
srv.shutdown()
sys.exit(1 if fails else 0)
