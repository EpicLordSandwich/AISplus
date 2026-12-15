"""Content scripts on a fixture page: the wallpaper of the picked mode is shown with that mode's
palette, and the settings page's advice holds: at the dim it names, the text reads.
Usage: wallpaper_page.test.py [extension-root]  (defaults to the working copy)."""
import base64, json, pathlib, sys
from PIL import Image
import os
from playwright.sync_api import sync_playwright
# CHROME=/path/to/chrome uses an installed browser instead of Playwright's own.
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
manifest = json.loads((ROOT / 'manifest.json').read_text())
scripts = manifest['content_scripts'][0]['js']

def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    r, g, b = map(ch, c)
    return .2126 * r + .7152 * g + .0722 * b
def ratio(a, b):
    x, y = lum(a), lum(b)
    return (max(x, y) + .05) / (min(x, y) + .05)
def hexrgb(h):
    h = h.strip().lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def average(png):
    im = Image.open(png).convert('RGB').resize((48, 48))
    px = list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())
    return tuple(sum(p[i] for p in px) / len(px) for i in range(3))
def advised_dim(settings, slot):
    import subprocess
    js = ("const vm=require('vm'),fs=require('fs');const ctx={console};ctx.self=ctx;vm.createContext(ctx);"
          "for(const f of ['src/core/ap.js','src/core/themes.js','src/core/components.js','src/core/settings.js'])vm.runInContext(fs.readFileSync(process.argv[1]+'/'+f,'utf8'),ctx);"
          "const AP=ctx.AP;const a=AP.wallpaperAdvice(AP.compute(AP.normalize(JSON.parse(process.argv[2]))),JSON.parse(process.argv[3]));"
          "console.log(JSON.stringify(a&&!a.ok?a.needDim:null));")
    out = subprocess.run(['node', '-e', js, str(ROOT), json.dumps(settings), json.dumps(slot)], capture_output=True, text=True, check=True).stdout
    return json.loads(out)
def extremes(png):
    im = Image.open(png).convert('RGB').resize((48, 48))
    px = sorted(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata(), key=lum)
    t = max(1, round(len(px) / 10))
    avg = lambda L: tuple(sum(p[i] for p in L) / len(L) for i in range(3))
    return avg(px[:t]), avg(px[-t:])

CASES = [
    # (name, settings, which picture, expected palette)
    ('dark picture, light mode', {'theme': 'classic', 'mode': 'light'}, 'wall-dark', 'light'),
    ('light picture, dark mode', {'theme': 'classic', 'mode': 'dark'}, 'wall-light', 'dark'),
    ('light picture, light mode', {'theme': 'classic', 'mode': 'light'}, 'wall-light', 'light'),
    ('Cloud City, dark picture, light mode', {'theme': 'cloudcity', 'mode': 'light'}, 'wall-dark', 'light'),
]
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    for name, settings, pic, want in CASES:
        data_url = 'data:image/png;base64,' + base64.b64encode((HERE / 'fixtures' / f'{pic}.png').read_bytes()).decode()
        lo, hi = extremes(HERE / 'fixtures' / f'{pic}.png')
        hexc = lambda c: '#%02x%02x%02x' % tuple(round(v) for v in c)
        # The options page measures a picture on upload; the same measurement is stored here.
        mean = average(HERE / 'fixtures' / f'{pic}.png')
        slot = {'dataUrl': data_url, 'dim': 20, 'stats': {'lo': hexc(lo), 'hi': hexc(hi), 'mean': hexc(mean)}}
        store = {'local': {'settings': settings, 'profile': {'background': {'light': slot, 'dark': slot}}}, 'sync': {}}
        # The dim the settings page would offer for this picture.
        need = advised_dim(settings, slot)
        if need is not None: slot['dim'] = need
        tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
        html = f'''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><main><div id="menitko"></div><table><tr><td id="cell">Zoznam predmetov</td></tr></table></main></div></body></html>'''
        page_file = HERE / 'fixtures' / '_wallpaper_page.html'
        page_file.write_text(html)
        pg = b.new_page(viewport={'width': 800, 'height': 400})
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(page_file.as_uri())
        pg.wait_for_timeout(1500)
        st = pg.evaluate("""() => { const r = document.documentElement, cs = getComputedStyle(r);
          return { mode: r.getAttribute('data-ap-mode'), bg: r.hasAttribute('data-ap-bg'), tint: cs.getPropertyValue('--bg'),
                   dim: cs.getPropertyValue('--ap-bg-dim'), text: getComputedStyle(document.getElementById('cell')).color }; }""")
        pg.close()
        k = float(st['dim'].strip().rstrip('%') or 0) / 100
        tint = hexrgb(st['tint'])
        text = tuple(int(x) for x in st['text'][st['text'].index('(') + 1:-1].split(',')[:3])
        worst = ratio(text, tuple(c + (t - c) * k for c, t in zip(mean, tint)))
        why = []
        if not st['bg']: why.append('wallpaper not applied')
        if st['mode'] != want: why.append(f"palette {st['mode']}, expected {want}")
        if worst < 4.5: why.append(f'text contrast {worst:.2f}:1')
        if errors: why.append('errors: ' + '; '.join(errors[:3]))
        print(f"{'FAIL' if why else 'ok  '} {name}: palette={st['mode']} contrast={worst:.2f}:1 {'; '.join(why)}")
        if why: fails.append(name)
    b.close()
(HERE / 'fixtures' / '_wallpaper_page.html').unlink(missing_ok=True)
sys.exit(1 if fails else 0)
