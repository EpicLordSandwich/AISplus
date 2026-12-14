"""Greeting and signature in an AIS mail: into a new message, above the quote of a reply or a
forward, never into a draft that already has text, and only once. Settings page saves them."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
LAUNCH = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent).resolve()
HERE = pathlib.Path(__file__).resolve().parent
scripts = json.loads((ROOT / 'manifest.json').read_text())['content_scripts'][0]['js']
G, SIG = 'Dobrý deň,', 'S pozdravom\nJakub Bystrý'
# The reply body as AIS builds it (shape from a masked dump, fictional text).
QUOTE = '09. 12. 2026 10:00 doc. Mária Vzorová <maria.vzorova@stuba.sk> napísal(a):\n> \n> Dobrý deň,\n> \n> termín je posunutý.\n> \n> S pozdravom\n> M. Vzorová\n> '
REPLY = '\n\n' + QUOTE
DRAFT = 'Ďakujem za info, prídem.\n\nJakub\n\n' + QUOTE
fails = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
def run(b, body, compose):
    store = {'local': {'settings': {'theme': 'classic', 'compose': compose}}, 'sync': {}}
    tags = '\n'.join(f'<script src="{(ROOT / s).as_uri()}"></script>' for s in scripts)
    f = HERE / 'fixtures' / 'posta' / '_nova_zprava.html'
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(f'''<!doctype html><html><head><meta charset="utf-8">
<script>window.__AP_STORE__ = {json.dumps(store)};</script>
<script src="{(HERE / 'chrome-stub.js').as_uri()}"></script>
{tags}</head><body><div id="stranka"><form name="formular"><input id="To" name="To" type="text"><input name="Subject" type="text">
<textarea name="Data"></textarea><input name="send" type="submit" value="Odoslať"></form></div>
<script>document.querySelector('textarea').value = {json.dumps(body)};</script></body></html>''')
    pg = b.new_page()
    pg.goto(f.as_uri())
    pg.wait_for_timeout(600)
    # a later DOM change makes the features update again; nothing may be added twice
    pg.evaluate("document.body.appendChild(document.createElement('div'))")
    pg.wait_for_timeout(500)
    r = pg.evaluate("() => { const t = document.querySelector('textarea'); return { value: t.value, caret: t.selectionStart }; }")
    pg.close()
    f.unlink(missing_ok=True)
    return r
on = {'greeting': G, 'signature': SIG, 'onNew': True, 'onReply': True}
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--allow-file-access-from-files'])
    r = run(b, '', on)
    check(r['value'] == G + '\n\n\n\n' + SIG and r['caret'] == len(G) + 2, f'new message: greeting, caret, signature {r!r}')
    r = run(b, REPLY, on)
    check(r['value'] == G + '\n\n\n\n' + SIG + '\n\n' + QUOTE and r['caret'] == len(G) + 2, 'reply: both above the quote, quote intact, once')
    r = run(b, DRAFT, on)
    check(r['value'] == DRAFT, 'draft with own text is left alone')
    r = run(b, REPLY, dict(on, onReply=False))
    check(r['value'] == REPLY, 'replies off: nothing added')
    r = run(b, '', dict(on, onNew=False))
    check(r['value'] == '', 'new messages off: nothing added')
    r = run(b, '', dict(on, greeting=''))
    check(r['value'] == '\n\n' + SIG and r['caret'] == 0, f'signature only {r!r}')
    r = run(b, '', {'greeting': '  ', 'signature': '', 'onNew': True, 'onReply': True})
    check(r['value'] == '', 'nothing set: nothing added')

    pg = b.new_page()
    pg.add_init_script('window.__AP_STORE__ = {"local":{},"sync":{}};\n' + (HERE / 'chrome-stub.js').read_text())
    pg.goto((ROOT / 'options/options.html').as_uri() + '#posta')
    pg.wait_for_timeout(400)
    pg.fill('#composeGreeting', G)
    pg.fill('#composeSignature', SIG)
    pg.uncheck('#composeOnReply')
    pg.wait_for_timeout(900)
    saved = pg.evaluate("async () => (await chrome.storage.local.get('settings')).settings.compose")
    check(saved == {'greeting': G, 'signature': SIG, 'onNew': True, 'onReply': False}, f'settings page saves them {saved}')
    b.close()
sys.exit(1 if fails else 0)
