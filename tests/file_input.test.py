"""The file picker in the mail composer has to be readable under every theme.

The button inside `input[type=file]` is drawn by the browser and keeps its own light chrome
whatever the page around it does, while the label on it inherits the page's text colour. Under a
dark theme that left white text on a near-white button, so the control read as an empty box. It
takes the theme's button tokens now, and this checks the label actually stands out against it.
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

BODY = ('<div id="header"><div class="left"></div></div><div id="stranka"><main><form>'
        '<b>Prílohy:</b><br><input type="file" name="priloha"></form></main></div>')

READ = """() => {
  const i = document.querySelector('input[type=file]');
  const b = getComputedStyle(i, '::file-selector-button');
  return { bg: b.backgroundColor, fg: b.color };
}"""


def lum(css):
    r, g, b = [int(n) / 255 for n in css[css.index('(') + 1:css.index(')')].split(',')[:3]]
    f = lambda c: c / 12.92 if c <= .03928 else ((c + .055) / 1.055) ** 2.4
    return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)


def ratio(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)


# Dark themes are where the browser's own light button went wrong; the light ones come along to
# make sure the fix did not swap the problem round.
THEMES = [('oled', 'dark'), ('classic', 'dark'), ('crt', 'dark'), ('bios', 'dark'),
          ('tabula', 'dark'), ('classic', 'light'), ('retro95', 'light')]

with sync_playwright() as p:
    br = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    for theme, mode in THEMES:
        store = {'local': {'settings': {'theme': theme, 'mode': mode}}, 'sync': {}}
        pg = open_ais(br, store, BODY, '_file', '?lang=sk')
        got = pg.evaluate(READ)
        r = ratio(got['fg'], got['bg'])
        check(r >= 4.5, f"{theme}/{mode}: the label stands out on the button ({r:.1f}:1, "
                        f"{got['fg']} on {got['bg']})")
        pg.close()
    br.close()
cleanup('_file')
done()
