"""Own theme from a file: theme.json alone, theme.json + theme.css picked together, or a zip;
the theme's CSS beats the built-in look with the documented prefix and only while it is active."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
F = HERE / 'fixtures'
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    # ---------- settings page ----------
    def fresh():
        pg = b.new_page()
        pg.on('pageerror', lambda e: fails.append('page error: ' + str(e)))
        pg.add_init_script('window.__AP_STORE__ = ' + json.dumps({'local': {'settings': {'theme': 'classic'}}, 'sync': {}}) + ';\n' + (HERE / 'chrome-stub.js').read_text())
        pg.goto((ROOT / 'options/options.html').as_uri() + '#vzhlad')
        pg.wait_for_timeout(400)
        return pg
    saved = lambda pg: pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings")
    # The zip fixture is built here: *.zip files are ignored by git, so it cannot be checked in.
    import zipfile
    with zipfile.ZipFile(F / 'theme-test.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        z.write(F / 'theme-test.json', 'theme-test.json'); z.write(F / 'theme-test.css', 'theme-test.css')
    for label, files in [('JSON alone', [F / 'theme-test.json']), ('JSON + CSS together', [F / 'theme-test.json', F / 'theme-test.css']), ('zip', [F / 'theme-test.zip'])]:
        pg = fresh()
        check(pg.evaluate("() => !document.getElementById('customThemeCard').hidden && document.getElementById('copyPrompt').closest('.panel').id === 'vzhlad'"), f'{label}: card and prompt button are in Vzhľad')
        pg.set_input_files('#themeFile', [str(f) for f in files])
        pg.wait_for_timeout(600)
        s = saved(pg)
        th = s['customThemes'].get(s['theme']) if s['theme'].startswith('c-') else None
        check(th is not None and th['name'] == 'Test Zip', f'{label}: imported and switched on ({s["theme"]})')
        if label != 'JSON alone':
            check(th and 'rgb(1, 2, 3)' in th['css'] and '@import' not in th['css'], f'{label}: CSS kept, @import stripped')
            theme_for_page = {'theme': s['theme'], 'customThemes': s['customThemes']}
        else:
            check(th and th['css'] == '', f'{label}: no CSS')
        pg.close()
    pg = b.new_page()
    pg.add_init_script('window.__AP_STORE__ = {"local":{},"sync":{}};\n' + (HERE / 'chrome-stub.js').read_text())
    pg.add_init_script("navigator.clipboard.writeText = async (t) => { window.__copied = t; };")
    pg.add_init_script("chrome.runtime.getURL = (p) => " + json.dumps(ROOT.as_uri() + '/') + " + p;")
    pg.goto((ROOT / 'options/options.html').as_uri() + '#vzhlad')
    pg.wait_for_timeout(400)
    pg.click('#copyPrompt')
    pg.wait_for_timeout(500)
    copied = pg.evaluate("() => window.__copied || ''")
    check(copied.rstrip().endswith('a či má téma meniť aj tvar, alebo len farby)') and 'Priprav mi tému pre AIS+ v štýle' in copied and ':not(#ap-t)' in copied, 'prompt copied with the structure and the request to fill in')
    pg.close()

    # ---------- AIS page ----------
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    card = '<div id="sekce-1" class="polozky-obal"><div class="menu-drzak"></div><div class="ramecek-boky"><div><div class="polozky-obr"></div><div class="polozky"><span class="sekce-nadpis"><b>K</b></span><ul><li><a href="#">x</a></li></ul></div></div></div></div>'
    store = {'local': {'settings': theme_for_page}, 'sync': {}}
    page_file = F / '_custom_theme.html'
    page_file.write_text(f'''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><main><div id="vsechny-polozky">{card}</div></main></div></body></html>''')
    pg = b.new_page()
    pg.goto(page_file.as_uri())
    pg.wait_for_timeout(700)
    look = lambda: pg.evaluate("() => { const c = getComputedStyle(document.querySelector('.polozky-obal')); return { bg: c.backgroundColor, radius: c.borderTopLeftRadius }; }")
    l = look()
    check(l == {'bg': 'rgb(1, 2, 3)', 'radius': '19px'}, f'theme CSS beats the built-in card look {l}')
    pg.evaluate("async () => { const s = (await chrome.storage.local.get('settings')).settings; s.theme = 'classic'; await chrome.storage.local.set({ settings: s }); }")
    pg.wait_for_timeout(500)
    l = look()
    check(l['bg'] != 'rgb(1, 2, 3)' and l['radius'] != '19px', f'and stops when another theme is picked {l}')
    b.close()
    page_file.unlink(missing_ok=True)
sys.exit(1 if fails else 0)
