"""Switching from a fun theme back to a bare one without reloading must put back the whitespace
fun themes take out of the home-page cards (AIS's own layout relies on it)."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
CARD = '''<div class="polozky-obal"><div class="menu-drzak"></div><div class="ramecek-boky"><div>
<div class="polozky-obr"></div><div class="polozky prostor-ikona"><span class="sekce-nadpis"><b>Moje štúdium</b></span>&nbsp;&nbsp;
<ul><li><a href="#">Portál študenta</a></li></ul></div></div></div></div>'''
# The fixture writes "&nbsp;&nbsp;" and a line break after each heading: 3 characters.
COUNT = """() => [...document.querySelectorAll('#vsechny-polozky .polozky')].map((p) => {
  const h = p.querySelector('.sekce-nadpis'); let n = h.nextSibling, ws = 0;
  while (n && n.nodeType === 3) { ws += n.nodeValue.length; n = n.nextSibling; } return ws; })"""
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    store = {'local': {'settings': {'theme': 'crt'}}, 'sync': {}}
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    page_file = HERE / 'fixtures' / '_section_padding.html'
    page_file.write_text(f'''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><div id="vsechny-polozky">{CARD}{CARD}</div></div></body></html>''')
    pg = b.new_page()
    pg.goto(page_file.as_uri())
    pg.wait_for_timeout(600)
    before = pg.evaluate(COUNT)
    check(all(n == 0 for n in before), f'fun theme takes the whitespace out {before}')
    for th in ['none', 'nostalgia']:
        pg.evaluate("async (t) => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = t; await chrome.storage.local.set({ settings: s }); }", th)
        pg.wait_for_timeout(600)
        after = pg.evaluate(COUNT)
        check(all(n == 3 for n in after), f'switching to {th} puts it back {after}')
        pg.evaluate("async () => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = 'crt'; await chrome.storage.local.set({ settings: s }); }")
        pg.wait_for_timeout(600)
    pg.evaluate("async () => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = 'classic'; await chrome.storage.local.set({ settings: s }); }")
    pg.wait_for_timeout(600)
    check(all(n == 3 for n in pg.evaluate(COUNT)), 'general themes keep AIS whitespace too')
    b.close()
    page_file.unlink(missing_ok=True)
sys.exit(1 if fails else 0)
