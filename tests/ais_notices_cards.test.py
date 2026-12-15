"""AIS's own notices reach the notification centre (also when hidden on the dashboard), and the
native card catalog and hidden cards are kept per university host."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright

BODY = '''<div id="header"><div class="right"><div class="info" data-a="1"></div></div></div>
<div id="stranka"><main><div id="menitko"></div>
<div class="zasadky-container">
  <table class="zasadky-crit"><tr><td>Plánovaná odstávka systému v sobotu.</td></tr></table>
  <table class="zasadky-warning"><tr><td>Termín zápisu končí v piatok. <a href="/auth/zapis">Zápis</a></td></tr></table>
</div>
<div id="vsechny-polozky">
  <div class="polozky-obal" id="karta1"><div class="sekce-nadpis"><b>Štúdium</b></div></div>
  <div class="polozky-obal" id="karta2"><div class="sekce-nadpis"><b>Ubytovanie</b></div></div>
  <div class="polozky-obal" id="karta3"><div class="sekce-nadpis"><b>Knižnica</b></div></div>
</div></main></div>'''
STORE = {'local': {'settings': {'theme': 'classic', 'mode': 'light', 'ui': {
    'notifications': True, 'notificationBlocks': ['alerts'], 'hiddenNoticeTypes': ['critical'],
    # karta2 hidden for this host only, karta3 by an old shared entry from before 2.6.0.
    'hiddenAisCards': ['127.0.0.1:karta2', 'other.host:karta1', 'karta3']}},
    'ais:home-cards': [{'id': 'old', 'name': 'Starý katalóg'}]}, 'sync': {}}

with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = open_ais(b, STORE, BODY, '_notices')
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.wait_for_timeout(500)
    st = pg.evaluate("""async () => ({
      critShown: getComputedStyle(document.querySelector('table.zasadky-crit')).display !== 'none',
      warnShown: getComputedStyle(document.querySelector('table.zasadky-warning')).display !== 'none',
      cards: ['karta1', 'karta2', 'karta3'].map((id) => getComputedStyle(document.getElementById(id)).display !== 'none'),
      store: await chrome.storage.local.get(['notice:ais:127.0.0.1', 'ais:home-cards:127.0.0.1', 'ais:home-cards']),
    })""")
    check(not st['critShown'] and st['warnShown'], f'the critical notice is hidden on the page, the warning stays {st["critShown"], st["warnShown"]}')
    check(st['cards'] == [True, False, False], f'only this host\'s and old shared hidden cards are hidden {st["cards"]}')
    catalog = st['store'].get('ais:home-cards:127.0.0.1') or []
    check([c['id'] for c in catalog] == ['karta1', 'karta2', 'karta3'] and catalog[0]['name'] == 'Štúdium', f'catalog stored for this host {catalog}')
    check('ais:home-cards' not in st['store'], 'the old shared catalog key is removed')
    items = (st['store'].get('notice:ais:127.0.0.1') or {}).get('items') or []
    check([i['type'] for i in items] == ['critical', 'warning'], f'both AIS notices are read {items}')
    check(items and items[1]['href'].endswith('/auth/zapis'), 'the link inside a notice is kept')
    pg.click('.ap-notice-trigger'); pg.wait_for_timeout(400)
    titles = pg.evaluate("() => [...document.querySelectorAll('#ap-notice-drawer .ap-notice strong')].map((n) => n.textContent)")
    check(titles[:2] == ['Kritický oznam AIS', 'Upozornenie AIS'], f'the centre lists AIS notices first, critical on top {titles}')
    check(not errors, f'no page errors {errors}')
    cleanup('_notices')
done()
