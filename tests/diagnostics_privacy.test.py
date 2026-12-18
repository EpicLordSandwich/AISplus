"""The diagnostics people paste into a bug report must not carry anything from AIS.

"Nahlásiť problém" says in as many words that the dump holds the version, the browser and the
AIS+ settings and no data from AIS. Three entries of `ui` are filled from what the user sees in
the system rather than from a switch: the timetable group filter, which is typed by hand and
names a study group — enough on its own to point at one person in a year — and the two lists of
hidden cards and notices, which spell out what somebody chose to hide. Only their shape may go
in, and the settings themselves have to stay untouched by the dump.
"""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, cleanup
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SECRET = '3ZI11b'           # a group as a student would type it
HIDDEN = ['kalendar', 'studium', 'eprihlaska']

store = {'local': {'settings': {
    'theme': 'classic', 'mode': 'dark',
    'ui': {'scheduleGroups': SECRET, 'hiddenAisCards': HIDDEN, 'hiddenNoticeTypes': ['vianoce']},
    'links': [{'label': 'Môj rozvrh', 'url': 'https://is.stuba.sk/auth/katalog/'}],
}, 'profile': {'nick': 'Oliverko', 'avatar': {'mode': 'ais'}}}, 'sync': {}}

with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = b.new_page()
    pg.add_init_script('window.__AP_STORE__ = ' + json.dumps(store) + ';\n'
                       + (ROOT / 'tests' / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options' / 'options.html').as_uri())
    pg.wait_for_timeout(1200)

    # Take the text the button puts on the clipboard, through the same path the user would.
    pg.evaluate("() => { navigator.clipboard.writeText = (t) => { window.__copied = t; return Promise.resolve(); }; }")
    # The button sits in a settings section that is not the one shown first; clicking it directly
    # exercises the same handler without walking the navigation.
    pg.eval_on_selector('#copyDiagReport', 'el => el.click()')
    pg.wait_for_timeout(300)
    dump = pg.evaluate('() => window.__copied || ""')
    check(bool(dump), 'the report button produces a dump')

    for term, what in [(SECRET, 'the group filter'), ('kalendar', 'a hidden card'),
                       ('vianoce', 'a hidden notice'), ('Oliverko', 'the nickname'),
                       ('Môj rozvrh', 'a saved link'), ('katalog', "a link's address")]:
        check(term not in dump, f'{what} is not in the diagnostics')

    data = json.loads(dump)
    check(data.get('version') and data.get('browser'), 'version and browser are still reported')
    check(data['ui']['scheduleGroups'] == f'(nastavený, {len(SECRET)} znakov)',
          f"the filter is reported as shape only ({data['ui']['scheduleGroups']})")
    check(data['ui']['hiddenAisCards'] == f'({len(HIDDEN)})',
          f"hidden cards are reported as a count ({data['ui']['hiddenAisCards']})")
    check(data['ui']['layout'] == 'wide' and data['ui']['aisLogo'] is True,
          'the ordinary switches are still reported')

    # Building the dump must not quietly rewrite what is stored.
    live = pg.evaluate("() => AP.__S ? AP.__S.ui.scheduleGroups : null")
    if live is not None:
        check(live == SECRET, f'the stored setting is left alone ({live})')
    pg.close()
    b.close()
done()
