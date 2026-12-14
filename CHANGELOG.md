# Zmeny v AIS+

## 2.6.0

### Nové
- Pridaný samostatný Manažér sekcií v nastaveniach. Umožňuje zapínať a úplne skrývať panely domovskej stránky: Dnes, Pošta, Rozvrh, Úlohy a Pomodoro.
- Skryté sekcie možno kedykoľvek znovu zapnúť; ich lokálne údaje a nastavenia zostávajú zachované.
- Zmeny v Manažéri sekcií sa okamžite premietajú do rozloženia domovskej stránky a synchronizujú sa s existujúcim editorom dlaždíc.

### Vydanie
- Verzia rozšírenia a balíka zvýšená na 2.6.0.

## 2.5.0

### Nové
- Vlastnú tému si upravíš priamo na stránke AIS: bočný panel so šiestimi farbami, zmeny vidno hneď, kontrola čitateľnosti textu. Otvorí sa z nastavení (Upraviť na stránke AIS) alebo cez hľadanie Ctrl+K.
- Téma OS Y: farebné guličky na kartách a paneloch fungujú. Červená zavrie kartu, žltá ju zbalí na nadpis, zelená ju rozbalí.
- Podpora pre AIS Slovenskej poľnohospodárskej univerzity (is.uniag.sk).
- Odkaz na Ko-fi v nastaveniach a karta Podporiť AIS+ v prehľade.
- Odkaz Nahlásiť problém s možnosťou skopírovať diagnostiku.

### Zmeny
- Mimo prihlásenej časti AIS rozšírenie len mení vzhľad: nič nenačítava z AIS a nezobrazuje panely, zvonček ani odkazy.
- Predvolene sú zapnuté panely Pošta a Úlohy vedľa seba a Rozvrh pod nimi. Panel Dnes a notifikačné centrum sú predvolene vypnuté.
- Nastavenia sa ukladajú len v tomto prehliadači, nesynchronizujú sa cez účet. Na prenos slúži export a import zálohy.
- Skratka na prepnutie svetlého a tmavého režimu je Alt+Shift+D (Ctrl+Shift+M v Chrome prepína profil).
- Tlačidlo zatvorenia karty AIS je zobrazené ako krížik a popísané ako Zavrieť kartu.
- Počítadlá majú farbu akcentu témy, výber textu, posuvník a kurzor ladia s témou.
- Nastavenia: zbalený editor vlastnej témy, jednotné prepínače (zaškrtnuté znamená zapnuté alebo zobrazené), sivé neaktívne polia, jasnejšie varovanie pri obnovení vzhľadu.
- Téma Nostalgia sa volá STU Nostalgia.

### Opravy
- Živý náhľad vlastnej témy sa nikdy nedostal na otvorené stránky AIS.
- Sýtosť pozadia 55 % sa pri uložení prepisovala na 22 %.
- Vlastná ikona karty sa po prekreslení karty AIS na okamih vrátila na pôvodnú.
- Dva zvončeky po obnovení rozšírenia v otvorenej karte.
- Dokumentový server: na pozadí sa prednačíta strom dokumentov.
- Nečitateľné číslo na zvončeku v 11 témach, štítok Cvičenie v tmavom režime, hlavné tlačidlá v téme 8-Bit Green.
- Nastavenia otvorené odkazom na časť boli odrolované pod hornú lištu.

## 2.4.3

### Zmeny

- V nastavení komponentu Dôležité oznamy pribudla voľba zobraziť všetky oznamy, skryť iba bežné upozornenia alebo skryť celý blok. Predvolené správanie zostáva bez zmeny; pri skrytí upozornení zostávajú kritické oznamy viditeľné.
- Náhľad vlastnej témy zobrazuje širšiu ukážku AIS rozhrania: hlavičku, drobčekovú navigáciu, karty, stavy oznamov, tabuľku, tlačidlá a formulárové prvky. Je výslovne označený ako ilustračný, nie ako živé údaje AIS.
- Kontrola a testy nastavenia viditeľnosti oznamov a prvkov náhľadu vlastnej témy.

## 2.4.2

### Notifikačné centrum

- Bočný panel je samostatný prvok AIS+ a nezávisí od štýlového prepínača dashboardových panelov.
- Opravené spracovanie klávesovej skratky `Alt + Shift + N`, vrátane situácie, keď je fokus v textovom poli; ostatné skratky v editovateľných poliach zostávajú potlačené.
- Tlačidlo zvončeka zobrazuje používateľom nastavenú kombináciu.
- Panel obnovuje existujúce AIS cache pošty a rozvrhu a číta lokálne úlohy; pri nedostupnosti zdroja zobrazí stav namiesto fiktívnych položiek.
- Používateľ si môže zapnúť a zoradiť bloky Upozornenia, Rozvrh, Úlohy a Pošta.
- Zatváranie, scroll lock, návrat fokusu, Escape a klávesová navigácia majú regresné testy.

### Vlastná téma

- Vizuálny editor v **Nastavenia → Vzhľad → Vlastná téma** umožňuje upravovať samostatnú svetlú a tmavú paletu.
- Komponentové farby zahŕňajú povrchy, nadpisy, okraje, akcenty a focus ring; hlavičku a jej ovládacie prvky; breadcrumb; karty a ich hlavičky; tlačidlá; polia; prepínače; tabuľky; záložky; vyskakovacie okná; počítadlá a stavové prvky.
- Možno nastaviť písmo a zaoblenie; rešpektuje sa globálny override písma a zaoblenia a editor túto prioritu vysvetľuje.
- Živý náhľad a kontrola kontrastu upozorňujú na slabý kontrast bežného textu.
- Importované témy prechádzajú whitelist validáciou tokenov a prísnou validáciou farieb.

### Stabilita a vydanie

- Doplnený reprodukovateľný CSS build a kontrola, či `build/ais-plus.css` zodpovedá zdrojovým štýlom.
- Opravený rollback histórie Späť/Znova pri chybe ukladania profilových hodnôt.
- Kontrola aktualizácií vyžaduje voliteľné oprávnenie iba po výslovnej akcii používateľa; manifest neobsahuje široké hostiteľské oprávnenia.
- Rozšírené regresné testy pre notifikácie, komponentové farby, import tém, históriu a bezpečnosť odkazov.

### Overenie v tejto zostave

- `npm test`: úspešný; kontrola JavaScript syntaxe, CSS buildu, manifestu a **41 Node regresných testov**.
- Playwright/Chromium browser testy nebolo možné v izolovanom pracovnom prostredí dokončiť: Chromium blokoval `file://` aj lokálny testovací HTTP server s `ERR_BLOCKED_BY_ADMINISTRATOR`. Nie sú preto označené ako úspešné.
- Reálne prihlásenie a integrácia s AIS STU neboli v tomto prostredí dostupné. Pred verejným vydaním treba manuálne overiť aktuálny HTML výstup AIS, načítanie rozvrhu a pošty a správanie na podporovaných prehliadačoch.

## 2.4.1

### Stabilizácia pred vydaním

- Opravený rollback pri zlyhaní uloženia z histórie Späť/Znova pre profilové nastavenia.
- Kontrola aktualizácií je označená ako ručná; text už nesľubuje neexistujúce periodické kontroly.
- Prístup ku GitHub Releases sa vyžiada iba po explicitnom kliknutí na „Skontrolovať teraz“ a obmedzuje sa na voliteľný origin `https://api.github.com/*`.
- Service worker pred požiadavkou nezávisle overí, či bolo oprávnenie udelené.
- Manifest a kontrola manifestu potvrdzujú neprítomnosť širokých `host_permissions`.
- Pridané regresné testy pre opravu histórie a model oprávnenia na aktualizácie.

### Overenie

- `npm test` kontroluje JS syntax, reprodukovateľnosť generovaného CSS, manifest a regresné testy.
- Testovanie s reálnym AIS účtom, správaním jednotlivých šablón AIS a publikovaným Chrome balíkom zostáva predvydacou manuálnou kontrolou.

## 2.4.0

### Notifikačné centrum

- Opravené spracovanie klávesovej skratky `Alt + Shift + N` aj v textových poliach; ostatné ne-príkazové skratky zostávajú v editovateľných poliach potlačené.
- Tlačidlo zvončeka zobrazuje skutočne nastavenú klávesovú skratku, nie natvrdo uvedenú predvolenú kombináciu.
- Dialog má pomenovanie, `aria-controls`, `aria-expanded`, počiatočné zameranie a ohraničenie klávesovej navigácie.
- Bezpečnejšie otváranie/zatváranie a obnova posúvania stránky; animačný callback už nemôže skryť novú inštanciu panela.
- Obnovenie dát z cache je izolované od zlyhania jedného zdroja, chyby sa zaznamenajú a zobrazí sa stav namiesto neobslúženej Promise.
- Používateľ môže v Nastaveniach → Produktivita → Notifikačné centrum zapnúť a zoradiť bloky Upozornenia, Rozvrh, Úlohy a Pošta. Bloky používajú existujúce AIS cache a lokálne úlohy.

### Plne upraviteľná vlastná téma

- Editor v Nastaveniach → Vzhľad → Vlastná téma upravuje oddelené svetlé a tmavé palety.
- Pridané komponentové tokeny pre povrchy, nadpisy, výrazné okraje, jemný akcent, focus ring, hlavičku, ovládanie v hlavičke, breadcrumb, karty, tlačidlá, formulárové polia, prepínače, tabuľky, záložky, dialógy, počítadlá, odkazy a stavové farby.
- Používateľ môže meniť aj písmo a globálne zaoblenie témy. Globálne nastavenia písma a zaoblenia majú naďalej prednosť; editor to oznamuje a náhľad zodpovedá skutočnému výsledku.
- Live preview aktualizuje farby aj tvar. Kontrola kontrastu upozorní na najslabšiu dvojicu text/pozadie pod odporúčaním 4,5:1.
- Vlastné tokeny sú striktne obmedzené na whitelist a hodnoty `#rrggbb`; neumožňujú vloženie CSS alebo ľubovoľných premenných.
- Importované staršie témy bez `tokens` zostávajú kompatibilné; chýbajúce hodnoty sa odvodia zo základnej palety.

### Kontrola pre vydanie

- Pridané regresné testy pre tokeny, režimy, skratku, prístupnosť panela, obnovu scroll locku a bezpečné obnovenie dát.
- Verzia manifestu aj npm balíka je `2.4.0`.
- `npm test` kontroluje syntax JavaScriptu a jednotkové testy. Živý AIS účet a rôzne rozloženia AIS treba ešte overiť pri manuálnom predvydaní.

## 2.3.2

### Gruvbox

- Pridaná vstavaná téma **Gruvbox** do skupiny Všeobecné; nevyžaduje odomknutie zábavných tém.
- Obsahuje svetlú aj tmavú paletu a podporuje režim Svetlý, Tmavý aj Auto/časový plán.
- Výber témy zobrazuje obe palety vedľa seba, aby bolo jasné, ako vyzerá cez deň a v noci.
- Používa spoločné AIS+ farebné tokeny, takže sa menia aj panely, tabuľky, formuláre, upozornenia a počítadlá.
- Zachováva používateľské nastavenie vlastného akcentu, odkazu a farby počítadiel.

Paleta vychádza z upstream Gruvbox schémy od morhetz: https://github.com/morhetz/gruvbox. Červená farba kritických stavov je mierne zosvetlená na `#ff6655`, aby bola čitateľná aj na tmavších paneloch AIS.

## 2.3.1

### Domovská stránka a rozloženie

- Prepracovaný editor domovskej stránky na jeden živý náhľad s výberom obsahu priamo v dlaždiciach.
- Odstránené duplicitné prepínače viditeľnosti widgetov; obsah a viditeľnosť sa spravujú v jednom editore.
- Dlaždica Notifikácie bola odstránená z domovskej mriežky. Notifikačné centrum zostáva samostatným bočným panelom s klávesovou skratkou.
- Dlaždice možno odobrať a znovu pridať bez prázdnych miest; poradie aktívnych panelov sa po odstránení zhutní.
- Náhľad aj skutočné rozloženie AIS používajú rovnakú geometriu pre široký, bočný, dvojstĺpcový a jednostĺpcový režim. Pri štyroch paneloch v širokom a nepárnom počte panelov v dvojstĺpcovom režime sa posledná dlaždica roztiahne cez šírku, takže nevznikajú prázdne bunky.
- Staršie nastavenia s notifikačnou dlaždicou sa bezpečne migrujú: dlaždica je vypnutá a notifikácie zostávajú v bočnom paneli.
- Odstránené duplicitné tlačidlo obnovenia rozloženia; používa sa jednotné obnovenie celej kategórie Domovská stránka.

## 2.3.0

### Dashboard layout editor

- Replaced the separate panel order list and “large panel” selector with a single visual tile editor.
- Each tile contains the panel selector; changing one position swaps the selected panels.
- The third tile is the primary tile in wide and side layouts. Wide mode makes it full-width; side mode places it in the right column.
- The packaged CSS now uses the same fixed-slot rules as the editor. Obsolete `data-ap-featured` overrides were removed.
- Disabled panels keep their stored position, so the preview does not silently rearrange the layout.

### Notification Center

- Opens as a right-side drawer with Escape-to-close, focus trapping, return focus and backdrop close.
- Default shortcut: `Alt+Shift+N` (editable under Keyboard shortcuts).
- The bell is integrated into the AIS+ header controls; a floating fallback is only used if the header toolbar is unavailable.
- The optional dashboard tile is disabled by default.

### Wallpapers

- Background uploads are stored as the original data URL; the extension no longer resizes or re-encodes wallpaper images.
- Supported formats: JPEG, PNG, WebP, GIF and AVIF. Upload limit: 20 MB.
- The old default 55% tint is migrated to a lighter 22% overlay so the wallpaper is visible. Explicit non-default tint values are preserved.
- An image that was already compressed in an older version cannot be restored; upload the original file again to recover its quality.

### Today panel and AIS notices

- Focus Mode is a compact strip rather than a large standalone card.
- `.zasadky-container` controls spacing of a group of AIS notices; `.zasadky-warning`, `.zasadky-crit` and `.zasadky-info` style the individual notice. Both table and standalone notice markup are supported.

### Themes and counters

- Amber Terminal is now a warm matte console and no longer duplicates the green CRT scanlines/glow.
- Added a custom colour picker for unread counters in the breadcrumb links. A chosen counter colour is applied consistently over theme badge tokens.

### Validation

- `npm test`: 29/29 unit tests passed.
- JavaScript syntax check passed.
- PostCSS parsing passed for `build/ais-plus.css` and `options/options.css`.
- Browser layout screenshots were not run in this container because Chromium is blocked from navigating to the local test server by the environment policy.
