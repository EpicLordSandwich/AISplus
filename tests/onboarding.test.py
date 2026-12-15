"""First visit to the settings: "ahoj" over a gradient, then a tour that opens the sections it
explains, with skip at the bottom right and previous/next at the bottom centre. Shown once."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers'))
from browser import HERE, LAUNCH, ROOT, check, done
from playwright.sync_api import sync_playwright
stub = (HERE / 'chrome-stub.js').read_text()
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1366, 'height': 800})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.add_init_script('window.__AP_ONBOARDING__ = true; window.__AP_STORE__ = ' + json.dumps({'local': {}, 'sync': {}}) + ';\n' + stub)
    pg.goto((ROOT / 'options/options.html').as_uri()); pg.wait_for_timeout(900)
    check(pg.locator('.ob-hello').count() == 1 and pg.locator('.ob-ahoj path').count() == 2, 'a first visit opens the welcome with the written "ahoj"')
    pg.wait_for_selector('.ob-hello-go', state='visible'); pg.click('.ob-hello-go'); pg.wait_for_timeout(700)
    check(pg.locator('.ob-tour .ob-card').count() == 1, 'the tour follows the welcome')
    box = pg.locator('.ob-skip').bounding_box(); nav = pg.locator('.ob-nav').bounding_box()
    check(box['x'] > 1100 and box['y'] > 700, f'skip sits at the bottom right {box}')
    check(abs(nav['x'] + nav['width'] / 2 - 683) < 4 and nav['y'] > 700, f'previous/next sit at the bottom centre {nav}')
    for _ in range(3): pg.click('.ob-nav .ob-btn-primary'); pg.wait_for_timeout(500)
    check(pg.evaluate('location.hash') == '#vzhlad' and pg.locator('.ob-title').text_content() == 'Témy', 'a step opens the section it explains')
    pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(500)
    check(pg.locator('.ob-title').text_content() == 'Hľadanie', 'the left arrow goes a step back')
    pg.click('.ob-skip'); pg.wait_for_timeout(400)
    stored = pg.evaluate("async () => (await chrome.storage.local.get('ap:onboarding'))['ap:onboarding']")
    check(pg.locator('.ob-tour').count() == 0 and stored and stored['done'], f'skip closes the tour and remembers it {stored}')
    # The stub's storage does not survive a reload, so the next visit is a new page with the flag.
    pg = b.new_page(viewport={'width': 1366, 'height': 800})
    pg.add_init_script('window.__AP_ONBOARDING__ = true; window.__AP_STORE__ = ' + json.dumps({'local': {'ap:onboarding': stored}, 'sync': {}}) + ';\n' + stub)
    pg.goto((ROOT / 'options/options.html').as_uri()); pg.wait_for_timeout(900)
    check(pg.locator('.ob-hello').count() == 0, 'it is not shown again')
    pg.click('a[href="#pomocnik"]'); pg.click('#replayTour'); pg.wait_for_timeout(600)
    check(pg.locator('.ob-hello').count() == 1, 'Pomocník can start it again')
    check(not errors, f'no page errors {errors}')
done()
