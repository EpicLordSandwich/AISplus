"""Options page: the wallpaper card only shows for general themes; each mode has its own slot."""
import json, pathlib, sys
import os
from playwright.sync_api import sync_playwright
# CHROME=/path/to/chrome uses an installed browser instead of Playwright's own.
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(__file__).resolve().parent.parent
HERE = pathlib.Path(__file__).resolve().parent
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1200, 'height': 900})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    store = {'local': {'settings': {'theme': 'classic', 'mode': 'light'}}, 'sync': {}}
    pg.add_init_script('window.__AP_STORE__ = ' + json.dumps(store) + ';\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri())
    pg.wait_for_timeout(500)
    vis = lambda: pg.evaluate("() => !document.getElementById('bgCard').hidden")
    check(vis(), 'card visible for a general theme')
    pg.set_input_files('#bgFile-light', str(HERE / 'fixtures/wall-dark.png'))
    pg.wait_for_function("() => !document.getElementById('bgPreview-light').hidden", timeout=5000)
    pg.wait_for_timeout(300)
    st = pg.evaluate("""async () => ({ light: document.getElementById('bgStatus-light').textContent,
       dark: document.getElementById('bgStatus-dark').textContent,
       profile: (await chrome.storage.local.get('profile')).profile.background })""")
    print('     light status:', st['light'])
    check('svetlý text' in st['light'], 'dark picture in the light slot announces light text')
    check(st['profile']['light']['stats'] is not None and st['profile']['light']['dataUrl'].startswith('data:image/'), 'picture stored with measurements')
    check(st['profile']['dark']['dataUrl'] == '', 'dark slot stays empty')
    check(st['dark'] == 'Žiadne vlastné pozadie.', 'dark slot shows no picture')
    for th in ['crt', 'none', 'nostalgia', 'console06']:
        pg.evaluate("async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }", th)
        pg.wait_for_timeout(250)
        check(not vis(), f'card hidden for {th}')
    pg.evaluate("async () => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = 'minimal'; await chrome.storage.local.set({ settings: s }); }")
    pg.wait_for_timeout(250)
    check(vis(), 'card back for minimal')
    for th in ['cloudcity', 'frosted']:
        pg.evaluate("async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }", th)
        pg.wait_for_timeout(250)
        check(vis(), f'card visible for the glass theme {th}')
    check(not errors, 'no page errors ' + '; '.join(errors[:3]))
    b.close()
sys.exit(1 if fails else 0)
