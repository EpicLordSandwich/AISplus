"""Dashboard layout geometry and the interactive in-tile placement editor."""
import json, os, pathlib, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
GEOM = """() => Object.fromEntries(['ap-today','ap-mail','ap-todo','ap-pomodoro','ap-schedule'].map((id) => { const e = document.getElementById(id); if (!e) return [id, null]; const r = e.getBoundingClientRect(); return [id, [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.bottom)]]; }).filter((x) => x[1]))"""
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs): super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, *_): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}'
try:
  with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    tags = '\n'.join(f'<script src="/{s}"></script>' for s in scripts)
    seen = {}
    default_order = ['today', 'mail', 'schedule', 'todo', 'pomodoro']
    CASES = {k: {'layout': k, 'order': default_order} for k in ['wide', 'side', 'two', 'stack']}
    CASES['order'] = {'layout': 'two', 'order': ['today', 'todo', 'mail', 'schedule', 'pomodoro', 'notifications']}
    for layout, ui in CASES.items():
        store = {'local': {'settings': {'theme': 'classic', 'ui': dict({'pomodoro': True, 'today': True, 'mail': True, 'todo': True, 'schedule': True, 'notifications': True, 'notificationTile': False}, **ui)}, 'profile': {'demo': True}}, 'sync': {}}
        f = HERE / 'fixtures' / '_layout.html'
        f.write_text(f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/build/ais-plus.css">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="/tests/chrome-stub.js"></script>
{tags}</head><body><div id="stranka"><main><div id="menitko"></div><div id="vsechny-polozky"></div></main></div></body></html>''')
        pg = b.new_page(viewport={'width': 1300, 'height': 900}); pg.goto(BASE + '/tests/fixtures/_layout.html'); pg.wait_for_timeout(1000)
        seen[layout] = pg.evaluate(GEOM)
        if layout == 'wide': pg.screenshot(path='/tmp/aisplus-layout-wide.png', full_page=True)
        pg.close(); f.unlink(missing_ok=True)
    w, side, two, stack = seen['wide'], seen['side'], seen['two'], seen['stack']
    check(w['ap-schedule'][2] > w['ap-mail'][2] * 1.5 and w['ap-schedule'][1] > w['ap-mail'][1], 'wide: third panel is the single full-width main tile')
    check(side['ap-schedule'][0] > side['ap-today'][0] and side['ap-schedule'][1] == side['ap-today'][1] and side['ap-mail'][0] == side['ap-today'][0] and side['ap-todo'][0] == side['ap-today'][0] and side['ap-todo'][1] > side['ap-mail'][1], 'side: third panel sits in the right column; other panels stack left')
    check(two['ap-mail'][2] == two['ap-schedule'][2] and two['ap-mail'][0] != two['ap-schedule'][0], 'two: all panels use equal-width columns')
    check(len({v[0] for v in stack.values()}) == 1 and len({v[2] for v in stack.values()}) == 1, 'stack: all panels use one full-width column')
    check('ap-notifications' not in w, 'notification dashboard tile is absent when the opt-in tile setting is off')
    check(seen['order']['ap-todo'][1] < seen['order']['ap-mail'][1], 'changing the third slot changes which panel is the main tile')

    pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.add_init_script('window.__AP_STORE__ = {"local":{},"sync":{}};\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto(BASE + '/options/options.html#domov'); pg.wait_for_timeout(400)
    opts = pg.evaluate("() => [...document.querySelectorAll('input[name=layout]')].map((r) => [r.value, r.checked])")
    check(opts == [['wide', True], ['side', False], ['two', False], ['stack', False]], f'picker offers four layouts with wide default ({opts})')
    check(pg.locator('#layoutEditor .home-layout-tile').count() == 4, 'editor starts with four enabled home panels (Pomodoro stays optional)')
    check(pg.locator('#layoutEditor .home-layout-tile select option:disabled').count() == 0, 'tile selectors stay directly editable')
    pg.screenshot(path='/tmp/aisplus-layout-editor.png', full_page=True)
    pg.click('label.layout-option:has(input[value=side])'); pg.wait_for_timeout(300)
    check(pg.locator('#layoutEditor').get_attribute('data-layout') == 'side', 'the preview mirrors the selected side layout')
    pg.locator('#layoutEditor .home-layout-tile select').nth(2).select_option('todo'); pg.wait_for_timeout(300)
    order = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.ui.order")
    check(order[2] == 'todo' and order[3] == 'schedule', f'choosing a tile swaps positions and saves the panel order ({order})')
    check(pg.locator('#panelOrder, #featured, #featuredField, #notificationTile').count() == 0, 'separate order list, featured-panel and notification tile controls are removed')
    b.close()
finally:
  server.shutdown()
sys.exit(1 if fails else 0)
