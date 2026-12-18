"""The mark in the Nostalgia banner has to sit right whatever shape the school's file is.

The nine schools do not serve the same picture: STU's is wide (200×74), SPU's 200×80,
MENDELU's 200×100, ČZU's 180×110, and VŠE's and VŠKK's are square (140×140). The banner was
first written around STU's file alone — a fixed 96px height plus negative margins matching that
file's own transparent padding — so a square mark came out blown up and shoved into the corner.
Every file now has to fit a box of its own and keep its proportions, with STU's compensation
kept as a rule that matches that one file.
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

# Shapes as the schools actually serve them, as data URIs so no picture is kept in the repo.
SHAPES = {'STU': (200, 74), 'SPU': (200, 80), 'EUBA': (220, 95), 'MENDELU': (200, 100),
          'ČZU': (180, 110), 'VŠE': (140, 140), 'VŠKK': (140, 140)}


def mark(w, h, path='/img/loga/skola/main.png'):
    svg = (f"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='{w}' "
           f"height='{h}'%3E%3Crect width='{w}' height='{h}' fill='%23902040'/%3E%3C/svg%3E")
    return svg, path


BODY = ('<div id="header"><div class="left">'
        '<a id="uis-logo" href="/"><img src="/icons/icon32.png" alt=""></a></div>'
        '<div class="info" data-a="1"><div>Meniny: Albína</div><div class="dvdr"></div>'
        '<div>17. 12. 2026</div><div class="dvdr"></div><div>Oliver Zverko</div></div>'
        '<div id="pfp"><img src="/icons/icon128.png" alt=""></div><div class="right"></div></div>'
        '<div id="stranka"><main></main></div>')

PLACE = """([src]) => new Promise((res) => {
  const m = document.querySelector('#ap-retro-header .ap-n-mark');
  if (!m) return res(null);
  m.addEventListener('load', () => requestAnimationFrame(() => {
    const r = m.getBoundingClientRect();
    const b = document.querySelector('#ap-retro-header .ap-n-banner').getBoundingClientRect();
    const n = document.querySelector('#ap-retro-header .ap-n-uniname').getBoundingClientRect();
    res({ left: Math.round(r.left - b.left), top: Math.round(r.top - b.top),
          w: Math.round(r.width), h: Math.round(r.height), bh: Math.round(b.height),
          nameLeft: Math.round(n.left - b.left) });
  }), { once: true });
  m.src = src;
})"""

with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    store = {'local': {'settings': {'theme': 'nostalgia', 'mode': 'light'}}, 'sync': {}}
    pg = open_ais(b, store, BODY, '_nos_mark', '?lang=sk', viewport={'width': 1100, 'height': 300})

    seen = []
    for label, (w, h) in SHAPES.items():
        src, path = mark(w, h)
        got = pg.evaluate(PLACE, [src])
        if not got:
            check(False, f'{label}: the banner was not built')
            continue
        seen.append((label, got))
        check(got['h'] <= got['bh'], f"{label}: the mark fits the bar ({got['h']}px in {got['bh']}px)")
        check(got['top'] >= 0, f"{label}: the mark is not pushed off the top ({got['top']}px)")
        check(got['left'] >= 0, f"{label}: the mark is not pushed into the corner ({got['left']}px)")
        check(abs(got['w'] / got['h'] - w / h) < .05,
              f'{label}: the mark keeps its proportions ({got["w"]}×{got["h"]} for {w}×{h})')
        check(got['nameLeft'] > got['left'] + got['w'] - 2,
              f"{label}: the school name clears the mark ({got['nameLeft']} vs {got['left'] + got['w']})")

    # Whatever the shape, the marks line up with each other instead of each sitting differently.
    lefts = {g['left'] for _, g in seen}
    tops = {g['top'] for _, g in seen}
    heights = {g['h'] for _, g in seen}
    check(len(lefts) == 1 and len(tops) == 1 and len(heights) == 1,
          f'every school starts at the same place and height (left {lefts}, top {tops}, height {heights})')

    # STU's file is the documented exception and keeps its own scaling. The rule matches on the
    # address, which a data URI cannot carry, so this points at a real file and puts the address
    # being matched in the query string: the picture loads and the attribute holds the substring.
    stu = pg.evaluate(PLACE, ['/icons/icon32.png?src=/img/loga/stuba/main.png'])
    plain = seen[0][1]
    check(stu and stu['h'] != plain['h'],
          f"STU's own file keeps its compensation ({stu and stu['h']}px, others {plain['h']}px)")
    pg.close()
    b.close()
cleanup('_nos_mark')
done()
