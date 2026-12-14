"""Card controls: AIS's close box is labelled as closing, and in OSY the window lights work:
red closes (AIS's own close), yellow folds to the heading and is remembered, green unfolds and
shows all items. Outside OSY there are no lights and nothing stays folded; without the AIS+ look
AIS's box is left exactly as it was."""
import json, os, pathlib, re, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
class H(SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=str(ROOT), **k)
    def log_message(s, *_): pass
srv = ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []
def check(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
fix = (HERE / 'fixtures/home-cards.html').read_text()
cards = re.search(r'<div id="vsechny-polozky">.*</div>\s*</body>', fix, re.S).group(0).replace('</body>', '')
style = re.search(r'<style>.*?</style>', fix, re.S).group(0)
tags = '\n'.join(f'<script src="/{s}"></script>' for s in scripts)
# Stand-ins for AIS's handlers: the close box removes the card, the "v" link marks it expanded.
AIS_JS = """<script>document.addEventListener('click', (e) => {
  const close = e.target.closest('.menusectionclose'); if (close) { e.preventDefault(); window.__closed = close.closest('.polozky-obal').id; close.closest('.polozky-obal').remove(); }
  const more = e.target.closest('.sekce-drive'); if (more) { e.preventDefault(); window.__more = more.closest('.polozky-obal').id; }
});</script>"""
def open_page(b, theme, folded=None):
    store = {'local': {'settings': {'theme': theme, 'mode': 'light', 'ui': {'order': ['today'], 'today': True}}}, 'sync': {}}
    if folded: store['local']['ap:folded-cards'] = folded
    f = HERE / 'fixtures/_cc.html'
    f.write_text(f'''<!doctype html><html><head><meta charset="utf-8">{style}<link rel="stylesheet" href="/build/ais-plus.css">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="/tests/chrome-stub.js"></script>{AIS_JS}</head><body>
<div id="stranka"><main><div id="menitko"></div>{cards}</main></div>{tags}</body></html>''')
    pg = b.new_page(viewport={'width': 1300, 'height': 900})
    pg.goto(f'http://127.0.0.1:{srv.server_port}/tests/fixtures/_cc.html?lang=sk'); pg.wait_for_timeout(1500)
    return pg
SET = "async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }"
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = open_page(b, 'osy')
    first = pg.evaluate("() => document.querySelector('#vsechny-polozky .polozky-obal[id]').id")
    n_cards = pg.evaluate("() => document.querySelectorAll('#vsechny-polozky .polozky-obal[id]').length")
    st = pg.evaluate("""() => ({ cards: document.querySelectorAll('#vsechny-polozky .sekce-nadpis > .ap-lights').length,
      panels: document.querySelectorAll('.ap-panel-head > .ap-lights').length,
      closeShown: [...document.querySelectorAll('#vsechny-polozky .menusectionclose')].some((n) => getComputedStyle(n).display !== 'none') })""")
    check(st['cards'] == n_cards and st['panels'] >= 1, f'osy: lights on every card and panel {st}')
    check(not st['closeShown'], 'osy: AIS close box is replaced by the red light')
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
    (HERE / 'fixtures/_cc.html').unlink(missing_ok=True)
sys.exit(1 if fails else 0)
