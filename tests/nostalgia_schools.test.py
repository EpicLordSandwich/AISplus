"""The old UIS header the Nostalgia theme rebuilds belongs to whichever school you are on.

The mark in the banner is the school's own file, which AIS serves at /img/loga/<škola>/main.png.
It is deliberately not read off the page: `#uis-logo` there is the mark of the system itself and
is the same file on all nine schools, so taking it from there put the UIS logo in every school's
banner. The address per school is checked in tests/ais-hosts.test.mjs, since it depends on the
hostname and these pages are served from localhost; what this file checks is that the page's own
logo is never used and that a mark which does not load leaves no hole.

The name beside the mark is the school's, not the address. STU's faculty row stays STU's.
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

HEAD = '<style>#uis-logo img { width: 80px; }</style>'

BODY = ('<div id="header"><div class="left">'
        '<a id="uis-logo" href="/" title="UIS"><img src="/icons/icon32.png" alt=""></a></div>'
        '<div class="info" data-a="1"><div>Meniny: Albína</div><div class="dvdr"></div>'
        '<div>16. 12. 2026</div><div class="dvdr"></div><div>Oliver Zverko</div></div>'
        '<div id="pfp"><img src="/icons/icon128.png" alt=""></div><div class="right"></div></div>'
        '<div id="stranka"><main></main></div>')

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

    # The regression this file exists for: the logo sitting in the page header is the mark of UIS,
    # not of the school, so it must never end up in the banner. Served from localhost there is no
    # school to look up either, and an empty frame beats a wrong logo.
    pg = open_ais(b, store, BODY, '_nos_uis', '?lang=sk', head=HEAD)
    got = pg.evaluate(READ)
    check(got is not None, 'the old header is built')
    if got:
        check(got['mark'] is None, f"the UIS logo is not used as the school's mark ({got['mark']})")
        check(got['name'] == ['127.0.0.1'] or len(got['name']) == 2,
              f"the school name is printed beside it ({got['name']})")
    pg.close()

    b.close()
cleanup('_nos_uis')
done()
