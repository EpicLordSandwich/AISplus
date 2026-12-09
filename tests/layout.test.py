"""Panel layouts on the home page are four different arrangements, and the settings picker saves them."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
GEOM = """() => Object.fromEntries(['ap-mail', 'ap-todo', 'ap-pomodoro', 'ap-schedule'].map((id) => { const e = document.getElementById(id); if (!e) return [id, null]; const r = e.getBoundingClientRect(); return [id, [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.bottom)]]; }).filter((x) => x[1]))"""
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    seen = {}
    CASES = {k: {'layout': k} for k in ['wide', 'side', 'two', 'stack']}
    CASES['order'] = {'layout': 'two', 'order': ['schedule', 'todo', 'mail', 'pomodoro']}
    CASES['bigTodo'] = {'layout': 'side', 'featured': 'todo'}
    CASES['bigMail'] = {'layout': 'wide', 'featured': 'mail', 'order': ['todo', 'schedule', 'pomodoro', 'mail']}
    for layout, ui in CASES.items():
        store = {'local': {'settings': {'theme': 'classic', 'ui': dict({'pomodoro': True}, **ui)}, 'profile': {'demo': True}}, 'sync': {}}
        f = HERE / 'fixtures' / '_layout.html'
        f.write_text(f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><main><div id="menitko"></div><div id="vsechny-polozky"></div></main></div></body></html>''')
        pg = b.new_page(viewport={'width': 1300, 'height': 900}); pg.goto(f.as_uri()); pg.wait_for_timeout(1200)
        g = pg.evaluate(GEOM); seen[layout] = g; pg.close(); f.unlink(missing_ok=True)
    w, s, t, k = seen['wide'], seen['side'], seen['two'], seen['stack']
    check(w['ap-schedule'][2] > w['ap-mail'][2] * 1.5 and w['ap-schedule'][1] >= w['ap-mail'][3], 'wide: schedule spans the width below the others')
    check(s['ap-schedule'][0] > s['ap-mail'][0] and s['ap-schedule'][1] == s['ap-mail'][1] and s['ap-todo'][0] == s['ap-mail'][0] and s['ap-todo'][1] > s['ap-mail'][1], 'side: schedule in the right column from the top, the rest stacked on the left')
    check(t['ap-mail'][2] == t['ap-todo'][2] == t['ap-schedule'][2] and t['ap-mail'][1] == t['ap-todo'][1], 'two: equal columns, schedule as one of them')
    check(len({v[0] for v in k.values()}) == 1 and k['ap-mail'][2] == k['ap-schedule'][2], 'stack: one column')
    o, bt, bm = seen['order'], seen['bigTodo'], seen['bigMail']
    check(o['ap-mail'][1] > o['ap-schedule'][1] and o['ap-mail'][0] == o['ap-schedule'][0] and o['ap-pomodoro'][0] == o['ap-todo'][0], 'order: mail and Pomodoro fall into the next row in the chosen order')
    check(o['ap-schedule'][0] < o['ap-todo'][0] and o['ap-schedule'][1] == o['ap-todo'][1], 'order: schedule and tasks side by side, schedule first')
    check(bt['ap-todo'][0] > bt['ap-mail'][0] and bt['ap-todo'][1] == bt['ap-mail'][1] and bt['ap-schedule'][0] == bt['ap-mail'][0], 'big panel: tasks in the right column, the rest on the left')
    check(bm['ap-mail'][2] > bm['ap-todo'][2] * 1.5 and bm['ap-mail'][1] >= bm['ap-todo'][3] and bm['ap-todo'][1] < bm['ap-schedule'][1] + 1 and bm['ap-todo'][0] < bm['ap-schedule'][0], 'big panel: mail full width below, tasks before schedule')
    pg = b.new_page()
    pg.add_init_script('window.__AP_STORE__ = {"local":{},"sync":{}};\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri() + '#domov'); pg.wait_for_timeout(400)
    opts = pg.evaluate("() => [...document.querySelectorAll('input[name=layout]')].map((r) => [r.value, r.checked])")
    check(opts == [['wide', True], ['side', False], ['two', False], ['stack', False]], f'picker offers four layouts, default checked {opts}')
    pg.click('label.layout-option:has(input[value=side])'); pg.wait_for_timeout(400)
    saved = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.ui.layout")
    check(saved == 'side', f'choosing one saves it ({saved})')
    pg.click('.panel-order li:nth-child(4) button[aria-label^="Posunúť vyššie"]'); pg.wait_for_timeout(400)
    order = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.ui.order")
    check(order == ['mail', 'todo', 'schedule', 'pomodoro'], f'moving a panel up saves the order {order}')
    check(pg.evaluate("() => document.querySelector('.panel-order li:first-child button[aria-label^=\"Posunúť vyššie\"]').disabled"), 'first panel cannot move up')
    pg.select_option('#featured', 'todo'); pg.wait_for_timeout(300)
    feat = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.ui.featured")
    check(feat == 'todo', f'big panel saved ({feat})')
    pg.click('label.layout-option:has(input[value=two])'); pg.wait_for_timeout(300)
    check(pg.evaluate("() => document.getElementById('featuredField').hidden"), 'big panel choice hidden for layouts without one')
    pg.locator('#ap-order-card, .order-picker').first.screenshot(path='/tmp/order-picker.png')
    pg.locator('.layout-picker').screenshot(path='/tmp/layout-picker.png')
    b.close()
sys.exit(1 if fails else 0)
