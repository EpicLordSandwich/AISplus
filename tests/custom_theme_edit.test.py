"""Changing a theme of your own in the settings, not only making new ones.

A saved theme is listed as yours with an Upraviť button, the editor opens it exactly as it was
saved (name, radius, font, the colours of single parts, its own CSS) and saving writes back to
the same theme instead of adding another one. Starting from a built-in theme still makes a new
theme. The editor used to seed the palette only, so the radius, font, part colours and CSS were
replaced by defaults and the next save wrote those defaults over the saved theme.
"""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright

LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
fails = []


def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond:
        fails.append(msg)


LIGHT = {'bg0': '#ffffff', 'bg': '#fdfdfd', 'bg2': '#f3f3f3', 'bg3': '#eaeaea', 'border': '#dddddd',
         'text': '#111111', 'muted': '#666666', 'link': '#aa0066', 'accent': '#aa0066',
         'info': '#0077aa', 'warn': '#cc8800', 'crit': '#cc2200'}
DARK = {'bg0': '#000000', 'bg': '#101010', 'bg2': '#1a1a1a', 'bg3': '#242424', 'border': '#333333',
        'text': '#eeeeee', 'muted': '#999999', 'link': '#ff66bb', 'accent': '#ff66bb',
        'info': '#55bbdd', 'warn': '#ddaa44', 'crit': '#ee5544'}
MINE = {'name': 'Moja téma', 'tagline': 'Vlastná', 'radius': 4, 'font': 'Georgia, serif',
        'group': 'custom', 'baseTheme': 'classic', 'light': LIGHT, 'dark': DARK,
        'tokens': {'light': {'card-bg': '#fff0f6'}, 'dark': {'card-bg': '#2a1020'}},
        'css': '.polozky-obal { outline: 2px dashed #aa0066; }'}

SETTINGS = "async () => (await chrome.storage.local.get('settings')).settings"


def open_options(b, theme):
    store = {'local': {'settings': {'theme': theme, 'mode': 'light', 'customThemes': {'c-moja': MINE}}}, 'sync': {}}
    pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.add_init_script('window.__AP_STORE__ = ' + json.dumps(store) + ';\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri() + '#vzhlad')
    pg.wait_for_timeout(1200)
    return pg


with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])

    # Starting from another theme: the saved one is still listed as yours and still editable.
    pg = open_options(b, 'classic')
    heads = pg.evaluate("() => [...document.querySelectorAll('.theme-group h3')].map((h) => h.textContent)")
    check('Vlastné' in heads, f'your own themes are listed as Vlastné, not Importované ({heads})')
    acts = pg.evaluate("() => [...document.querySelectorAll('.theme-wrap button')].map((x) => x.textContent)")
    check('Upraviť' in acts, f'a saved theme offers Upraviť, not only Odstrániť ({acts})')

    pg.get_by_role('button', name='Upraviť').first.click()
    pg.wait_for_timeout(800)
    got = pg.evaluate("""() => ({
        open: document.getElementById('customThemeEditor').open,
        name: document.getElementById('customThemeName').value,
        radius: document.getElementById('customThemeRadius').value,
        font: document.getElementById('customThemeFont').value,
        theme: document.documentElement.dataset.apTheme || '' })""")
    check(got['open'], 'Upraviť opens the editor')
    check(got['name'] == 'Moja téma' and got['radius'] == '4' and got['font'] == 'Georgia, serif',
          f'the editor opens the theme as it was saved ({got})')

    pg.evaluate("() => document.getElementById('saveCustomTheme').click()")
    pg.wait_for_timeout(900)
    s = pg.evaluate(SETTINGS)
    saved = s['customThemes']
    check(len(saved) == 1 and 'c-moja' in saved, f'saving writes back to the same theme, it does not add another ({list(saved)})')
    t = saved.get('c-moja', {})
    check(t.get('radius') == 4 and t.get('font') == 'Georgia, serif',
          f"the radius and the font survive the save ({t.get('radius')}, {t.get('font')!r})")
    check(t.get('tokens', {}).get('light', {}).get('card-bg') == '#fff0f6',
          f"a colour set for a single part survives ({t.get('tokens', {}).get('light', {}).get('card-bg')})")
    check('outline: 2px dashed' in (t.get('css') or ''), 'the theme\'s own CSS survives')

    # The button beside it still means defaults, so opening a theme and resetting it differ.
    pg.evaluate("() => document.getElementById('resetCustomThemeDraft').click()")
    pg.wait_for_timeout(500)
    back = pg.evaluate("""() => ({ radius: document.getElementById('customThemeRadius').value,
        font: document.getElementById('customThemeFont').value })""")
    check(back['radius'] == '12' and back['font'] == '',
          f'Obnoviť predvolené hodnoty still goes back to the defaults ({back})')
    pg.close()

    # Building on a built-in theme still makes a new theme beside the saved one.
    pg = open_options(b, 'gruvbox')
    pg.evaluate("() => { document.getElementById('customThemeEditor').open = true; }")
    pg.wait_for_timeout(300)
    pg.evaluate("""() => { const i = document.getElementById('customThemeName');
        i.value = 'Druhá téma'; i.dispatchEvent(new Event('input', { bubbles: true })); }""")
    pg.wait_for_timeout(200)
    pg.evaluate("() => document.getElementById('saveCustomTheme').click()")
    pg.wait_for_timeout(900)
    s = pg.evaluate(SETTINGS)
    check(len(s['customThemes']) == 2 and s['theme'].startswith('c-') and s['theme'] != 'c-moja',
          f"starting from a built-in theme makes a new one ({s['theme']}, {list(s['customThemes'])})")
    check(s['customThemes'].get('c-moja', {}).get('radius') == 4, 'and leaves the theme already saved alone')
    pg.close()

    b.close()

print(('FAILED ' + str(len(fails))) if fails else 'all ok')
sys.exit(1 if fails else 0)
