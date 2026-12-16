# Zmeny v AIS+

## 2.7.0

- AIS+ funguje na ďalších školách, ktoré používajú ten istý systém UIS: TUZVO, EUBA, PEVŠ, MENDELU, ČZU, VŠE a VŠKK, popri STU a SPU. Stránky sú všade rovnaké, takže žiadna škola nemá vlastnú tému ani nastavenia – stačí, že je v zozname.
- Školy sú na jednom mieste v `src/core/text.js` a `npm run build:hosts` ich prepíše do manifestu, takže sa zoznam a manifest nemôžu rozísť. `npm test` to kontroluje.
- Téma „STU Nostalgia“ sa volá len **Nostalgia**, keďže už nie je viazaná na jednu školu. Uložené nastavenia sa nemenia.
- Téma Nostalgia berie značku školy priamo zo stránky, na ktorej beží – AIS ju tam má pre každú školu. Rozšírenie tak nenesie logo žiadnej školy a na každej sa ukáže to správne. Vedľa nej je názov školy namiesto holej adresy. Odkazy na fakulty ostávajú len na STU, lebo sú to fakulty STU.
- Overené je zatiaľ len STU; ostatné školy by mali fungovať rovnako, ale potvrdené to nie je.

## 2.6.3

- Opravené: vlastnú tému sa nedalo poriadne upravovať, dala sa len vytvoriť nová. Uložené témy sú teraz v sekcii **Vlastné** (predtým „Importované“) a každá má tlačidlo **Upraviť**, ktoré ju otvorí v editore.
- Opravené: editor načítal z uloženej témy iba farby. Zaoblenie, písmo, farby jednotlivých častí aj vlastné CSS témy sa nahradili predvolenými hodnotami – a uložením sa tým prepísala uložená téma. Teraz sa téma otvorí presne tak, ako si ju uložil.
- Tlačidlo **Obnoviť predvolené hodnoty** funguje ako doteraz: vráti editor na predvolené, otvorenie témy ho už neobchádza.

## 2.6.2

- Opravené: v demo režime sa v hlavičke namiesto menín písalo „Demo“. Meniny sú rovnaké pre všetkých a nič o tebe nehovoria, takže demo režim nechá pôvodný text AIS; skryté ostáva meno, štúdium, pošta a rozvrh.
- README má prehľadnejší popis: funkcie po skupinách a zoznam všetkých vstavaných tém s režimom a krátkym popisom.

## 2.6.1

### Opravy po testovaní používateľom
- Opravené: vlastná profilová fotka zmizla po zapnutí zábavnej témy. Nahratá fotka je nastavenie používateľa, takže platí pri každej téme, rovnako ako prezývka; zábavné témy jej dávajú už len vlastný rámik.
- Opravené: zatvorené (zbalené) karty mali vlastný plochý vzhľad, ktorého sa témy ani voľba vzhľadu kariet nedotkli – v niekoľkých témach boli na pozadí takmer neviditeľné. Zatvorená karta je tá istá karta, len zbalená, takže preberá povrch kariet: ich farby, vybraný vzhľad (Rám, Vystúpené, Zasunuté, Sklenené) aj to, čo na karty kreslí téma.
- Opravené: po odomknutí komponentov pri zábavnej téme sa vybraný vzhľad súčasti (napr. Vystúpené karty) aj tak neprejavil. Nastavenia tvrdili, že zmeny sú odomknuté, ale varianty sa ticho zahadzovali – vlastné CSS a režim súčasti pritom fungovali.
- Testy navyše prechádzajú každý variant každej súčasti na stránke tvaru AIS, samostatne aj s tapetou, a spadnú, keď niektorá voľba v nastaveniach na stránke nič neurobí.

## 2.6.0

### Uvítanie a sprievodca
- Pri prvom otvorení nastavení sa zobrazí uvítanie „ahoj“ napísané ťahom na jemnom farebnom pozadí a krátky sprievodca nastaveniami (Ďalší / Predošlý krok v strede dole, Preskočiť vpravo dole, šípky a Esc). Znova sa dá spustiť v časti Pomocník.
- Ctrl+Z vráti a Ctrl+Y (alebo Ctrl+Shift+Z) zopakuje zmenu v nastaveniach aj po kliknutí na prepínač.
- Lupa a otáznik AIS v navigácii sú predvolene skryté.
- Opravené: v demo profile sa odobraté widgety vracali na domovskú stránku; demo profil teraz rešpektuje vlastnú prezývku a fotku a panel Dnes už nemá štítok DEMO.
- Opravené: do prezývky sa dala napísať medzera iba s ťažkosťami.
- Opravené: žltý gombík v téme OS Y zbalí kartu na jej nadpis, namiesto prázdneho okna.
- Vybraná položka v menu nastavení je rovnako široká ako hľadanie a oddeľovače.

### Úpravy po testovaní
- Opravené: veľké tapety (napr. 5K JPG alebo 4K PNG) sa uložili, ale na stránke sa nezobrazili. Chromium zahodí hodnotu CSS premennej nad 2 MB, preto sa tapeta teraz vždy uloží pod tento limit (do 3840 px, WebP). Príliš veľký starší obrázok nastavenia označia a stačí ho nahrať znova.
- Vlastné pozadie a priehľadnosť sú iba na domovskej stránke; voľba „Všetky stránky AIS“ bola odstránená.
- Téma Default má novú tmavú paletu: neutrálny grafit bez modrofialového nádychu a čistý azúrový akcent.
- Editor vlastnej témy na stránke AIS: názov, základ a režim navrchu, záložky Farby / Pozadie / Komponenty a tlačidlá Uložiť a Zrušiť vždy viditeľné dole.
- Panely Dnes, Pošta, Rozvrh, Úlohy a Pomodoro sa nastavujú iba v časti Widgety a rozloženie (už nie duplicitne vo Voliteľných funkciách).
- Nastavenia: rovnaké SVG ikony režimu ako na stránke AIS, logo AIS+ sa v tmavom režime prefarbí, viditeľné zaškrtávacie polia, tenší posuvník menu, tlačidlo „Obnoviť túto kategóriu“ pri nadpise, nová Prístupnosť s ukážkou farieb a stránka sa po otvorení sekcie už neodroluje pod hlavičku.

### Stabilizácia pred vydaním
- Notifikačné centrum zobrazuje aj vlastné oznamy AIS (kritické, upozornenia, informačné a ďalšie typy) – aj vtedy, keď sú na domovskej stránke skryté. Kritické oznamy sú navrchu.
- Katalóg natívnych kariet a ich skrytie sa ukladajú zvlášť pre STU a SPU. Staršie spoločné skrytie ostáva platné, kým kartu znova neprepneš.
- Profilová fotografia a vlastné ikony sa rozpoznávajú podľa obsahu súboru, nie podľa typu, ktorý nahlási systém.
- Editor vlastnej témy po návrate komponentu na spoločný vzhľad odstráni starú výnimku a pri neúspešnom uložení vráti aj pozadie do pôvodného stavu.
- Prihlásenie sa rozpoznáva podľa značky v hlavičke AIS; kým hlavička nie je načítaná, platí cesta /auth/, takže prihlásená stránka sa pri načítaní nepreblikne.
- Zmeny na stránke AIS už neprepočítavajú celý vzhľad pri každej úprave obsahu, iba pri zmene prihlásenia alebo domovskej stránky.
- Detailné stránky pri prvom vykreslení nepreberú priehľadnú farbu kariet z domovskej stránky.
- Tapety sa zmenšujú až nad 3840 px, takže ostanú ostré aj na 4K monitore; súbory nad ~1,5 MB sa uložia ako WebP.
- Varovné farby svetlých tém majú opäť dostatočný kontrast; Gruvbox používa pôvodnú žltú.
- Skratka notifikačného centra sa pri vypnutom centre nezachytáva.
- Nastavenia: ikona prepínača režimu je SVG, ovládanie histórie a stav uloženia sú spolu vpravo, výber rozsahu pozadia je zarovnaný s ostatnými nastaveniami a texty sú stručnejšie.

### Rozsah vlastného pozadia
- Vlastná tapeta a priehľadnosť sa predvolene zobrazujú iba na domovskej stránke AIS.
- V Nastavenia → Pozadie a priehľadnosť pribudla voľba „Všetky stránky AIS“ pre používateľov, ktorí chcú tapetu aj v detailoch, formulároch a tabuľkách.
- Predvolené nastavenie platí aj pre už existujúce profily po aktualizácii.

### Opravy vzhľadu a čitateľnosti
- Sklenený vzhľad minimalizovaných kariet, kariet domovskej stránky, dátových tabuliek a panelov rešpektuje zvolenú kvalitu priehľadnosti (nízka, stredná, vysoká).
- Sklenená drobčeková navigácia má priesvitné pozadie aj pri všeobecných pravidlách stránky.
- Bežné obsahové tabuľky zostávajú čitateľné pri tapete; varovné a rozvrhové prvky si zachovávajú vlastné farby.
- Priehľadnosť kariet funguje aj bez nahratej tapety.

### Ovládanie domovskej stránky a oznamov
- Natívne karty AIS možno úplne skryť v Nastaveniach → Domovská stránka → Natívne karty AIS; skrytie nie je to isté ako minimalizovanie.
- Kritické oznamy, upozornenia a informačné správy AIS možno zobrazovať alebo skrývať nezávisle.
- Nastavenia Notifikačného centra sa rozbalia priamo po jeho zapnutí; obsah panelu aj jeho klávesová skratka sú na jednom mieste.

### Vlastné témy a stabilita
- Výber odtieňa kariet v bočnom editore ponúka iba vlastnú farbu a návrat k farbe témy.
- Varianty komponentov sa ukladajú samostatne pre každú vlastnú tému vrátane predvolenej témy, z ktorej používateľ vychádza.
- Neúspešné uloženie vlastnej témy alebo klávesovej skratky už nezobrazí falošné potvrdenie úspechu.
- Aktívna položka ľavého menu používa decentné pozadie a obrys bez ľavého farebného pruhu.

### Predchádzajúce zmeny 2.6.0
- Opravené nahrávanie tapiet vrátane JPG/JPEG, PNG, WebP, GIF a AVIF; statické obrázky sa podľa potreby optimalizujú a animovaný GIF zostáva animovaný.
- Predvolená téma používa neutrálne grafitové a svetlé sivé plochy, chladný modrý akcent a čistejšie výstražné farby.
- Vlastné logo sa spravuje v sekcii Voliteľné funkcie.
- Editor vlastnej témy umožňuje vybrať základnú všeobecnú tému vrátane Minimal (OLED) a upravovať jej farby, tapetu, priehľadnosť aj komponenty so živým náhľadom.
- Predvolené skratky: Ctrl/Cmd+Shift+P pre Notifikačné centrum, Ctrl/Cmd+K pre vyhľadávanie a Shift+M pre prepnutie režimu.
- Pridané vystúpené, sklenené a zapustené varianty komponentov.
- Odstránené prednačítavanie dokumentového servera.
