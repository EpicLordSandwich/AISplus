"""A bell left over from an earlier script instance must not stay next to the current one."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

STALE = '''<div id="header"><div class="right"></div></div><div id="stranka"><main><div id="menitko"></div></main></div>
<button class="ap-ctl-btn ap-notice-trigger" id="stale">old</button><div class="ap-notice-overlay" id="staleov"></div>'''
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = open_ais(b, {'local': {'settings': {'theme': 'classic', 'ui': {'notifications': True}}}, 'sync': {}}, STALE, '_dup')
    n = pg.evaluate("() => [document.querySelectorAll('.ap-notice-trigger').length, document.querySelectorAll('.ap-notice-overlay').length, !!document.getElementById('stale')]")
    check(n == [1, 1, False], f'one bell and one drawer, the stale ones are gone {n}')
    cleanup('_dup')
done()
