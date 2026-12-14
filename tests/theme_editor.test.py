"""Editing your own theme on the AIS page: opened by link, every change shows on the page at once
without saving, Zrušiť and Escape put the page back, Uložiť stores and switches to the theme, and
editing it again updates the same theme. Settings open the editor on AIS."""
import json, os, pathlib, sys, threading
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
tags = '\n'.join(f'<script src="/{s}"></script>' for s in scripts)
store = {'local': {'settings': {'theme': 'classic', 'mode': 'light'}}, 'sync': {}}
(HERE / 'fixtures/_te.html').write_text(f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/build/ais-plus.css">
<script>window.__AP_STORE__ = {json.dumps(store)};</script><script src="/tests/chrome-stub.js"></script></head><body>
<div id="header"><div class="right"></div></div><div id="stranka"><main><div id="menitko"></div></main></div>{tags}</body></html>''')
VAR = "(n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()"
SETTINGS = "async () => (await chrome.storage.local.get('settings')).settings"
def pick(pg, key, value):
    pg.evaluate("([k, v]) => { const i = document.querySelector('#ap-theme-editor input[data-key=\"' + k + '\"]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }", [key, value])
    pg.wait_for_timeout(150)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1300, 'height': 900})
    errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/tests/fixtures/_te.html#ap-theme-editor'); pg.wait_for_timeout(1500)
    check(pg.locator('#ap-theme-editor').count() == 1 and pg.evaluate('location.hash') == '', 'the link opens the editor and the address is tidied')
    before = pg.evaluate(VAR, '--accent')
    pick(pg, 'accent', '#c0306a')
    got = pg.evaluate(VAR, '--accent')
    check(got == '#c0306a' and pg.evaluate("document.documentElement.getAttribute('data-ap-theme')") == 'c-__live-preview', f'a picked colour shows on the page at once ({got})')
    check((pg.evaluate(SETTINGS) or {}).get('theme') in (None, 'classic'), 'nothing is saved while editing')
    pg.click('#ap-theme-editor .ap-te-mode button[data-mode="dark"]'); pg.wait_for_timeout(200)
    check(pg.evaluate("document.documentElement.getAttribute('data-ap-mode')") == 'dark', 'switching to the dark palette previews dark mode')
    pg.click('#ap-theme-editor .ap-te-mode button[data-mode="light"]'); pg.wait_for_timeout(200)
    pick(pg, 'text', '#ffffff')
    low = pg.evaluate("() => [...document.querySelectorAll('.ap-te-checks li.is-low small')].map((s) => s.textContent)")
    check('málo kontrastné' in low, f'unreadable text is pointed out {low}')
    pg.click('#ap-theme-editor .ap-btn:not(.ap-btn-primary)'); pg.wait_for_timeout(300)
    check(pg.locator('#ap-theme-editor').count() == 0 and pg.evaluate(VAR, '--accent') == before and pg.evaluate("document.documentElement.getAttribute('data-ap-mode')") == 'light', 'Zrušiť puts the page back')
    pg.evaluate("AP.themeEditor.open()"); pg.wait_for_timeout(300)
    pick(pg, 'accent', '#2a7d4f')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check(pg.locator('#ap-theme-editor').count() == 0 and pg.evaluate(VAR, '--accent') == before, 'Escape cancels too')
    pg.evaluate("AP.themeEditor.open()"); pg.wait_for_timeout(300)
    pg.fill('#ap-theme-editor .ap-te-name input', 'Lesná')
    pick(pg, 'accent', '#2a7d4f'); pick(pg, 'bg2', '#f4f8f2')
    pg.click('#ap-theme-editor .ap-btn-primary'); pg.wait_for_timeout(700)
    s = pg.evaluate(SETTINGS)
    check(s['theme'] == 'c-lesna' and 'c-lesna' in s['customThemes'] and s['customThemes']['c-lesna']['light']['accent'] == '#2a7d4f', f'Uložiť stores the theme and switches to it ({s["theme"]})')
    check(pg.locator('#ap-theme-editor').count() == 0 and pg.evaluate(VAR, '--accent') == '#2a7d4f', 'the saved theme stays on the page')
    pg.evaluate("AP.themeEditor.open()"); pg.wait_for_timeout(300)
    check(pg.input_value('#ap-theme-editor .ap-te-name input') == 'Lesná', 'opening again edits your theme')
    pick(pg, 'accent', '#1f5f3c')
    pg.click('#ap-theme-editor .ap-btn-primary'); pg.wait_for_timeout(700)
    s = pg.evaluate(SETTINGS)
    check(list(s['customThemes']) == ['c-lesna'] and s['customThemes']['c-lesna']['light']['accent'] == '#1f5f3c', 'saving again updates the same theme')
    # The settings editor sends its draft through storage; AIS tabs must show it too.
    pg.evaluate("""async () => { const s = (await chrome.storage.local.get('settings')).settings; const t = s.customThemes['c-lesna'];
      await chrome.storage.local.set({ 'ap:theme-preview': Object.assign({}, t, { colors: { light: Object.assign({}, t.light, { accent: '#aa2233' }), dark: t.dark } }) }); }""")
    pg.wait_for_timeout(400)
    check(pg.evaluate(VAR, '--accent') == '#aa2233', 'a draft from the settings editor shows on the AIS page')
    pg.evaluate("chrome.storage.local.remove('ap:theme-preview')"); pg.wait_for_timeout(400)
    check(pg.evaluate(VAR, '--accent') == '#1f5f3c', 'and goes away when the settings editor closes')
    check(not errors, f'no page errors {errors}')
    pg.close()
    (HERE / 'fixtures/_te.html').unlink(missing_ok=True)
    # Settings: the main action opens AIS with the editor.
    op = b.new_page()
    op.add_init_script('window.__AP_STORE__ = {"local": {"ap:last-origin": "https://is.uniag.sk"}, "sync": {}};\n' + (HERE / 'chrome-stub.js').read_text()
                       + '\nchrome.tabs = Object.assign(chrome.tabs || {}, { create: (o) => { window.__opened = o.url; return Promise.resolve({}); } });')
    op.goto((ROOT / 'options/options.html').as_uri() + '#vzhlad'); op.wait_for_timeout(700)
    op.click('#editOnAis'); op.wait_for_timeout(300)
    check(op.evaluate('window.__opened') == 'https://is.uniag.sk/auth/?lang=sk#ap-theme-editor', f'settings open the editor on the school site used last ({op.evaluate("window.__opened")})')
sys.exit(1 if fails else 0)
