"""Custom link chips in AIS's own breadcrumb bar must stay readable with the "Bez vzhľadu" theme."""
import pathlib, sys
import os
from playwright.sync_api import sync_playwright
# CHROME=/path/to/chrome uses an installed browser instead of Playwright's own.
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
FIX = pathlib.Path(__file__).parent / 'fixtures' / 'crumb-none.html'
JS = """() => {
  const rgba = (s) => { const m = s.match(/[\\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; };
  const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bar = rgba(getComputedStyle(document.querySelector('nav')).backgroundColor);
  return [...document.querySelectorAll('a.ap-link')].map((a) => {
    const bg = over(rgba(getComputedStyle(a).backgroundColor), bar);
    const fg = over(rgba(getComputedStyle(a.querySelector('span:not(.ap-link-icon):not(.ap-count)')).color), bg);
    return { text: ratio(fg, bg) };
  });
}"""
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 700, 'height': 80})
    pg.goto(FIX.as_uri())
    res = pg.evaluate(JS)
    b.close()
bad = [r for r in res if r['text'] < 4.5]
print(res)
print('FAIL' if bad else 'OK')
sys.exit(1 if bad else 0)
