# Zmeny v AIS+

## 2.6.0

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
