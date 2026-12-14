# AIS+ 2.4.0

## Notifikačné centrum

- Opravené spracovanie klávesovej skratky `Alt + Shift + N` aj v textových poliach; ostatné ne-príkazové skratky zostávajú v editovateľných poliach potlačené.
- Tlačidlo zvončeka zobrazuje skutočne nastavenú klávesovú skratku, nie natvrdo uvedenú predvolenú kombináciu.
- Dialog má pomenovanie, `aria-controls`, `aria-expanded`, počiatočné zameranie a ohraničenie klávesovej navigácie.
- Bezpečnejšie otváranie/zatváranie a obnova posúvania stránky; animačný callback už nemôže skryť novú inštanciu panela.
- Obnovenie dát z cache je izolované od zlyhania jedného zdroja, chyby sa zaznamenajú a zobrazí sa stav namiesto neobslúženej Promise.
- Používateľ môže v Nastaveniach → Produktivita → Notifikačné centrum zapnúť a zoradiť bloky Upozornenia, Rozvrh, Úlohy a Pošta. Bloky používajú existujúce AIS cache a lokálne úlohy.

## Plne upraviteľná vlastná téma

- Editor v Nastaveniach → Vzhľad → Vlastná téma upravuje oddelené svetlé a tmavé palety.
- Pridané komponentové tokeny pre povrchy, nadpisy, výrazné okraje, jemný akcent, focus ring, hlavičku, ovládanie v hlavičke, breadcrumb, karty, tlačidlá, formulárové polia, prepínače, tabuľky, záložky, dialógy, počítadlá, odkazy a stavové farby.
- Používateľ môže meniť aj písmo a globálne zaoblenie témy. Globálne nastavenia písma a zaoblenia majú naďalej prednosť; editor to oznamuje a náhľad zodpovedá skutočnému výsledku.
- Live preview aktualizuje farby aj tvar. Kontrola kontrastu upozorní na najslabšiu dvojicu text/pozadie pod odporúčaním 4,5:1.
- Vlastné tokeny sú striktne obmedzené na whitelist a hodnoty `#rrggbb`; neumožňujú vloženie CSS alebo ľubovoľných premenných.
- Importované staršie témy bez `tokens` zostávajú kompatibilné; chýbajúce hodnoty sa odvodia zo základnej palety.

## Kontrola pre vydanie

- Pridané regresné testy pre tokeny, režimy, skratku, prístupnosť panela, obnovu scroll locku a bezpečné obnovenie dát.
- Verzia manifestu aj npm balíka je `2.4.0`.
- `npm test` kontroluje syntax JavaScriptu a jednotkové testy. Živý AIS účet a rôzne rozloženia AIS treba ešte overiť pri manuálnom predvydaní.
