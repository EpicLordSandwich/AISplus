"""Two things a fun theme must not take away from the user.

1. The profile photo the user uploaded is their own setting, so it holds under every theme,
   exactly as the nickname does. A fun theme only frames it (img.ap-avatar).
2. A closed section is the same card, collapsed, so it carries the card surface and whatever
   the theme paints on cards; it must not stay a flat chip the theme never touches.
"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import HERE, LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

fix = (HERE / 'fixtures/home-cards.html').read_text()
cards = re.search(r'<div id="vsechny-polozky">.*</div>\s*</body>', fix, re.S).group(0).replace('</body>', '')
style = re.search(r'<style>.*?</style>', fix, re.S).group(0) + """<style>
#closed-sections { display: flex; gap: 8px; margin-top: 12px; }
.closed-section { box-sizing: border-box; width: 132px; padding: 10px 8px; text-align: center; }
</style>"""

# A 1x1 PNG stands in for the photo the user uploaded.
OWN = ('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgYAAAAAM'
       'AASsJTYQAAAAASUVORK5CYII=')
AIS_PHOTO = '/icons/icon128.png'

HEADER = f'''<div id="header"><div class="left"></div><div class="info"></div>
<div id="pfp"><img src="{AIS_PHOTO}" alt=""></div><div class="right"></div></div>'''
CLOSED = '''<div id="closed-sections">
  <div class="closed-section"><svg viewBox="0 0 22 22"><rect x="2" y="2" width="18" height="18"/></svg><div>Technológie</div></div>
</div><div class="menitko-all"><a href="#">Otvoriť všetko</a></div>'''


def open_page(b, theme, name):
    store = {'local': {
        'settings': {'theme': theme, 'mode': 'light', 'ui': {'order': ['today'], 'today': True}},
        'profile': {'nick': 'Oliver', 'avatar': {'mode': 'custom', 'dataUrl': OWN, 'url': '', 'source': '', 'crop': None}},
    }, 'sync': {}}
    body = f'{HEADER}<div id="stranka"><main><div id="menitko"></div>{cards}{CLOSED}</main></div>'
    return open_ais(b, store, body, name, '?lang=sk', head=style)


SURFACE = """() => {
  const take = (el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.backgroundImage, s.borderTopWidth, s.borderTopStyle, s.boxShadow, s.borderTopLeftRadius].join(' | '); };
  return { card: take(document.querySelector('#vsechny-polozky .polozky-obal')), closed: take(document.querySelector('#closed-sections .closed-section')) };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])

    # Fun themes used to blank the user's own photo; a plain theme always kept it.
    for theme, label in [('retro95', 'fun theme'), ('default', 'general theme')]:
        pg = open_page(b, theme, '_avt')
        got = pg.evaluate("""() => { const i = document.querySelector('#pfp img');
            return { src: i.getAttribute('src'), cls: i.classList.contains('ap-avatar') }; }""")
        check(got['src'] == OWN and got['cls'], f'{label} ({theme}): the uploaded photo is shown {got["src"][:32]}…')
        pg.close()

    # Every theme that paints cards must paint the closed ones the same way.
    for theme in ['retro95', 'comic', 'skeuo', 'blueprint', 'cloudcity', 'bios', 'green8', 'bluepanel', 'newspaper', 'console06']:
        pg = open_page(b, theme, '_cls')
        s = pg.evaluate(SURFACE)
        check(s['closed'] == s['card'], f'{theme}: a closed section carries the card surface\n       card   {s["card"]}\n       closed {s["closed"]}')
        pg.close()

    # The card variants reach the closed ones too (these come from the card tokens).
    pg = open_page(b, 'default', '_var')
    for variant in ['outline', 'raised', 'inset', 'glass']:
        pg.evaluate("v => document.documentElement.setAttribute('data-ap-v-cards', v)", variant)
        s = pg.evaluate(SURFACE)
        check(s['closed'] == s['card'], f'variant {variant}: a closed section matches the cards\n       card   {s["card"]}\n       closed {s["closed"]}')
    pg.close()

    b.close()
cleanup('_avt', '_cls', '_var')
done()
