"""Printing stays on paper, whatever theme is on.

A schedule printed from a dark theme used to come out as black boxes on a white page: only the
page itself turned white, while the cards, the header and the table headings kept the theme's
surfaces. Screen rendering must be untouched by this.
"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import HERE, LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

fix = (HERE / 'fixtures/home-cards.html').read_text()
cards = re.search(r'<div id="vsechny-polozky">.*</div>\s*</body>', fix, re.S).group(0).replace('</body>', '')
style = re.search(r'<style>.*?</style>', fix, re.S).group(0)
BODY = ('<div id="header"><div class="left"></div><div class="info" data-a="1"><div>Meniny: Albína</div></div>'
        '<div class="right"></div></div><nav aria-label="breadcrumb"><a href="#">UIS</a></nav>'
        f'<div id="stranka"><main>{cards}</main></div>')

SURFACES = """() => {
  const g = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).backgroundColor : null; };
  return { header: g('#header'), card: g('#vsechny-polozky .polozky-obal'), body: getComputedStyle(document.body).backgroundColor };
}"""
WHITE = ('rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)')

with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    for theme, mode in [('crt', 'dark'), ('bios', 'dark'), ('blueprint', 'dark'), ('comic', 'light'), ('classic', 'dark')]:
        store = {'local': {'settings': {'theme': theme, 'mode': mode}}, 'sync': {}}
        pg = open_ais(b, store, BODY, '_print_t', '?lang=sk', head=style)

        screen = pg.evaluate(SURFACES)
        dark_on_screen = screen['card'] not in WHITE or screen['header'] not in WHITE
        check(dark_on_screen or mode == 'light', f'{theme}: the screen keeps the theme ({screen["card"]})')

        pg.emulate_media(media='print')
        pg.wait_for_timeout(200)
        paper = pg.evaluate(SURFACES)
        check(all(paper[k] in WHITE for k in ('header', 'card', 'body')),
              f'{theme}: prints on white paper ({paper})')

        pg.emulate_media(media='screen')
        pg.wait_for_timeout(200)
        back = pg.evaluate(SURFACES)
        check(back == screen, f'{theme}: the screen is unchanged afterwards')
        pg.close()
    b.close()
cleanup('_print_t')
done()
