"""Optional-feature boxes: ticked always means on or shown, also for the settings that hide AIS parts."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(__file__).resolve().parent.parent
HERE = pathlib.Path(__file__).resolve().parent
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = b.new_page()
    store = {'local': {'settings': {'ui': {'hideOperinfo': True, 'hideCrumbButtons': False}}}, 'sync': {}}
    pg.add_init_script('window.__AP_STORE__ = ' + json.dumps(store) + ';\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri() + '#volitelne'); pg.wait_for_timeout(700)
    box = lambda k: pg.locator(f'[data-optional-setting="{k}"]')
    check(not box('hideOperinfo').is_checked() and box('hideCrumbButtons').is_checked(), 'hidden part shows an empty "Zobraziť" box, a shown one a ticked box')
    box('hideOperinfo').check(); box('hideCrumbButtons').uncheck(); pg.wait_for_timeout(600)
    ui = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.ui")
    check(ui['hideOperinfo'] is False and ui['hideCrumbButtons'] is True, f'ticking shows, unticking hides {ui["hideOperinfo"], ui["hideCrumbButtons"]}')
    labels = pg.evaluate("() => [...new Set([...document.querySelectorAll('#volitelne label.switch span')].map((s) => s.textContent))]")
    check(set(labels) <= {'Zapnuté', 'Zobraziť'}, f'only positive labels {labels}')
sys.exit(1 if fails else 0)
