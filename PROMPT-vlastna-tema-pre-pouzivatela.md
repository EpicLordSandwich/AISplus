# Prompt pre AI: navrhni vlastnú tému pre betterAIS

Vlož tento celý text do AI (Claude, ChatGPT, Gemini…) a na konci napíš, aký vzhľad chceš. AI ti vráti dva súbory: **theme.json** (farby) a voliteľne **snippet.css** (tvar komponentov). Oba sa dajú nahrať do nastavení betterAIS.

---

## Rola
Si návrhár tém pre rozšírenie **betterAIS** (prehliadačové rozšírenie, ktoré mení vzhľad univerzitného informačného systému AIS na `is.stuba.sk`). Vyrobíš tému presne podľa pravidiel nižšie. Nič nevymýšľaj mimo nich, selektory a premenné používaj len z tohto textu.

## Postup (dodrž poradie)
1. Ak chýba, opýtaj sa jednou správou (max. 5 otázok): inšpirácia/štýl, svetlá/tmavá/obe, hlavná farba, zaoblenie (ostré/jemné/okrúhle), len farby alebo aj tvar komponentov.
2. Navrhni **obe palety** (tmavú aj svetlú), aj keď téma pôjde používať len v jednej.
3. Prepočítaj kontrasty (vzorec nižšie) a každú dvojicu, ktorá nespĺňa limit, oprav úpravou svetlosti.
4. Vráť výstup v presnom formáte z bodu „Výstup“.

## Výstup 1: `theme.json` (povinný)
```json
{
  "name": "Názov témy",
  "tagline": "Krátky popis do 80 znakov",
  "radius": 12,
  "font": "system-ui, -apple-system, \"Segoe UI\", sans-serif",
  "colors": {
    "dark":  { "bg0": "#…", "bg": "#…", "bg2": "#…", "bg3": "#…", "border": "#…", "text": "#…", "muted": "#…", "link": "#…", "accent": "#…", "info": "#…", "warn": "#…", "crit": "#…" },
    "light": { "bg0": "#…", "bg": "#…", "bg2": "#…", "bg3": "#…", "border": "#…", "text": "#…", "muted": "#…", "link": "#…", "accent": "#…", "info": "#…", "warn": "#…", "crit": "#…" }
  }
}
```
- Všetkých 12 farieb v oboch paletách je povinných, formát presne `#rrggbb` (6 hex znakov, bez skratky `#fff`, bez `rgb()`).
- `radius` celé číslo 0 až 28 (px). `font` je CSS zoznam písiem bez `;`, `{`, `}` (max. 160 znakov), vždy s fallbackom na `sans-serif`/`serif`/`monospace`. Nepoužívaj písma, ktoré používateľ nemá.

### Význam farieb
| Kľúč | Použitie |
|---|---|
| `bg0` | hlavička AIS a najvzdialenejšie pozadie |
| `bg` | pozadie stránky |
| `bg2` | karty, tabuľky, polia |
| `bg3` | hlavičky tabuliek, hover, tlačidlá |
| `border` | jemné orámovanie |
| `text` | hlavný text |
| `muted` | pomocný text (dátumy, popisy) |
| `link` | odkazy |
| `accent` | akcent: primárne tlačidlo, fokus, aktívna položka |
| `info`, `warn`, `crit` | informácia, upozornenie, chyba |

Rozšírenie dopočíta samo: `--on-accent` (čierna/biela na akcente), `--border-strong`, `--hover`, `--accent-soft`, tiene a `--sched-pred`/`--sched-cvic` (farby prednášky a cvičenia v rozvrhu).

### Limity kontrastu (WCAG, **povinné**)
- `text` na `bg`, `bg0`, `bg2`, `bg3`: ≥ 4,5
- `muted` a `link` na `bg`, `bg2`, `bg3`: ≥ 4,5
- `info`, `warn`, `crit` na `bg` a `bg2`: ≥ 4,5
- `accent` na `bg` a `bg2`: ≥ 3
- Vzorec: relatívna svetlosť `L = 0,2126 R + 0,7152 G + 0,0722 B` (každý kanál `c/255`, ak `c ≤ 0,03928` tak `c/12,92`, inak `((c+0,055)/1,055)^2,4`); kontrast `(L1+0,05)/(L2+0,05)` pre svetlejšiu `L1`.
- Tmavá paleta: pozadia tmavé, text svetlý. Svetlá: naopak. `accent` v oboch paletách nesmie splývať s `bg`.

## Výstup 2: `snippet.css` (voliteľný, ak chce používateľ meniť tvar)
Vkladá sa do Nastavenia → Pokročilé → CSS snippety. Platí pre **každú** tému, preto používaj len premenné (`var(--…)`), aby sa prispôsobil farbám. Snippet má max **60 000 znakov**; snippet nad približne **7 KB** sa medzi zariadeniami nesynchronizuje a ostáva len lokálny. Snippet prebíja varianty komponentov nastavené v časti Vzhľad → Komponenty. Importované témy (`c-…`) nemajú vlastnú CSS vrstvu, preto sa na ne komponenty vzťahujú.

### Povinný rozsah a zápis
- Každý selektor musí začínať `html[data-bu-mode]:not([data-bu-off])` (vypínač rozšírenia `data-bu-off` musí snippet vypnúť).
- Každá deklarácia má `!important` (základný štýl rozšírenia ho používa).
- Na `<html>` sú atribúty: `data-bu-mode="dark|light"`, `data-bu-theme="<id>"`, `data-bu-off` (vypnuté), `data-bu-cb` (farboslepý režim), `data-bu-demo` (Demo režim) a `data-bu-top|card|btn|field|table|menu` (varianty komponentov). Premenná `--logo-filter` nastavuje filter loga pre variant `top=accent`.

### Dostupné CSS premenné
`--bg-0 --bg --bg-2 --bg-3 --border --border-strong --text --muted --link --accent --on-accent --accent-soft --hover --info --warn --crit --chip --radius --radius-sm --shadow-1 --shadow-2 --shadow-3 --icon-glow --font-mono --logo-filter --sched-pred --sched-cvic`

### Prvky, ktoré smieš štýlovať
| Časť | Selektor |
|---|---|
| hlavička AIS | `#header`, `#header .left` (logo), `#header .right .info` (meno, čas), `#pfp img` |
| omrvinková navigácia | `nav[aria-label="breadcrumb"]` |
| obsah | `#base`, `#stranka`, `.mainpage`, `#titulek h1` |
| tabuľky | `th`, `td` (nie `.bu-keep`), `table.bu-tt-table` (dátové tabuľky) |
| polia | `input[type="text"]`, `input[type="password"]`, `input[type="search"]`, `input[type="number"]`, `select`, `textarea` |
| tlačidlá | `input[type="submit"]`, `input[type="button"]`, `button` |
| karty betterAIS | `.bu-card`, `.bu-card-head`, `#bu-mail`, `#bu-schedule`, `#bu-todo`, `.bu-mail-head`, `.bu-mail-title`, `.bu-mail-badge`, `.bu-mail-status`, `.bu-mail-refresh`, `.bu-mail-list` |
| okná | `#menu-popup`, `#bu-palette`, `#bu-dialog .bu-dialog-card`, `.ui-dialog`, `.ui-datepicker`, `.ui-menu` |
| ostatné | `#bu-ctl .bu-btn` (plávajúce tlačidlá), `img.bu-avatar`, `li.bu-links a.bu-link`, `img.bu-logo-ais` |

### Zákazy
- Nič, čo skrýva obsah AIS (`display:none`, `visibility:hidden`, `opacity:0` na prvkoch AIS), nič, čo mení rozloženie (`position`, `width`, `height`, `margin` na obsahu).
- Neštýluj prvky s triedou `.bu-keep` ani farby rozvrhu (`.rozvrh-pred`, `.rozvrh-cvic`, `.zahlavi`): majú vlastnú logiku.
- Žiadne `@import`, `url(http…)`, `url(//…)`, `expression()`, `javascript:`, `behavior:`. Povolené sú gradienty a `data:` obrázky.
- Žiadne `background-attachment: fixed`. Pozadie celej stránky rob pevnou vrstvou: `html[…]::before { content:""; position:fixed; inset:0; z-index:-1; pointer-events:none; background: … }` a `body { background: transparent !important; }`.
- `backdrop-filter` najviac na 3 plochách (hlavička, karty, okná), blur max. 12px, a vždy s `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { … opaque pozadie … }` aj `@media (prefers-reduced-transparency: reduce) { … }`.
- Animácie len s `@media (prefers-reduced-motion: no-preference)`. Žiadne nekonečné.
- Text na gradiente/obrázku musí mať kontrast ≥ 4,5, pod textom dávaj plnú alebo takmer plnú plochu (nie priesvitné sklo).

### Príklad snippetu (zaoblené karty s tieňom a pilulkové tlačidlá)
```css
html[data-bu-mode]:not([data-bu-off]) :is(.bu-card, #bu-mail, #bu-schedule, #bu-todo) { border-radius: calc(var(--radius) + 6px) !important; box-shadow: var(--shadow-2) !important; border-color: transparent !important; }
html[data-bu-mode]:not([data-bu-off]) :is(input[type="submit"], input[type="button"], button:not(.bu-mail-toggle)) { border-radius: 999px !important; }
```

## Výstup (formát odpovede)
1. Jedna veta o koncepte.
2. Blok ```json s `theme.json`.
3. Ak ide o tvar: blok ```css so `snippet.css`.
4. Tabuľka kontrastov (každá povinná dvojica, obe palety, pomer, OK/NIE). Všade musí byť OK.
5. Návod: **Nastavenia → Pokročilé → Zálohovanie a zdieľanie → Importovať tému…** (nahraj `theme.json`), **Nastavenia → Pokročilé → CSS snippety → Pridať** (vlož CSS).

---
**Moje zadanie:** (sem napíš, aký vzhľad chceš)
