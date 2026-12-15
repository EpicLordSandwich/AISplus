"""The mode the user picks is the mode the page shows, whatever the wallpaper: a photo in the
dark slot with a white tint must not turn the page light, and switching modes must keep working."""
import base64, json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
LIGHT = 'data:image/png;base64,' + base64.b64encode((HERE / 'fixtures/wall-light.png').read_bytes()).decode()
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    slot = {'dataUrl': LIGHT, 'dim': 40, 'tint': '#ffffff', 'stats': {'lo': '#d0c4dc', 'hi': '#f8eefa'}}
    store = {'local': {'settings': {'theme': 'classic', 'mode': 'dark'}, 'profile': {'background': {'dark': slot}}}, 'sync': {}}
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    page_file = HERE / 'fixtures' / '_wallpaper_mode.html'
    page_file.write_text(f'''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><main><div id="menitko"></div><p>Text</p></main></div></body></html>''')
    pg = b.new_page()
    pg.goto(page_file.as_uri())
    pg.wait_for_timeout(700)
    st = lambda: pg.evaluate("() => ({ mode: document.documentElement.getAttribute('data-ap-mode'), bg: document.documentElement.hasAttribute('data-ap-bg') })")
    SET = "async (m) => { const s = (await chrome.storage.local.get('settings')).settings; s.mode = m; await chrome.storage.local.set({ settings: s }); }"
    s0 = st()
    check(s0 == {'mode': 'dark', 'bg': True}, f'dark mode with the dark-slot photo stays dark {s0}')
    pg.evaluate(SET, 'light'); pg.wait_for_timeout(400)
    s1 = st()
    check(s1 == {'mode': 'light', 'bg': False}, f'switching to light shows light, without the photo {s1}')
    pg.evaluate(SET, 'dark'); pg.wait_for_timeout(400)
    s2 = st()
    check(s2 == {'mode': 'dark', 'bg': True}, f'switching back shows dark with the photo {s2}')
    b.close()
    page_file.unlink(missing_ok=True)
sys.exit(1 if fails else 0)
