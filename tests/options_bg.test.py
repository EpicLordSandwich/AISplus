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
    pg.goto((ROOT / 'options/options.html').as_uri() + '#pozadie')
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
    check('čitateľný' in st['light'], 'the light slot says how the text reads')
    # At no dim the dark picture shows through: the advice names a dim and one click sets it.
    pg.evaluate("() => { const r = document.getElementById('bgDim-light'); r.value = 0; r.dispatchEvent(new Event('input')); }")
    pg.wait_for_timeout(500)
    status = pg.evaluate("() => document.getElementById('bgStatus-light').textContent")
    fix = pg.evaluate("() => { const b = document.getElementById('bgFix-light'); return b.hidden ? '' : b.textContent; }")
    print('     at 0 %:', status, '|', fix)
    check('od sýtosti' in status and fix.startswith('Nastaviť'), 'advice names the dim and offers to set it')
    pg.click('#bgFix-light')
    pg.wait_for_timeout(400)
    after = pg.evaluate("async () => ({ dim: (await chrome.storage.local.get('profile')).profile.background.light.dim, status: document.getElementById('bgStatus-light').textContent })")
    check(fix.endswith(str(after['dim']) + ' %') and 'dobre čitateľný (' in after['status'], f'one click sets {after["dim"]} % and the text reads')
    mode = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.mode")
    check(mode == 'light', 'the mode is left alone')
    check(st['profile']['light']['stats'] is not None and st['profile']['light']['dataUrl'].startswith('data:image/'), 'picture stored with measurements')
    check(st['profile']['dark']['dataUrl'] == '', 'dark slot stays empty')
    check(st['dark'] == 'Žiadne vlastné pozadie.', 'dark slot shows no picture')
    for th in ['crt', 'none', 'nostalgia', 'console06']:
        pg.evaluate("async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }", th)
        pg.wait_for_timeout(250)
        note = pg.evaluate("() => { const n = document.getElementById('bgSupportNote'); return n.hidden ? '' : n.textContent; }")
        check(vis() and 'zachovaný' in note, f'card stays, with a note that the picture is kept, for {th}')
    pg.evaluate("async () => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = 'minimal'; await chrome.storage.local.set({ settings: s }); }")
    pg.wait_for_timeout(250)
    check(vis(), 'card back for minimal')
    for th in ['cloudcity']:
        pg.evaluate("async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }", th)
        pg.wait_for_timeout(250)
        check(vis(), f'card visible for the glass theme {th}')
    check(not errors, 'no page errors ' + '; '.join(errors[:3]))
    b.close()
sys.exit(1 if fails else 0)
