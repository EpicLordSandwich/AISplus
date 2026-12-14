"""Card controls: AIS's close box is labelled as closing, and in OSY the window lights work:
red closes (AIS's own close), yellow folds to the heading and is remembered, green unfolds and
shows all items. Outside OSY there are no lights and nothing stays folded; without the AIS+ look
AIS's box is left exactly as it was."""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import HERE, LAUNCH, check, done, open_ais, cleanup
from playwright.sync_api import sync_playwright
fix = (HERE / 'fixtures/home-cards.html').read_text()
cards = re.search(r'<div id="vsechny-polozky">.*</div>\s*</body>', fix, re.S).group(0).replace('</body>', '')
style = re.search(r'<style>.*?</style>', fix, re.S).group(0)
# Stand-ins for AIS's handlers: the close box removes the card, the "v" link marks it expanded.
AIS_JS = """<script>document.addEventListener('click', (e) => {
  const close = e.target.closest('.menusectionclose'); if (close) { e.preventDefault(); window.__closed = close.closest('.polozky-obal').id; close.closest('.polozky-obal').remove(); }
  const more = e.target.closest('.sekce-drive'); if (more) { e.preventDefault(); window.__more = more.closest('.polozky-obal').id; }
});</script>"""
def open_page(b, theme, folded=None):
    store = {'local': {'settings': {'theme': theme, 'mode': 'light', 'ui': {'order': ['today'], 'today': True}}}, 'sync': {}}
    if folded: store['local']['ap:folded-cards'] = folded
    return open_ais(b, store, f'<div id="stranka"><main><div id="menitko"></div>{cards}</main></div>', '_cc', '?lang=sk', head=style + AIS_JS)
SET = "async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }"
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = open_page(b, 'osy')
    first = pg.evaluate("() => document.querySelector('#vsechny-polozky .polozky-obal[id]').id")
    n_cards = pg.evaluate("() => document.querySelectorAll('#vsechny-polozky .polozky-obal[id]').length")
    st = pg.evaluate("""() => ({ cards: document.querySelectorAll('#vsechny-polozky .sekce-nadpis > .ap-lights').length,
      panels: document.querySelectorAll('.ap-panel-head > .ap-lights').length })""")
    check(st['cards'] == n_cards and st['panels'] >= 1, f'osy: lights on every card and panel {st}')
    sel = f'#{first} .ap-light-'
    pg.click(sel + 'fold'); pg.wait_for_timeout(300)
    f1 = pg.evaluate(f"""async () => ({{ folded: document.getElementById('{first}').classList.contains('ap-folded'),
      listHidden: getComputedStyle(document.querySelector('#{first} .polozky ul')).display === 'none',
      stored: (await chrome.storage.local.get('ap:folded-cards'))['ap:folded-cards'] }})""")
    check(f1['folded'] and f1['listHidden'] and f1['stored'] == [first], f'yellow folds the card to its heading and remembers it {f1}')
    other = open_page(b, 'osy', [first])
    check(other.evaluate(f"() => document.getElementById('{first}').classList.contains('ap-folded')"), 'a stored fold applies on the next visit')
    other.close()
    pg.click(sel + 'open'); pg.wait_for_timeout(300)
    f2 = pg.evaluate(f"() => [document.getElementById('{first}').classList.contains('ap-folded'), window.__more || null]")
    check(f2[0] is False and f2[1] == first, f'green unfolds and asks AIS for all items {f2}')
    pg.click(sel + 'fold'); pg.wait_for_timeout(200)
    pg.evaluate(SET, 'classic'); pg.wait_for_timeout(700)
    f3 = pg.evaluate(f"() => [document.querySelectorAll('.ap-lights').length, document.getElementById('{first}').classList.contains('ap-folded')]")
    check(f3 == [0, False], f'another theme: no lights and the card shows in full {f3}')
    x = pg.evaluate("""() => { const a = document.querySelector('#vsechny-polozky .menusectionclose a');
      return { label: a.getAttribute('aria-label'), title: a.title, mark: getComputedStyle(a, '::before').width, orig: getComputedStyle(a.firstElementChild).visibility }; }""")
    check(x['label'] == 'Zavrieť kartu' and x['title'] == 'Zavrieť kartu' and x['mark'] == '10px' and x['orig'] == 'hidden', f'classic: the close box is a labelled cross {x}')
    pg.evaluate(SET, 'osy'); pg.wait_for_timeout(700)
    check(pg.evaluate(f"() => document.getElementById('{first}').classList.contains('ap-folded')"), 'back in osy the card is folded again')
    pg.click(sel + 'close'); pg.wait_for_timeout(300)
    check(pg.evaluate("() => window.__closed") == first, 'red runs AIS\'s own close')
    pg.evaluate(SET, 'none'); pg.wait_for_timeout(700)
    n = pg.evaluate("""() => { const a = document.querySelector('#vsechny-polozky .menusectionclose a');
      return { label: a.getAttribute('aria-label'), mark: getComputedStyle(a, '::before').content, orig: getComputedStyle(a.firstElementChild).visibility, lights: document.querySelectorAll('.ap-lights').length }; }""")
    check(n['label'] is None and n['mark'] in ('none', 'normal') and n['orig'] == 'visible' and n['lights'] == 0, f'Bez vzhľadu: AIS close box untouched {n}')
    pg.close()
    cleanup('_cc')
done()
