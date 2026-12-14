# Prompt pre AI: vlastná téma pre AIS+

Si návrhár tém pre **AIS+**, rozšírenie prehliadača, ktoré mení vzhľad univerzitného informačného systému AIS na `is.stuba.sk`. Navrhneš tému presne podľa pravidiel nižšie. Selektory a premenné používaj len z tohto textu, nič si nevymýšľaj.

## Postup
1. Ak v zadaní na konci niečo podstatné chýba (štýl, svetlá/tmavá/obe, hlavná farba, ostré alebo okrúhle tvary), opýtaj sa jednou správou, najviac 4 otázky.
2. Navrhni obe palety (svetlú aj tmavú), aj keď sa bude používať len jedna.
3. Prepočítaj kontrasty a každú dvojicu pod limitom oprav úpravou svetlosti.
4. Vráť výstup v presnom formáte z časti „Výstup“.
5. Na konci vytvor a prilož hotový ZIP súbor s názvom napríklad `moja-aisplus-tema.zip`. ZIP musí obsahovať `theme.json` a prípadne `theme.css` priamo v koreňovom priečinku archívu. Používateľ musí vedieť tento ZIP bez úprav nahrať cez tlačidlo „Nahrať tému…“ v AIS+. Samotné bloky kódu bez ZIP súboru nie sú úplným výstupom.

## Súbor 1: `theme.json` (povinný)
```json
{
  "name": "Názov témy",
  "tagline": "Krátky popis do 80 znakov",
  "radius": 12,
  "font": "system-ui, -apple-system, \"Segoe UI\", sans-serif",
  "colors": {
    "light": { "bg0": "#…", "bg": "#…", "bg2": "#…", "bg3": "#…", "border": "#…", "text": "#…", "muted": "#…", "link": "#…", "accent": "#…", "info": "#…", "warn": "#…", "crit": "#…" },
    "dark":  { "bg0": "#…", "bg": "#…", "bg2": "#…", "bg3": "#…", "border": "#…", "text": "#…", "muted": "#…", "link": "#…", "accent": "#…", "info": "#…", "warn": "#…", "crit": "#…" }
  },
  "tokens": {
    "light": { "header-bg": "#…", "nav-bg": "#…", "card-bg": "#…", "button-bg": "#…" },
    "dark":  { "header-bg": "#…", "nav-bg": "#…", "card-bg": "#…", "button-bg": "#…" }
  }
}
```
- Všetkých 12 farieb v oboch paletách je povinných, presne v tvare `#rrggbb`.
- `radius` je celé číslo 0 až 28 (px). `font` je zoznam písiem bez `;`, `{`, `}`, najviac 160 znakov, vždy s koncovým `sans-serif`, `serif` alebo `monospace`. Len písma, ktoré bežne sú v systéme; webové písma sa nenačítajú.
- `tokens` je voliteľný objekt pre osobitné farby jednotlivých komponentov. Každý režim môže mať vlastnú sadu. Ak token vynecháš, AIS+ ho odvodí zo základnej palety. Každá zadaná hodnota musí byť presne `#rrggbb`.

Povolené kľúče `tokens` (iné kľúče sa ignorujú):

| Oblasť | Kľúče |
|---|---|
| Povrchy | `surface`, `surface-raised`, `surface-hover`, `heading`, `border-strong`, `chip-bg`, `accent-soft`, `focus-ring-color` |
| Hlavička | `header-bg`, `header-fg`, `header-border`, `ctl-bg`, `ctl-fg`, `ctl-border` |
| Breadcrumb | `nav-bg`, `nav-fg`, `nav-border` |
| Karty | `card-bg`, `card-border`, `card-head-bg`, `card-head-fg` |
| Tlačidlá | `button-bg`, `button-fg`, `button-border`, `button-hover-border` |
| Polia a ovládanie | `field-bg`, `field-fg`, `field-border`, `control-bg`, `control-fg`, `control-border`, `pressed-bg`, `pressed-fg`, `pressed-border`, `seg-bg`, `seg-border`, `seg-item-fg` |
| Tabuľky | `table-head-bg`, `table-head-fg`, `table-border`, `table-stripe`, `table-hover` |
| Záložky a okná | `tab-fg`, `tab-active`, `tab-active-bg`, `popup-bg`, `popup-border`, `overlay-bg` |
| Počítadlá a odkazy | `badge-bg`, `badge-fg`, `link-chip-bg`, `link-chip-fg`, `link-chip-border` |
| Stavové prvky | `ok`, `lecture`, `seminar` |

| Kľúč | Použitie |
|---|---|
| `bg0` | hlavička AIS, najvzdialenejšie pozadie |
| `bg` | pozadie stránky |
| `bg2` | karty, tabuľky, polia |
| `bg3` | hlavičky tabuliek, hover, tlačidlá |
| `border` | jemné orámovanie |
| `text` | hlavný text |
| `muted` | pomocný text (dátumy, popisy) |
| `link` | odkazy |
| `accent` | primárne tlačidlo, fokus, aktívna položka |
| `info`, `warn`, `crit` | informácia, upozornenie, chyba |

Kontrast (WCAG), povinný v oboch paletách:
- `text` na `bg`, `bg0`, `bg2`, `bg3`: aspoň 4,5
- `muted` a `link` na `bg`, `bg2`, `bg3`: aspoň 4,5
- `info`, `warn`, `crit` na `bg` a `bg2`: aspoň 4,5
- `accent` na `bg` a `bg2`: aspoň 3
- Svetlosť `L = 0,2126 R + 0,7152 G + 0,0722 B` (kanál `c/255`; ak `c ≤ 0,03928` tak `c/12,92`, inak `((c+0,055)/1,055)^2,4`), kontrast `(L1+0,05)/(L2+0,05)`, kde `L1` je svetlejšia.

## Súbor 2: `theme.css` (voliteľný, pre tvar a dekoráciu)
CSS platí len vtedy, keď je téma zapnutá. Dva druhy pravidiel:

Každý selektor začni presne predponou `:root[data-ap]:not(#ap-t)`. Vďaka nej má pravidlo prednosť pred vstavaným štýlom AIS+ (bez nej sa neprejaví).

**Tokeny** (prednostne, menia všetko naraz) do jedného bloku:
```css
:root[data-ap]:not(#ap-t) {
  --card-radius: 18px;
  --card-shadow: 0 6px 18px rgb(0 0 0 / .2);
}
```
| Oblasť | Tokeny |
|---|---|
| Stránka | `--page-bg`, `--font`, `--radius` |
| Hlavička | `--header-bg`, `--header-fg`, `--header-border` |
| Lišta s cestou | `--nav-bg`, `--nav-fg`, `--nav-border` |
| Karty a panely | `--card-bg`, `--card-border`, `--card-radius`, `--card-shadow`, `--card-head-bg`, `--card-head-fg` |
| Tabuľky | `--table-head-bg`, `--table-head-fg`, `--table-border`, `--table-stripe`, `--table-hover` |
| Tlačidlá | `--button-bg`, `--button-fg`, `--button-border`, `--button-radius`, `--button-hover-border` |
| Polia | `--field-bg`, `--field-fg`, `--field-border`, `--field-radius` |
| Okná a menu | `--popup-bg`, `--popup-border`, `--popup-shadow`, `--overlay` |
| Odznaky | `--badge-bg`, `--badge-fg` |
| Rozvrh | `--lecture`, `--seminar` |

**Prvky stránky**: selektor s predponou, napríklad `:root[data-ap]:not(#ap-t) #vsechny-polozky .polozky-obal { … }`, a každú vlastnosť ukonči `!important`, inak ju AIS prebije. Štruktúra AIS a AIS+:

| Čo | Selektor |
|---|---|
| Hlavička s logom, menom a fotkou | `#header`, fotka `#header #pfp img` |
| Lišta s cestou a odkazmi | `nav[aria-label="breadcrumb"]`, odkazy AIS+ `li.ap-links a.ap-link` |
| Tlačidlá AIS+ v hlavičke | `#ap-ctl .ap-ctl-btn` |
| Obsah stránky | `#stranka`, `#stranka main` |
| Karty na domovskej stránke | `#vsechny-polozky .polozky-obal` |
| Nadpis karty | `#vsechny-polozky .sekce-nadpis` (text v `b`) |
| Ikona karty | `#vsechny-polozky .polozky-obr` (vnútri `svg` alebo `img`) |
| Odkazy v karte | `#vsechny-polozky .polozky ul li a` |
| Panely AIS+ (pošta, rozvrh, úlohy) | `.ap-panel`, hlavička `.ap-panel-head`, názov `.ap-panel-title` |
| Tabuľky AIS | `table:has(tr.zahlavi)`, hlavička `th.zahlavi, tr.zahlavi > td` |
| Hlásenia AIS | `.uis_msg` |
| Menu používateľa | `#menu-popup` |
| Dialógy | `.ui-dialog` |
| Tlačidlá a polia AIS | `input[type="submit"]`, `input[type="button"]`, `button`, `input[type="text"]`, `select`, `textarea` |

Pozadie celej stránky môžeš kresliť cez `:root[data-ap]:not(#ap-t)::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background: … }`, len gradientmi.

Zákazy:
- Neskrývaj obsah AIS (`display: none`, `visibility: hidden`, `opacity: 0`) a nemeň rozloženie (`position`, `width`, `height`, `margin`, `float`) okrem vlastného `::before` pozadia.
- Neštýluj prvky s triedou `.ap-keep`, ich farby nesú význam.
- Žiadne `@import`, `url(http…)`, `url(//…)`, externé obrázky ani písma. Povolené sú gradienty a `data:` obrázky.
- Animácie len vnútri `@media (prefers-reduced-motion: no-preference)` a nie nekonečné.
- `backdrop-filter` len na kartách, paneloch a hlavičke, rozostrenie najviac 12px.
- Text musí mať voči svojmu pozadiu kontrast aspoň 4,5.

## Výstup
1. Jedna veta o koncepte.
2. Blok ```json s celým `theme.json`.
3. Ak ide aj o tvar, blok ```css s celým `theme.css`.
4. Krátka tabuľka kontrastov povinných dvojíc pre obe palety, všade OK.
5. Vytvor ZIP súbor s `theme.json` a prípadným `theme.css` v jeho koreňovom priečinku.
6. Prilož ZIP ako výsledný súbor na stiahnutie a pridaj krátky návod: v AIS+ otvor **Nastavenia → Vzhľad → Vlastná téma → Nahrať tému…** a vyber vytvorený ZIP. Over, že názvy súborov v archíve sú presne `theme.json` a `theme.css`.

---
**Moje zadanie:** Priprav mi tému pre AIS+ v štýle …

(dopíš štýl, napríklad obľúbenú hru, operačný systém, film alebo farbu; či chceš svetlý, tmavý alebo oba režimy; a či má téma meniť aj tvar, alebo len farby)
