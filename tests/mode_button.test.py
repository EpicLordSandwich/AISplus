"""The header's light/dark button keeps working when a custom background is set, in every theme that accepts one."""
import base64, json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
IMG = 'data:image/png;base64,' + base64.b64encode((HERE / 'fixtures/wall-light.png').read_bytes()).decode()
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
slot = {'dataUrl': IMG, 'dim': 40, 'tint': '#ffffff', 'stats': {'lo': '#d0c4dc', 'hi': '#f8eefa'}}
BG = {'both': {'light': slot, 'dark': slot}, 'dark only': {'dark': slot}, 'light only': {'light': slot}}
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    for theme in ['classic', 'cloudcity', 'minimal']:
        for name, bg in BG.items():
            for start in ['light', 'dark']:
                store = {'local': {'settings': {'theme': theme, 'mode': start}, 'profile': {'background': bg}}, 'sync': {}}
                f = HERE / 'fixtures' / '_mode_button.html'
                f.write_text(f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>{tags}</head>
<body><div id="header"><div class="right"><div class="info">x</div></div></div><nav aria-label="breadcrumb"><ol class="breadcrumb"><li class="breadcrumb-item">a</li></ol></nav><div id="stranka"><main><p>Text</p></main></div></body></html>''')
                pg = b.new_page(viewport={'width': 1200, 'height': 700}); pg.goto(f.as_uri()); pg.wait_for_timeout(900)
                mode = lambda: pg.evaluate("() => document.documentElement.getAttribute('data-ap-mode')")
                btn = pg.locator('[data-action="mode"]')
                visible = btn.is_visible() if btn.count() else False
                m0 = mode()
                if visible:
                    btn.click(); pg.wait_for_timeout(500)
                m1 = mode()
                other = 'dark' if start == 'light' else 'light'
                check(visible and m0 == start and m1 == other, f'{theme}, background {name}, start {start}: button visible={visible}, {m0} -> {m1}')
                pg.close(); f.unlink(missing_ok=True)
    b.close()
sys.exit(1 if fails else 0)
