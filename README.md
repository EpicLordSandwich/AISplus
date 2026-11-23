# betterAIS

Neoficiálny doplnok pre [is.stuba.sk](https://is.stuba.sk) (AIS STU) pre študentov a zamestnancov STU. Pridáva tmavý režim a farebné témy, vymeniteľné komponenty, rýchlejšie triedenie tabuliek, vlastné odkazy v hlavičke, náhľad pošty a rozvrhu na hlavnej stránke, klávesové skratky a Demo profil na bezpečné zdieľanie obrazovky. Beta verzia – používanie na vlastné riziko.

Unofficial. Not affiliated with STU.

## Features

- Témy, light/dark/auto režim, vlastný akcent/odkaz/zaoblenie/písmo
- Pastelová téma: vyberieš farbu pri výbere témy a paleta sa dopočíta s WCAG kontrastom
- Vymeniteľné komponenty: 6 slotov (hlavička, karty, tlačidlá, polia, tabuľky, okná) × 5 variantov, živý náhľad v nastaveniach; pri témach s pevnou CSS je výber zablokovaný
- Špeciálne témy s vlastnou CSS vrstvou: Nostalgia, System X, Retro 95, Jantárový terminál, 8-Bit Green, Blue Screen Retro, Synthwave, CRT, Noviny, Blue Panel, Computer, OS Y, Frosted Glass, Console '06, Workbench Blue, Bee OS, Cloud City, Wave Menu, BIOS, E-Ink, Comic Pop, Pocket Terminal
- Štandardné témy: Default, None (bez vzhľadu, funkcie zostávajú), Minimal (OLED), Chladná, Soft Brown, Vysoký kontrast, Faculty Electrical, Faculty Materials, Faculty Civil, Faculty Chemistry, Faculty Architecture, Faculty IT, Faculty Mechanical
- Nostalgia: stránka vyzerá ako pri vypnutom betterAIS; výnimky sú bordová hlavička s tlačidlami a panel „Osobná administratíva" (svetlý aj tmavý režim)
- Vlastné klávesové skratky (záložka Skratky): nahrávanie kombinácií, 13 akcií, odkazy ako `goLink:<id>`, predvolené Ctrl+K a Ctrl+Shift+M
- Custom nickname and profile picture (file/URL/original)
- Rozvrh na domovskej stránke: Dnes / Zajtra / Celý týždeň, vlastné skupiny, 30-minútová vyrovnávacia pamäť
- Custom links in header bar + presets
- CSS snippets (sanitizované, max 60 000 znakov)
- Table-tools: sortable/filterable tables, CSV copy
- Globálne vyhľadávanie v AIS (Ctrl+K)
- Optional mail preview on home page (full width)
- Optional schedule preview on home page (full width)
- Voliteľný To-Do panel s úlohami, zápočtami a skúškami
- Kill-switch per page
- Demo profil (Eva Vzorová) s fiktívnou poštou, rozvrhom a To-Do; vývojárske nástroje Ctrl+Shift+U (dump) a Ctrl+Shift+Y (picker) fungujú len pri zapnutom Demo režime
- Pomocník: prehľad všetkých funkcií priamo v nastaveniach
- Vlastná téma cez AI: prompt sa skopíruje v Pokročilé → Zálohovanie a zdieľanie
- Export/import settings, cross-device sync (položky nad ~7 KB sa nesynchronizujú)
- Experimental auto-update from GitHub

## Install (sideload)

1. Download the latest release zip (`betterais-chrome-1.5.0.zip` alebo `betterais-firefox-1.5.0.zip`).
2. Chrome: `chrome://extensions` → Developer mode → Load unpacked (extracted folder).
3. Firefox: `about:debugging` → This Firefox → Load Temporary Add-on → `manifest.json`.

## Privacy

Everything runs locally in the browser. Settings are stored in `chrome.storage` (local + sync for cross-device). The extension does **not** send browsing data to any server. The optional experimental update check contacts GitHub only when enabled and triggered manually from settings.

The optional mail preview reads the AIS inbox list from the same site (`/auth/posta/slozka.pl`) using your existing login session, shows it on the main page, and caches the last list locally. It never opens, deletes or sends messages and uploads nothing. The optional schedule preview reads the current week's timetable from `/auth/katalog/rozvrhy_view.pl` with the student ID taken from the page header, and caches the raw HTML locally for 30 minutes. Neither uploads anything.

Demo režim používa výlučne fiktívne údaje. Počas neho rozšírenie nečíta tieto panely z AIS a nepíše do ich skutočných vyrovnávacích pamätí. Ostatný obsah stránky zostáva skutočný – pred zdieľaním obrazovky ho skontroluj. Prezývka, fotka a Demo režim sa nikam nesynchronizujú ani nie sú v exporte nastavení.

## Prezývka

Lokálna prezývka sa zobrazuje v hlavičke (`#header .info`) a v rozbaľovacom menu pri mene (`#menu-popup .user-info a`). Nadpisy stránok (napr. „Osobný rozvrh študenta …") zostávajú bez zmeny, aby sa neupravoval obsah AIS. Prezývka sa nikam nesynchronizuje.

## Development

```
npm test            # node --test tools/tests/*.mjs + contrast check
node --check *.js   # syntax check
npm run package     # Chrome + Firefox zip do dist/
```

No build step. Runtime is plain JS/CSS/HTML. Package coverage is checked by `tools/tests/manifest.test.mjs`.

## License

Free to use (see LICENSE).

#makeaisgreatagain
