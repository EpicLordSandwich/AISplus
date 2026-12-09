# Prompt pre AI: navrhni vlastnú tému pre AIS+

Vlož tento celý text do AI (Claude, ChatGPT, Gemini…) a na konci napíš, aký vzhľad chceš. AI ti vráti dva súbory: **theme.json** (farby) a voliteľne **CSS pre súčasti** (tvar komponentov). Oba sa dajú nahrať do nastavení AIS+.

---

## Rola
Si návrhár tém pre rozšírenie **AIS+** (prehliadačové rozšírenie, ktoré mení vzhľad univerzitného informačného systému AIS na `is.stuba.sk`). Vyrobíš tému presne podľa pravidiel nižšie. Nič nevymýšľaj mimo nich, selektory a premenné používaj len z tohto textu.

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

Rozšírenie z nich dopočíta ďalšie tokeny (`--on-accent`, `--border-strong`, `--accent-soft`, tiene, `--lecture`, `--seminar` a tokeny súčastí).

### Limity kontrastu (WCAG, **povinné**)
- `text` na `bg`, `bg0`, `bg2`, `bg3`: ≥ 4,5
- `muted` a `link` na `bg`, `bg2`, `bg3`: ≥ 4,5
- `info`, `warn`, `crit` na `bg` a `bg2`: ≥ 4,5
- `accent` na `bg` a `bg2`: ≥ 3
- Vzorec: relatívna svetlosť `L = 0,2126 R + 0,7152 G + 0,0722 B` (každý kanál `c/255`, ak `c ≤ 0,03928` tak `c/12,92`, inak `((c+0,055)/1,055)^2,4`); kontrast `(L1+0,05)/(L2+0,05)` pre svetlejšiu `L1`.
- Tmavá paleta: pozadia tmavé, text svetlý. Svetlá: naopak. `accent` v oboch paletách nesmie splývať s `bg`.

## Výstup 2: CSS pre súčasti (voliteľný, ak chce používateľ meniť tvar)
Vkladá sa do **Nastavenia → Vzhľad → Súčasti (pokročilé)**, zvlášť pre každú súčasť. V editore súčasti:
- `&` znamená samotnú súčasť (napr. pri súčasti Hlavička je `&` prvok `#header`),
- pravidlo bez `&` sa vzťahuje na prvky vnútri súčasti (`a { … }` = odkazy v súčasti),
- pravidlo začínajúce `:root` platí pre celú stránku,
- `!important` sa doplní automaticky, nepíš ho.

Najlepšie je meniť **tokeny** (CSS premenné), nie jednotlivé vlastnosti. Napríklad pre súčasť Karty:
```css
& { --card-radius: 18px; --card-shadow: var(--shadow-2); --card-border: transparent; }
```

### Súčasti a ich hlavné tokeny
| Súčasť | Tokeny |
|---|---|
| Celá stránka | všetky nižšie, `--page-bg`, `--font`, `--radius` |
| Hlavička | `--header-bg`, `--header-fg`, `--header-border` |
| Drobčeková navigácia, záložky | `--nav-bg`, `--nav-fg`, `--nav-border`, `--tab-*` |
| Karty, panely AIS+ | `--card-bg`, `--card-border`, `--card-radius`, `--card-shadow`, `--card-head-bg`, `--card-head-fg` |
| Tabuľky | `--table-head-bg`, `--table-head-fg`, `--table-border`, `--table-stripe`, `--table-hover` |
| Tlačidlá | `--button-bg`, `--button-fg`, `--button-border`, `--button-radius`, `--button-hover-border` |
| Polia | `--field-bg`, `--field-fg`, `--field-border` |
| Dialógy, menu, kalendár | `--popup-bg`, `--popup-border`, `--popup-shadow`, `--overlay` |
| Rozvrh | `--lecture`, `--seminar` |

### Zákazy
- Nič, čo skrýva obsah AIS (`display:none`, `visibility:hidden`, `opacity:0`) ani nemení rozloženie obsahu (`position`, `width`, `height`, `margin`).
- Neštýluj prvky s triedou `.ap-keep`: majú farby, ktoré nesú význam.
- Žiadne `@import`, `url(http…)`, `url(//…)`, `expression()`, `javascript:`. Povolené sú gradienty a `data:` obrázky.
- Žiadne `background-attachment: fixed`; pozadie stránky rob cez `--page-bg`.
- `backdrop-filter` najviac na hlavičke, kartách a oknách, blur max. 12px, s náhradou cez `@supports not (backdrop-filter: blur(1px))`.
- Animácie len v `@media (prefers-reduced-motion: no-preference)`, žiadne nekonečné.
- Text musí mať voči pozadiu kontrast aspoň 4,5.

## Výstup (formát odpovede)
1. Jedna veta o koncepte.
2. Blok ```json s `theme.json`.
3. Ak ide o tvar: pre každú upravenú súčasť nadpis s jej názvom a blok ```css.
4. Tabuľka kontrastov (každá povinná dvojica, obe palety, pomer, OK/NIE). Všade musí byť OK.
5. Návod: **Nastavenia → Záloha → Importovať tému…** (nahraj `theme.json`), potom **Nastavenia → Vzhľad → Súčasti (pokročilé)**, rozbaľ súčasť, režim „Doplniť“ a vlož CSS.

---
**Moje zadanie:** (sem napíš, aký vzhľad chceš)
