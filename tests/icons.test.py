"""Own card icons: replaced inside the icon's svg in every theme, recorded for the settings page,
and uploaded on the settings page (PNG, SVG without a size; other types and big files refused)."""
import base64, json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
RED = 'data:image/png;base64,' + base64.b64encode((HERE / 'fixtures/icon-red.png').read_bytes()).decode()
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
def card(i):
    return f'''<div id="sekce-{i}" class="polozky-obal"><div class="menu-drzak"></div><div class="ramecek-boky"><div>
<div class="polozky-obr"><svg viewBox="0 0 48 48" style="width:48px;height:48px"><use href="#ic-{i}"></use></svg></div>
<div class="polozky prostor-ikona"><span class="sekce-nadpis"><b>Karta {i}</b></span>&nbsp;&nbsp;<ul><li><a href="#">Odkaz</a></li></ul></div></div></div></div>'''
SPRITE = '<svg style="display:none"><symbol id="ic-1" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#1e88e5"/></symbol><symbol id="ic-2" viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" fill="#43a047"/></symbol></svg>'
SET = "async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }"
STATE = """() => [1, 2].map((i) => { const svg = document.querySelector('#sekce-' + i + ' .polozky-obr svg'); const img = svg.querySelector('image.ap-icon-img');
  const r = svg.getBoundingClientRect(); const use = svg.querySelector('use');
  const original = [...svg.children].filter((n) => !n.classList.contains('ap-icon-img'));
  return { img: img ? img.getAttribute('href') : '', useShown: getComputedStyle(use).display !== 'none',
    originalsHidden: original.every((n) => getComputedStyle(n).display === 'none' && getComputedStyle(n).visibility === 'hidden'),
    customVisible: !!img && getComputedStyle(img).display !== 'none' && getComputedStyle(img).visibility !== 'hidden',
    w: Math.round(r.width), h: Math.round(r.height) }; })"""
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    # ---------- on the AIS page ----------
    store = {'local': {'settings': {'theme': 'classic'}, 'profile': {'icons': {'sekce-1': RED}}}, 'sync': {}}
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    page_file = HERE / 'fixtures' / '_icons.html'
    page_file.write_text(f'''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body>{SPRITE}<div id="stranka"><div id="vsechny-polozky">{card(1)}{card(2)}</div></div></body></html>''')
    pg = b.new_page()
    pg.goto(page_file.as_uri())
    pg.wait_for_timeout(800)
    for theme in ['classic', 'crt', 'cloudcity', 'none', 'nostalgia']:
        pg.evaluate(SET, theme)
        pg.wait_for_timeout(500)
        st = pg.evaluate(STATE)
        check(st[0]['img'] == RED and not st[0]['useShown'], f'{theme}: own icon shown, original hidden')
        check(st[0]['originalsHidden'] and st[0]['customVisible'], f'{theme}: original drawing fully hidden and custom image visible')
        check(st[1]['img'] == '' and st[1]['useShown'], f'{theme}: other card keeps its icon')
        check(st[0]['w'] == st[1]['w'] and st[0]['h'] == st[1]['h'], f'{theme}: same size as an untouched icon ({st[0]["w"]}x{st[0]["h"]})')
    # Minimising a card, as AIS does it, and AIS redrawing the icon: in the very first frame after
    # the change only the own picture may show, at the original icon's place and size.
    FRAME = """async ([change, arg]) => {
      const card = document.querySelector('#sekce-1');
      const box = card.querySelector('.polozky-obr');
      const before = box.querySelector('svg').getBoundingClientRect();
      if (change === 'collapse') {
        const list = card.querySelector('.polozky'); list.style.height = '20px';
        for (const li of card.querySelectorAll('li')) li.classList.add('polozka-hidden');
        card.querySelector('.ramecek-boky').insertAdjacentHTML('afterend', '<div class="sekce-drive"><span class="menusectiondown"><a href="#"><div>v</div></a></span></div>');
      } else if (change === 'new-svg') {
        box.innerHTML = '<svg viewBox="0 0 48 48" style="width:48px;height:48px"><use href="#ic-1"></use></svg>';
      } else if (change === 'new-use') {
        box.querySelector('svg').insertAdjacentHTML('beforeend', '<use href="#ic-1"></use>');
      } else if (change === 'new-card') {
        card.outerHTML = arg;
      }
      await new Promise((r) => requestAnimationFrame(() => r()));
      const svg = document.querySelector('#sekce-1 .polozky-obr svg');
      const img = svg.querySelector('image.ap-icon-img');
      const originals = [...svg.children].filter((n) => !n.classList.contains('ap-icon-img'));
      const r = (img || svg).getBoundingClientRect();
      return { originalVisible: originals.some((n) => getComputedStyle(n).display !== 'none'),
        customVisible: !!img && getComputedStyle(img).display !== 'none' && r.width > 0,
        same: Math.abs(r.width - before.width) < 1 && Math.abs(r.left - before.left) < 1 && Math.abs(r.top - before.top) < 1 };
    }"""
    for change in ['collapse', 'new-use', 'new-svg', 'new-card']:
        pg.evaluate(SET, 'classic'); pg.wait_for_timeout(400)
        st = pg.evaluate(FRAME, [change, card(1)])
        check(not st['originalVisible'] and st['customVisible'], f'{change}: first frame shows only the own icon {st}')
        if change == 'collapse': check(st['same'], f'collapse: the own icon keeps its place and size {st}')
        pg.wait_for_timeout(400)
    cat = pg.evaluate("async () => (await chrome.storage.local.get('cardIcons')).cardIcons")
    check(cat and [c['id'] for c in cat['cards']] == ['sekce-1', 'sekce-2'], 'cards recorded for the settings page')
    check(cat and 'circle' in __import__('urllib.parse').parse.unquote(cat['cards'][0]['icon']) and '<image' not in __import__('urllib.parse').parse.unquote(cat['cards'][0]['icon']), 'recorded icon is the original drawing, symbol inlined')
    check(cat and cat['cards'][0]['title'] == 'Karta 1', 'card title recorded')
    pg.evaluate("async () => { const p = (await chrome.storage.local.get('profile')).profile; p.icons = {}; await chrome.storage.local.set({ profile: p }); }")
    pg.wait_for_timeout(500)
    st = pg.evaluate(STATE)
    check(st[0]['img'] == '' and st[0]['useShown'], 'removing the picture brings the original back')
    pg.close()
    page_file.unlink(missing_ok=True)

    # ---------- on the settings page ----------
    store = {'local': {'settings': {'theme': 'classic'}, 'cardIcons': cat}, 'sync': {}}
    pg = b.new_page(viewport={'width': 1200, 'height': 900})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.add_init_script('window.__AP_STORE__ = ' + json.dumps(store) + ';\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri() + '#navigacia')
    pg.wait_for_timeout(500)
    tiles = lambda: pg.evaluate("() => [...document.querySelectorAll('#iconGrid .icon-tile')].map((t) => ({ title: t.querySelector('strong').textContent, state: t.querySelector('small').textContent, buttons: [...t.querySelectorAll('button')].map((x) => x.textContent), img: t.querySelector('img').getAttribute('src') || '' }))")
    t = tiles()
    check(len(t) == 2 and t[0]['title'] == 'Karta 1' and t[0]['buttons'] == ['Nahradiť'] and t[0]['img'].startswith('data:image/svg+xml'), 'tiles show each card with its icon')
    def upload(index, path, name=None, mime=None, data=None):
        pg.locator('#iconGrid .icon-tile').nth(index).get_by_role('button', name='Nahradiť ikonu', exact=False).click()
        payload = {'name': name, 'mimeType': mime, 'buffer': data} if data is not None else str(path)
        pg.set_input_files('#iconFile', payload)
        pg.wait_for_timeout(600)
    upload(0, HERE / 'fixtures/icon-opaque.png')
    check('priehľadné' in pg.evaluate("() => document.getElementById('toast').textContent"), 'an icon with an opaque background gets a warning')
    upload(0, HERE / 'fixtures/icon-red.png')
    check('priehľadné' not in pg.evaluate("() => document.getElementById('toast').textContent"), 'a PNG with transparent corners gets no warning')
    prof = pg.evaluate("async () => (await chrome.storage.local.get('profile')).profile.icons")
    size = pg.evaluate("(u) => new Promise((r) => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.src = u; })", prof.get('sekce-1', ''))
    check(prof.get('sekce-1', '').startswith('data:image/png') and size == [128, 128], f'PNG stored as a 128 px PNG {size}')
    t = tiles()
    check(t[0]['state'] == 'Vlastná ikona' and 'Pôvodná' in t[0]['buttons'], 'tile shows the own icon and a way back')
    svg = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script><circle cx="5" cy="5" r="4" fill="purple"/></svg>'
    upload(1, None, 'ikona.svg', 'image/svg+xml', svg)
    prof = pg.evaluate("async () => (await chrome.storage.local.get('profile')).profile.icons")
    check(prof.get('sekce-2', '').startswith('data:image/png'), 'SVG without a size is turned into a PNG')
    check('priehľadné' not in pg.evaluate("() => document.getElementById('toast').textContent"), 'a transparent icon gets no warning')
    check('priehľadným pozadím' in pg.evaluate("() => document.getElementById('iconsCard').textContent"), 'the card tells people to use a transparent background')
    upload(1, None, 'anim.gif', 'image/gif', b'GIF89a')
    toast = pg.evaluate("() => document.getElementById('toast').textContent")
    check('PNG, JPEG alebo SVG' in toast, 'other types are refused')
    upload(1, None, 'velka.png', 'image/png', b'\x89PNG' + b'0' * (1024 * 1024 + 10))
    toast = pg.evaluate("() => document.getElementById('toast').textContent")
    check('1 MB' in toast, 'files over 1 MB are refused')
    pg.locator('#iconGrid .icon-tile').nth(0).get_by_role('button', name='Vrátiť pôvodnú', exact=False).click()
    pg.wait_for_timeout(400)
    prof = pg.evaluate("async () => (await chrome.storage.local.get('profile')).profile.icons")
    check('sekce-1' not in prof and 'sekce-2' in prof, 'Pôvodná removes only that icon')
    check(not errors, 'no page errors ' + '; '.join(errors[:3]))
    b.close()
sys.exit(1 if fails else 0)
