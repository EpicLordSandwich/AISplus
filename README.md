# AIS+

AIS+ je neoficiálne rozšírenie pre AIS na STU (`is.stuba.sk`). Upravuje vzhľad rozhrania a pridáva nástroje na každodenné používanie. Nie je vytvorené ani podporované Slovenskou technickou univerzitou.

## Funkcie

- Domovská stránka s panelmi Dnes, Rozvrh, Pošta, Úlohy a Pomodoro; rozloženie a obsah dlaždíc sa upravujú priamo v náhľade.
- Panel Dnes zobrazuje údaje načítané z prihláseného AIS a lokálne uložené úlohy. Pri nedostupných údajoch zobrazí stav alebo chybu, nie vymyslený obsah.
- Focus Mode zvýrazní vybranú úlohu, obmedzí rušivé panely a spolupracuje s existujúcim Pomodoro časovačom.
- Notifikačné centrum sa vysúva ako bočný panel. Používateľ si vyberá a zoraďuje bloky Upozornenia, Rozvrh, Úlohy a Pošta. Predvolená skratka je `Alt + Shift + N` a možno ju zmeniť.
- Automatické prepínanie svetlej a tmavej témy podľa miestneho času v režime Auto.
- Vstavané témy vrátane Gruvbox (svetlá a tmavá paleta), Minimal OLED, Vysoký kontrast, Pastelová a ďalších špeciálnych tém.
- Vlastné pozadie pre svetlý a tmavý režim; pôvodné obrazové dáta sa ukladajú bez zmenšovania a prekódovania.
- Vlastné témy zo súboru alebo ZIP a vizuálny editor vlastnej témy: hlavička, breadcrumb, karty, tlačidlá, formuláre, ovládacie prvky, tabuľky, dialógy, počítadlá, stavové farby, písmo a zaoblenie.
- Vlastné ikony kariet, odkazy v hornej lište a farby počítadiel.
- Klávesové skratky, vyhľadávanie naprieč AIS, režimy pre farbosleposť, export a import nastavení.
- Voliteľné úpravy jednotlivých častí AIS a vlastné CSS.
- Lokálna prezývka, fotografia a demo režim.
- Vypnutie AIS+ na vybraných podstránkach.

## Inštalácia v Chrome

1. Stiahni a rozbaľ ZIP archív.
2. Otvor `chrome://extensions`.
3. Zapni **Režim pre vývojárov**.
4. Klikni na **Načítať rozbalené** a vyber priečinok `AISplus-main`, v ktorom sa nachádza `manifest.json`.

Po vydaní aktualizácie rozšírenie obnov cez tlačidlo obnovenia na karte rozšírení. Pred prechodom na novú verziu odporúčame exportovať nastavenia.

## Súkromie a oprávnenia

Rozvrh a pošta sa čítajú z AIS cez tvoju existujúcu prihlásenú reláciu. Úlohy, profilové údaje, avatar a pozadie sa ukladajú lokálne v prehliadači. Nastavenia, ktoré nie sú označené ako lokálne, sa môžu synchronizovať cez `chrome.storage.sync` podľa nastavení prehliadača.

AIS+ neposiela obsah pošty, rozvrhu ani úloh na externý server. Kontrola vydania je ručná: až po kliknutí na **Skontrolovať teraz** môže rozšírenie požiadať o voliteľné oprávnenie na `https://api.github.com/*`. Bez súhlasu sa GitHub API nekontaktuje. Rozšírenie nepoužíva systémové notifikácie prehliadača; notifikačné centrum je súčasťou stránky AIS.

## Vývoj a testovanie

Vyžaduje Node.js 20 alebo novší.

```bash
npm test
```

Tento príkaz kontroluje syntax JavaScriptu, reprodukovateľnosť generovaného CSS, štruktúru manifestu a regresné Node testy.

Samostatné browser testy používajú Playwright a Chromium. Niektoré testovacie prostredia môžu blokovať lokálne stránky alebo loopback HTTP server; testy spúšťaj v prostredí, ktoré tieto prístupy povoľuje:

```bash
pip install playwright
playwright install chromium
for test in tests/*.test.py; do python "$test"; done
```

Pred vydaním treba navyše manuálne overiť rozšírenie po prihlásení do AIS STU, najmä parsovanie aktuálneho rozvrhu, pošty a vzhľad jednotlivých typov stránok AIS.

## Dokumentácia

- [Stabilizácia a bezpečnosť](docs/phase-1-hardening.md)
- [Funkcie produktivity](docs/phase-3-features.md)
- [Redizajn admin panelu](docs/admin-settings-redesign.md)
- [Gruvbox a témy](docs/release-notes-2.3.2.md)
- [Dashboard, notifikácie a vlastná téma](docs/release-notes-2.4.0.md)
- [Stabilizácia oprávnení a histórie](docs/release-notes-2.4.1.md)
- [Aktuálne zmeny pred vydaním](docs/release-notes-2.4.2.md)
- [Dizajnové pravidlá a skills](docs/DESIGN-SKILLS.md)
