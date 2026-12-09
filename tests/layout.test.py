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
GEOM = """() => Object.fromEntries(['ap-mail', 'ap-todo', 'ap-pomodoro', 'ap-schedule'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [id, [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.bottom)]]; }))"""
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    seen = {}
    for layout in ['wide', 'side', 'two', 'stack']:
        store = {'local': {'settings': {'theme': 'classic', 'ui': {'layout': layout, 'pomodoro': True}}, 'profile': {'demo': True}}, 'sync': {}}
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
    pg = b.new_page()
    pg.add_init_script('window.__AP_STORE__ = {"local":{},"sync":{}};\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri() + '#domov'); pg.wait_for_timeout(400)
    opts = pg.evaluate("() => [...document.querySelectorAll('input[name=layout]')].map((r) => [r.value, r.checked])")
    check(opts == [['wide', True], ['side', False], ['two', False], ['stack', False]], f'picker offers four layouts, default checked {opts}')
    pg.click('label.layout-option:has(input[value=side])'); pg.wait_for_timeout(400)
    saved = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.ui.layout")
    check(saved == 'side', f'choosing one saves it ({saved})')
    pg.locator('.layout-picker').screenshot(path='/tmp/layout-picker.png')
    b.close()
sys.exit(1 if fails else 0)
