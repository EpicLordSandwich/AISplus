"""Every variant a user can pick must actually change something on the page.

A variant rule written one step less specific than the component's own base rule (which sets
the same property with !important) is silently dead: the settings page offers the choice, the
user picks it, nothing happens. This test picks every variant of every component on a page
shaped like AIS, plain and with a wallpaper on, and fails when the surface comes out identical
to the default.
"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import HERE, LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

fix = (HERE / 'fixtures/home-cards.html').read_text()
cards = re.search(r'<div id="vsechny-polozky">.*</div>\s*</body>', fix, re.S).group(0).replace('</body>', '')
style = re.search(r'<style>.*?</style>', fix, re.S).group(0)

# One representative element per component that offers a choice.
PROBE = {
    'header': '#header',
    'breadcrumb': 'nav[aria-label="breadcrumb"]',
    'tabs': 'table.portal_menu',
    'cards': '#vsechny-polozky .polozky-obal',
    'closedSections': '#closed-sections .closed-section',
    'notices': '.zasadky-container table.zasadky-crit',
    # The scrollbar lives on the root element and is drawn by the browser's own pseudo-elements,
    # so there is nothing in the page to point at — MEASURE reads those for ':root'.
    'scrollbar': ':root',
    'tables': '#probe-table',
    'buttons': '#probe-button',
    'fields': '#probe-field',
    'messages': '.uis_msg',
    'dialogs': '.ui-dialog',
    'apPanels': '#ap-home .ap-panel',
}

BODY = f'''<div id="header"><div class="left"></div><div class="info"></div><div id="pfp"><img src="/icons/icon128.png" alt=""></div><div class="right"></div></div>
<nav aria-label="breadcrumb"><a href="#">AIS</a><a href="#">Portál</a></nav>
<div id="stranka"><main>
<div class="portal_menu_wrapper"><table class="portal_menu"><tr><td class="odsazena active"><a href="#"><b>Záložka</b></a></td><td class="odsazena"><a href="#">Druhá</a></td></tr></table></div>
<div id="ap-home"><div class="ap-panel"><div class="ap-panel-head">Dnes</div><div class="ap-panel-body">Obsah panela</div></div></div>
<div class="zasadky-container"><table class="zasadky-crit"><tr><td>Kritický oznam</td></tr></table></div>
<div class="uis_msg">Správa</div>
<div class="ui-dialog"><div class="ui-dialog-titlebar">Okno</div><div class="ui-dialog-content">Obsah</div></div>
<table id="probe-table"><tr class="zahlavi"><th>Stĺpec</th></tr><tr><td>Bunka</td></tr><tr><td>Bunka</td></tr></table>
<form><input id="probe-field" type="text" value="text"><button id="probe-button" type="button">Tlačidlo</button></form>
{cards}
<div id="closed-sections"><div class="closed-section"><svg viewBox="0 0 22 22"><rect x="2" y="2" width="18" height="18"/></svg><div>Zatvorená</div></div></div>
</main></div>'''

EXTRA = """<style>
#closed-sections { display: flex; gap: 8px; margin-top: 12px; }
.closed-section { box-sizing: border-box; width: 132px; padding: 10px 8px; text-align: center; }
nav[aria-label="breadcrumb"] a { margin-right: 8px; }
.ui-dialog { width: 320px; }
#probe-table { width: 320px; }
</style>"""

# What a variant is allowed to change. Read on the element and on its first rows and cells,
# because some variants only move the inner surfaces (table stripes, tab pills).
MEASURE = """(sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const keys = ['backgroundColor','backgroundImage','borderTopWidth','borderTopStyle','borderTopColor',
    'borderBottomWidth','borderBottomColor','borderRadius','boxShadow','backdropFilter','color',
    'paddingTop','paddingLeft','fontWeight','textDecorationLine','opacity','outlineWidth'];
  const read = (n) => { if (!n) return ''; const s = getComputedStyle(n); return keys.map(k => s[k]).join('|'); };
  if (sel === ':root') {
    // Shape and colour of the bar itself; the element's own style says nothing about it.
    const parts = ['::-webkit-scrollbar', '::-webkit-scrollbar-thumb', '::-webkit-scrollbar-track'];
    const own = getComputedStyle(el);
    return [own.scrollbarColor, own.scrollbarWidth].concat(parts.map((q) => {
      const s = getComputedStyle(el, q);
      return [s.width, s.height, s.backgroundColor, s.borderTopLeftRadius, s.borderTopWidth, s.boxShadow].join('|');
    })).join(' ## ');
  }
  const kids = [...el.querySelectorAll('tr, td, th, a, button, li, div')].slice(0, 6);
  return [read(el), ...kids.map(read)].join(' ## ');
}"""

with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    store = {'local': {'settings': {'theme': 'default', 'mode': 'light'}}, 'sync': {}}
    pg = open_ais(b, store, BODY, '_var_apply', '?lang=sk', head=style + EXTRA)
    # A hovered probe measures the hover rules instead of the variant, so park the pointer.
    pg.mouse.move(2, 2)

    def measure(sel):
        pg.wait_for_timeout(60)
        return pg.evaluate(MEASURE, sel)

    comps = pg.evaluate("() => AP.COMPONENTS.filter(c => c.variants.length > 1).map(c => ({ id: c.id, variants: c.variants.map(v => v.id) }))")

    # Plain, and with a wallpaper on: a wallpaper repaints the same surfaces, and that is where
    # a rule written one step less specific quietly stops working.
    for wall in ['', 'medium']:
        pg.evaluate("""w => { const r = document.documentElement;
            if (w) r.setAttribute('data-ap-bg-glass', w); else r.removeAttribute('data-ap-bg-glass'); }""", wall)
        where = ' s tapetou' if wall else ''
        for comp in comps:
            sel = PROBE.get(comp['id'])
            if not sel:
                check(False, f"{comp['id']}: no probe element in this test — add one")
                continue
            attr = 'data-ap-v-' + comp['id'].lower()
            pg.evaluate("a => document.documentElement.removeAttribute(a)", attr)
            base = measure(sel)
            if base is None:
                check(False, f"{comp['id']}: probe {sel} not found on the page")
                continue
            for variant in comp['variants']:
                if variant == 'default':
                    continue
                # With a wallpaper every surface is already glass, and the fill comes from the
                # wallpaper's own level (cards.css and tables.css say so in as many words), so
                # "Sklenené" deliberately adds nothing there.
                if wall and variant == 'glass':
                    continue
                pg.evaluate("([a, v]) => document.documentElement.setAttribute(a, v)", [attr, variant])
                got = measure(sel)
                check(got != base, f"{comp['id']} / {variant}{where}: changes the look")
            pg.evaluate("a => document.documentElement.removeAttribute(a)", attr)

    b.close()
cleanup('_var_apply')
done()
