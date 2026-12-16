"""The old UIS header the Nostalgia theme rebuilds belongs to whichever school you are on.

The school's own mark is the file AIS already serves on the page, so no school's logo travels
inside the extension and every school gets the right one. The name beside it is the school's,
not the address. STU's faculty row stays STU's.
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

HEAD = '<style>#uis-logo img { width: 80px; }</style>'


def body(logo_markup):
    return (f'<div id="header"><div class="left">{logo_markup}</div>'
            '<div class="info" data-a="1"><div>Meniny: Albína</div><div class="dvdr"></div>'
            '<div>16. 12. 2026</div><div class="dvdr"></div><div>Oliver Zverko</div></div>'
            '<div id="pfp"><img src="/icons/icon128.png" alt=""></div><div class="right"></div></div>'
            '<div id="stranka"><main></main></div>')


LINK_LOGO = '<a id="uis-logo" href="/" title="UIS"><img src="/icons/icon32.png" alt=""></a>'
IMG_LOGO = '<img id="uis-logo" src="/icons/icon32.png" alt="">'

READ = """() => {
  const box = document.getElementById('ap-retro-header');
  if (!box) return null;
  const mark = box.querySelector('.ap-n-mark');
  return { mark: mark ? mark.getAttribute('src') : null,
           name: [...box.querySelectorAll('.ap-n-uniname span')].map((s) => s.textContent),
           faculties: [...box.querySelectorAll('.ap-n-faculties a')].map((a) => a.textContent) };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    store = {'local': {'settings': {'theme': 'nostalgia', 'mode': 'light'}}, 'sync': {}}

    # The mark is the file AIS serves on the page, whatever school that page belongs to.
    pg = open_ais(b, store, body(LINK_LOGO), '_nos_link', '?lang=sk', head=HEAD)
    got = pg.evaluate(READ)
    check(got is not None, 'the old header is built')
    if got:
        check(bool(got['mark']) and got['mark'].endswith('/icons/icon32.png'),
              f"the mark comes from the page, not from the extension ({got['mark']})")
    pg.close()

    # The mark may be the element itself rather than one inside it.
    pg = open_ais(b, store, body(IMG_LOGO), '_nos_img', '?lang=sk', head=HEAD)
    got = pg.evaluate(READ)
    check(got and got['mark'] and got['mark'].endswith('/icons/icon32.png'),
          f"a mark that is the element itself is found too ({got and got['mark']})")
    pg.close()

    # No mark on the page: the banner goes without one instead of leaving a hole.
    pg = open_ais(b, store, body(''), '_nos_bare', '?lang=sk', head=HEAD)
    got = pg.evaluate(READ)
    check(got is not None and got['mark'] is None, 'with no mark on the page the slot is dropped')
    pg.close()

    b.close()
cleanup('_nos_link', '_nos_img', '_nos_bare')
done()
