"""Geometry of the fun-theme title bar on AIS home-page cards (fixture from a real AIS dump)."""
import pathlib, sys
import os
from playwright.sync_api import sync_playwright
# CHROME=/path/to/chrome uses an installed browser instead of Playwright's own.
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}

FIX = pathlib.Path(__file__).parent / 'fixtures' / 'home-cards.html'
THEMES = ['console06', 'osy', 'crt', 'amber', 'green8', 'systemx', 'retro95', 'editor', 'wavemenu', 'blueprint', 'dorfic', 'skeuo',
          'bluepanel', 'cloudcity', 'bios', 'comic', 'newspaper']
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1690, 'height': 900})
    pg.goto(FIX.as_uri())
    for th in THEMES:
        pg.evaluate("t => document.documentElement.setAttribute('data-ap-theme', t)", th)
        g = pg.evaluate("""() => [...document.querySelectorAll('.polozky-obal')].map((card) => {
          const r = (s) => card.querySelector(s).getBoundingClientRect();
          const c = card.getBoundingClientRect(), h = r('.sekce-nadpis'), i = r('.polozky-obr'), li = r('li'), b = r('.sekce-nadpis > b');
          return { cardTop: c.top, headTop: h.top, headBottom: h.bottom, headLeft: h.left - c.left, headW: h.width, cardW: c.width,
                   iconTop: i.top, iconBottom: i.bottom, iconLeft: i.left - c.left, iconW: i.width, firstLi: li.top, titleLeft: b.left - c.left, iconRight: i.right - c.left };
        })""")
        for k, d in enumerate(g):
            why = []
            gap = d['headTop'] - d['cardTop']
            if gap > 4: why.append(f'gap above bar {gap:.0f}px')
            if d['headBottom'] > d['firstLi'] + 0.5: why.append(f'bar covers first item by {d["headBottom"] - d["firstLi"]:.0f}px')
            if d['iconTop'] < d['headTop'] - 0.5 or d['iconBottom'] > d['headBottom'] + 0.5: why.append(f'icon outside bar ({d["iconTop"]:.0f}-{d["iconBottom"]:.0f} vs {d["headTop"]:.0f}-{d["headBottom"]:.0f})')
            if d['titleLeft'] < d['iconRight']: why.append('title runs under icon')
            if d['iconW'] < 24: why.append(f'icon {d["iconW"]:.0f}px')
            if why: fails.append(f'{th} card {k}: ' + '; '.join(why))
    b.close()
print('\n'.join(fails) or 'OK: all themes')
sys.exit(1 if fails else 0)
