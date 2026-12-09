"""jQuery UI dialogs in a dark theme: the button pane and the dialog's own text follow the theme
(AIS's "Pridať tag" dialog had a white button pane and an unreadable label)."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
# jQuery UI 1.14 defaults that matter here, and the dialog as AIS builds it (fictional text).
JQUI = '''.ui-widget-content { border: 1px solid #c5c5c5; background: #ffffff; color: #333333; }
.ui-widget-header { border: 1px solid #dddddd; background: #e9e9e9; color: #333333; font-weight: bold; }
.ui-dialog { position: absolute; padding: .2em; } .ui-dialog .ui-dialog-content { background: none; padding: .5em 1em; }
.ui-dialog .ui-dialog-buttonpane { border-width: 1px 0 0 0; padding: .3em 1em .5em .4em; }
.ui-button { background: #f6f6f6; border: 1px solid #c5c5c5; color: #454545; padding: .4em 1em; }'''
DIALOG = '''<div class="ui-dialog ui-corner-all ui-widget ui-widget-content ui-front ui-dialog-buttons" style="top: 40px; left: 40px; width: 350px;">
<div class="ui-dialog-titlebar ui-corner-all ui-widget-header ui-helper-clearfix"><span class="ui-dialog-title">Pridať tag</span></div>
<div id="dialog_pridat_add" class="ui-dialog-content ui-widget-content"><table><tr><td></td></tr></table>
<table><tr><td></td></tr><tr><td id="label">Názov</td><td><input id="tag"></td></tr></table></div>
<div class="ui-dialog-buttonpane ui-widget-content ui-helper-clearfix"><div class="ui-dialog-buttonset"><button type="button" class="ui-button ui-corner-all ui-widget">Pridaj</button><button type="button" class="ui-button ui-corner-all ui-widget">Zrušiť</button></div></div></div>'''
def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    return .2126 * ch(c[0]) + .7152 * ch(c[1]) + .0722 * ch(c[2])
def ratio(a, b):
    x, y = lum(a), lum(b)
    return (max(x, y) + .05) / (min(x, y) + .05)
rgb = lambda s: tuple(int(v) for v in s[s.index('(') + 1:-1].replace(' ', '').split(',')[:3])
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    for theme, mode in [('classic', 'dark'), ('bios', 'dark'), ('classic', 'light')]:
        store = {'local': {'settings': {'theme': theme, 'mode': mode}}, 'sync': {}}
        tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
        page_file = HERE / 'fixtures' / '_dialog.html'
        page_file.write_text(f'''<!doctype html><html><head><meta charset="utf-8"><style>{JQUI}</style>
<link rel="stylesheet" href="{(ROOT / 'build/ais-plus.css').as_uri()}">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><p>AIS</p></div>{DIALOG}</body></html>''')
        pg = b.new_page()
        pg.goto(page_file.as_uri())
        pg.wait_for_timeout(600)
        c = pg.evaluate("""() => { const g = (s, p) => getComputedStyle(document.querySelector(s))[p];
          return { dialog: g('.ui-dialog', 'backgroundColor'), pane: g('.ui-dialog-buttonpane', 'backgroundColor'), label: g('#label', 'color') }; }""")
        pane = c['pane'] if c['pane'] != 'rgba(0, 0, 0, 0)' else c['dialog']
        check(rgb(pane) == rgb(c['dialog']), f'{theme} {mode}: button pane matches the dialog ({pane} vs {c["dialog"]})')
        r = ratio(rgb(c['label']), rgb(c['dialog']))
        check(r >= 4.5, f'{theme} {mode}: label reads on the dialog ({r:.2f}:1)')
        pg.close()
    b.close()
    (HERE / 'fixtures' / '_dialog.html').unlink(missing_ok=True)
sys.exit(1 if fails else 0)
