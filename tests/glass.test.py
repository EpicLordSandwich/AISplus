"""Cloud City scales its blur to the machine, and the theme picker shows both of its modes."""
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
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    store = {'local': {'settings': {'theme': 'cloudcity', 'mode': 'light', 'funUnlocked': True}}, 'sync': {}}
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    f = HERE / 'fixtures' / '_glass.html'
    f.write_text(f'''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><div id="vsechny-polozky"><div class="polozky-obal" id="sekce-1"><div class="ramecek-boky"><div><div class="polozky"><span class="sekce-nadpis"><b>K</b></span><ul><li><a href="#">x</a></li></ul></div></div></div></div></div></div></body></html>''')
    for cores, mem, want, blur in [(4, 8, 'low', 'none'), (6, 0, 'medium', 'blur(3px)'), (16, 16, 'high', 'blur(6px)')]:
        pg = b.new_page()
        pg.add_init_script(f"Object.defineProperty(navigator, 'hardwareConcurrency', {{ get: () => {cores} }}); Object.defineProperty(navigator, 'deviceMemory', {{ get: () => {mem or 'undefined'} }});")
        pg.goto(f.as_uri())
        pg.wait_for_timeout(600)
        st = pg.evaluate("() => ({ level: document.documentElement.getAttribute('data-ap-glass'), filter: getComputedStyle(document.querySelector('.polozky-obal')).backdropFilter })")
        check(st['level'] == want and st['filter'].startswith(blur), f'{cores} cores, {mem or "?"} GB: {st}')
        pg.close()
    f.unlink(missing_ok=True)
    pg = b.new_page()
    pg.add_init_script('window.__AP_STORE__ = ' + json.dumps({'local': {'settings': {'theme': 'classic', 'mode': 'dark', 'funUnlocked': True}}, 'sync': {}}) + ';\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri()); pg.wait_for_timeout(500)
    sw = pg.evaluate("() => [...document.querySelectorAll('.theme')].filter((t) => /Cloud City/.test(t.textContent)).map((t) => [...t.querySelectorAll('.swatches span')].map((s) => s.style.background))[0]")
    check(len(sw) == 6 and sw[0] == 'rgb(191, 230, 251)' and sw[3] == 'rgb(10, 15, 11)', f'picker shows the sky and Dark Aero, also in dark mode {sw[:4]}')
    gruv = pg.evaluate("() => [...document.querySelectorAll('.theme')].filter((t) => /Gruvbox/.test(t.textContent)).map((t) => [...t.querySelectorAll('.swatches span')].map((s) => s.style.background))[0]")
    check(len(gruv) == 6 and gruv[0] == 'rgb(249, 245, 215)' and gruv[3] == 'rgb(29, 32, 33)', f'Gruvbox picker shows light paper and dark charcoal palettes {gruv}')
    b.close()
sys.exit(1 if fails else 0)
