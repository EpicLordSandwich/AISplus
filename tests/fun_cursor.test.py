"""The theme cursor is optional, belongs to fun themes only, and never takes an affordance away.

Three things have to hold. It appears only when the user switched it on, so nobody gets a cursor
they did not ask for. It appears only under a fun theme, because an ordinary theme has no look of
its own to carry. And it sits on `body`, so the browser's own rules for links (a hand) and for
text fields (an I-beam) still win. A link is the exception: the browser's hand would otherwise
replace the theme's cursor exactly where the pointer spends most of its time, so clickable things
keep the theme's cursor too. Text fields keep the I-beam, because that one is not decoration — it
shows where typing goes — and a link is still marked by its colour and underline.

The pictures are inline SVG, so a typo in one would simply not load and the cursor would silently
fall back to the arrow. Each one is therefore loaded as an image and has to decode.
"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

BODY = ('<div id="header"><div class="left"></div></div><div id="stranka"><main>'
        '<p>Text stránky</p><a href="#">Odkaz</a> <input type="text" value="pole">'
        '</main></div>')

READ = """() => ({
  body: getComputedStyle(document.body).cursor,
  odkaz: getComputedStyle(document.querySelector('a')).cursor,
  pole: getComputedStyle(document.querySelector('input')).cursor,
})"""

DECODES = """(url) => new Promise((res) => {
  const im = new Image();
  im.onload = () => res(im.naturalWidth > 0);
  im.onerror = () => res(false);
  im.src = url;
})"""

# Fun themes that carry a cursor of their own, and one that does not.
WITH_CURSOR = ['crt', 'amber', 'green8', 'retro95', 'systemx', 'tabula', 'blueprint']


def settings(theme, on):
    return {'local': {'settings': {'theme': theme, 'mode': 'dark', 'ui': {'funCursor': on}}}, 'sync': {}}


with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])

    for theme in WITH_CURSOR:
        pg = open_ais(b, settings(theme, True), BODY, '_cur_on', '?lang=sk')
        got = pg.evaluate(READ)
        check(got['body'] != 'auto', f"{theme}: switched on, the theme's cursor is used ({got['body'][:40]})")
        # A keyword cursor (blueprint's crosshair) has nothing to decode.
        url = re.search(r'url\("([^"]+)"\)', got['body'])
        if url:
            check(pg.evaluate(DECODES, url.group(1)), f'{theme}: the cursor image decodes')
        check(got['odkaz'] == got['body'], f"{theme}: a link keeps the theme's cursor instead of the hand")
        check(got['pole'] == 'text', f"{theme}: a text field still shows the I-beam ({got['pole']})")
        pg.close()

    # Switched off is the default, and it stays off even under a theme that has a cursor.
    pg = open_ais(b, settings('tabula', False), BODY, '_cur_off', '?lang=sk')
    check(pg.evaluate(READ)['body'] == 'auto', 'switched off, no cursor is set')
    pg.close()

    # An ordinary theme gets none even with the switch on: there is no look to carry.
    pg = open_ais(b, settings('classic', True), BODY, '_cur_plain', '?lang=sk')
    check(pg.evaluate(READ)['body'] == 'auto', 'an ordinary theme keeps the usual cursor')
    pg.close()

    b.close()
cleanup('_cur_on', '_cur_off', '_cur_plain')
done()
