# Phase 1 – stabilizácia a bezpečnosť

## Čo je zahrnuté

- `npm test` kontroluje syntax všetkých JavaScript súborov a spúšťa Node testy.
- Pridané regresné testy validácie vlastných URL, tém a CSS.
- GitHub Actions spúšťa rýchle kontroly pri push a pull requestoch.
- Samostatný browser job spúšťa existujúce Playwright testy v Chromium.
- Opravený testovací fixture v `tests/compose.test.py`: cieľový adresár sa vytvorí pred zápisom súboru.

## Bezpečnostné pozorovania z auditu

- Vlastné odkazy prechádzajú cez `AP.cleanUrl`; schémy `javascript:`, `data:` a `file:` sú odmietnuté.
- Odkazy rozvrhu sa validujú v `src/core/schedule.js` a obmedzujú sa na HTTP(S) hostiteľov `is.stuba.sk`.
- Odkazy pošty sa pred vykreslením znovu kontrolujú voči aktuálnemu originu.
- Importované témy prechádzajú cez `AP.validateTheme`; používateľské CSS prechádza cez `AP.sanitizeCss`.
- Jediné nájdené `innerHTML` v JavaScripte (`options/options.js`) vkladá dve pevné, zdrojovým kódom definované SVG ikony pre ovládanie poradia panelov. Nie je napojené na importované ani používateľské dáta.
- V zdrojových JS súboroch nebolo nájdené použitie `eval()` ani `new Function()`.

## Limity

CSS sanitizér je obranný filter, nie plnohodnotný parser CSS. Vlastné CSS je používateľom zadaný kód určený na úpravu vzhľadu AIS stránky; pri zdieľaní tém treba považovať CSS za aktívny obsah a importovať ho len z dôveryhodných zdrojov.

Browser testy potrebujú Chromium a Playwright. Lokálne ich spúšťaj v prostredí, ktoré povoľuje Playwrightu otvárať lokálne fixture stránky a testovací HTTP server.
