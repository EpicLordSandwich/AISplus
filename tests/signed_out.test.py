"""Signed out (outside /auth/ on an AIS host), AIS+ only restyles the page: no bell, no panels,
no quick links, no search or add buttons and no requests to AIS. Signed in, all of them run."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
STORE = {'local': {'settings': {'theme': 'classic', 'mode': 'light', 'ui': {'notifications': True, 'today': True, 'mail': True, 'todo': True, 'schedule': True}}, 'cache:mail': {'at': 1, 'items': []}}, 'sync': {}}
tags = '\n'.join(f'<script src="/{s}"></script>' for s in scripts)
PAGE = f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/build/ais-plus.css">
<script>window.__AP_STORE__ = {json.dumps(STORE)};</script><script src="/tests/chrome-stub.js"></script></head><body>
<div id="header"><div class="right"><div class="info" data-a="__SIGNED__"><div>14. 12. 2026</div></div></div></div>
<nav aria-label="breadcrumb"><ol class="breadcrumb"><li class="breadcrumb-item"><a href="/">Domov</a></li></ol></nav>
<div id="stranka"><main><div id="menitko"></div><div id="vsechny-polozky"></div></main></div>{tags}</body></html>'''
def serve(route, requests):
    url = route.request.url
    requests.append(url)
    path = url.split('is.stuba.sk', 1)[1].split('?')[0]
    f = ROOT / path.lstrip('/')
    if path.endswith('.js') or path.endswith('.css'):
        if f.is_file():
            return route.fulfill(body=f.read_bytes(), content_type='text/css' if path.endswith('.css') else 'text/javascript')
        return route.fulfill(status=404, body='')
    if path.startswith('/auth/posta') or path.startswith('/auth/katalog') or path.startswith('/auth/lide') or path.startswith('/auth/dok_server'):
        return route.fulfill(body='<html><body></body></html>', content_type='text/html')
    # AIS marks the header data-a="1" for a signed-in session and "0" otherwise, /auth/ included.
    return route.fulfill(body=PAGE.replace('__SIGNED__', '1' if path.startswith('/auth/') and 'signed-out' not in url else '0'), content_type='text/html')
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    for where, url, signed in [('signed out, root', 'https://is.stuba.sk/?lang=sk', False), ('login page', 'https://is.stuba.sk/system/login.pl', False), ('signed in', 'https://is.stuba.sk/auth/', True), ('signed out on /auth/', 'https://is.stuba.sk/auth/?signed-out', False)]:
        pg = b.new_page(viewport={'width': 1200, 'height': 800})
        reqs = []
        pg.route('https://is.stuba.sk/**', lambda r, _req, reqs=reqs: serve(r, reqs))
        pg.goto(url); pg.wait_for_timeout(1800)
        st = pg.evaluate("""() => ({
          theme: document.documentElement.getAttribute('data-ap-theme'),
          bell: document.querySelectorAll('.ap-notice-trigger').length,
          links: document.querySelectorAll('li.ap-links').length,
          panels: document.querySelectorAll('#ap-home .ap-panel, #ap-today, #ap-mail, #ap-todo').length,
          search: (() => { const b = document.querySelector('#ap-ctl [data-action="palette"]'); return !!b && !b.hidden; })(),
          settings: !!document.querySelector('#ap-ctl [data-action="settings"]'),
        })""")
        data = [u for u in reqs if '/auth/' in u and not u.endswith('/auth/') and u != url]
        if 'login' in url or 'signed-out' in url:
            check(st['theme'] == 'classic' and st['bell'] == 0 and st['links'] == 0 and not data, f'{where}: restyled only, nothing else {st} {data}')
            pg.close(); continue
        check(st['theme'] == 'classic', f'{where}: the theme is applied {st["theme"]}')
        if signed:
            check(st['bell'] == 1 and st['links'] == 1 and st['search'], f'{where}: bell, links and search are there {st}')
        else:
            check(st['bell'] == 0 and st['links'] == 0 and st['panels'] == 0 and not st['search'], f'{where}: no bell, links, panels or search {st}')
            check(st['settings'], f'{where}: the settings button stays')
            check(not data, f'{where}: nothing is requested from AIS {data}')
        pg.close()
sys.exit(1 if fails else 0)
