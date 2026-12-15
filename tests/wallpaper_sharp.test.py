"""A custom wallpaper keeps the sharpness of the screen it is shown on: a picture that already fits
is stored untouched, a bigger one is scaled to the screen (not to a fixed 1920 px), and the picture
is never written into the page's own localStorage."""
import base64, json, os, pathlib, sys
from PIL import Image
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
big = pathlib.Path('/tmp/_big-wall.png')
if not big.exists():
    Image.effect_noise((3000, 2000), 64).convert('RGB').save(big)
small = HERE / 'fixtures' / 'wall-small.jpg'
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}, screen={'width': 2560, 'height': 1440}, device_scale_factor=1)
    pg.add_init_script('window.__AP_STORE__ = ' + json.dumps({'local': {'settings': {'theme': 'classic', 'mode': 'light'}}, 'sync': {}}) + ';\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri()); pg.wait_for_timeout(400)
    stored = lambda: pg.evaluate("async () => (await chrome.storage.local.get('profile')).profile.background.light.dataUrl")
    size = lambda u: pg.evaluate("(u) => new Promise((r) => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.src = u; })", u)
    pg.set_input_files('#bgFile-light', str(big)); pg.wait_for_function("() => (document.getElementById('bgStatus-light').textContent || '').includes(':1')", timeout=20000)
    u = stored(); s = size(u)
    # Pure noise cannot be compressed, so it is scaled until it fits under Chromium's 2 MB limit
    # for a CSS custom property; a real photo of this size fits at full size.
    check(len(u) <= 1900000 and s[0] >= 1500 and abs(s[0] / s[1] - 1.5) < 0.01, f'a huge picture is stored small enough to show, aspect kept {s} {len(u)}')
    pg.set_input_files('#bgFile-light', str(small)); pg.wait_for_timeout(1500)
    u = stored()
    check(u == 'data:image/jpeg;base64,' + base64.b64encode(small.read_bytes()).decode(), 'a picture that fits is stored byte for byte')
    pg.close()

    # On the AIS page the wallpaper shows, but the boot cache in AIS's localStorage stays small.
    slot = {'dataUrl': 'data:image/jpeg;base64,' + base64.b64encode(small.read_bytes()).decode(), 'dim': 30}
    store = {'local': {'settings': {'theme': 'classic'}, 'profile': {'background': {'light': slot}}}, 'sync': {}}
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    f = HERE / 'fixtures' / '_sharp.html'
    f.write_text(f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><main><div id="menitko"></div><p>x</p></main></div></body></html>''')
    pg = b.new_page(); pg.goto(f.as_uri()); pg.wait_for_timeout(700)
    st = pg.evaluate("() => ({ bg: document.documentElement.style.getPropertyValue('--ap-bg-image').startsWith('url(\"data:image/jpeg'), boot: (localStorage.getItem('ap:boot') || '').length, hasImg: (localStorage.getItem('ap:boot') || '').includes('data:image') })")
    check(st['bg'], 'the wallpaper is applied on the page')
    check(not st['hasImg'] and 0 < st['boot'] < 20000, f'the boot cache holds no picture ({st["boot"]} chars)')
    pg.close()

    # By default the wallpaper is for the dashboard only: a detail page keeps the plain surface.
    for name, body, want in [('detail page', '<div id="stranka"><main><p>x</p></main></div>', False),
                             ('dashboard', '<div id="stranka"><main><div id="menitko"></div></main></div>', True)]:
        store = {'local': {'settings': {'theme': 'classic'}, 'profile': {'background': {'light': slot, 'glass': True}}}, 'sync': {}}
        f.write_text(f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
</head><body>{body}{tags}</body></html>''')
        pg = b.new_page(); pg.goto(f.as_uri()); pg.wait_for_timeout(700)
        got = pg.evaluate("() => [document.documentElement.hasAttribute('data-ap-bg'), document.documentElement.hasAttribute('data-ap-bg-glass')]")
        check(got == [want, want], f'{name}: wallpaper and glass {"on" if want else "off"} (dashboard only) {got}')
        pg.close()
    pg.close(); f.unlink(missing_ok=True)
    b.close()
sys.exit(1 if fails else 0)
