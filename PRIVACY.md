# Ochrana súkromia v AIS+

AIS+ je rozšírenie prehliadača, ktoré mení vzhľad akademického informačného systému (AIS) a pridáva doň pomôcky. Tento dokument popisuje, s akými údajmi pracuje a kam ich posiela.

Platí pre verziu 2.8.0.

## V skratke

- AIS+ nemá server, nezbiera štatistiky a nič o tebe nikam neposiela.
- Údaje z AIS číta len tvoj prehliadač, s tvojím prihlásením, a ukladajú sa len v ňom.
- Nastavenia sa nesynchronizujú cez účet prehliadača.

## Kde AIS+ beží

Len na AIS tých škôl, ktoré ho používajú: `is.stuba.sk`, `is.uniag.sk`, `is.tuzvo.sk`, `is.euba.sk`, `is.paneurouni.com`, `is.mendelu.cz`, `is.czu.cz`, `insis.vse.cz` a `is.vskk.cz`. Na iných stránkach nerobí nič.

Mimo prihlásenej časti AIS (všetko mimo `/auth/`, napríklad úvodná a prihlasovacia stránka) AIS+ len mení vzhľad. Nič z AIS nenačítava a nepridáva panely, zvonček ani odkazy.

## Čo AIS+ číta z AIS

Po prihlásení číta AIS+ z AIS, ktorý práve používaš, a len s tvojím existujúcim prihlásením:

- zoznam správ v pošte (odosielateľ, predmet, dátum, prečítané) pre panel Pošta,
- tvoj rozvrh pre panel Rozvrh a pre upozornenia,
- počty neprečítaných správ a nových dokumentov z ponuky AIS,
- zoznam kariet na domovskej stránke a ich ikony, aby si ich mohol v nastaveniach nahradiť vlastnými,
- tvoju profilovú fotku z AIS, aby ju nastavenia mohli ukázať vedľa tvojej vlastnej,
- strom dokumentov, ktorý prehliadač načíta vopred, aby sa otvoril rýchlejšie.

Tieto údaje nikam neodchádzajú. Zobrazujú sa len tebe a ukladajú sa ako krátkodobá kópia v prehliadači, aby sa panely ukázali hneď.

## Čo AIS+ ukladá v prehliadači

Všetko je v úložisku rozšírenia v tomto prehliadači (`chrome.storage.local`):

- nastavenia (téma, režim, rozloženie, odkazy, skratky, vlastné témy),
- profil (prezývka, vlastná fotka, ukážkový režim),
- vlastné ikony kariet a obrázky na pozadie,
- tvoje úlohy,
- krátkodobé kópie pošty a rozvrhu z AIS,
- drobnosti potrebné na fungovanie (zbalené karty, skryté upozornenia, posledná použitá škola, výsledok kontroly aktualizácií).

Na stránke AIS si AIS+ ukladá do jej vlastného úložiska (`localStorage`) aj zhrnutie vzhľadu, aby sa stránka vykreslila hneď v správnych farbách. Neobsahuje žiadne údaje z AIS ani obrázky.

## Kam AIS+ niečo posiela

- **AIS:** len požiadavky na stránky AIS, na ktorom práve si (pošta, rozvrh, fotka, ikony kariet, strom dokumentov).
- **GitHub, len ak si to zapneš:** kontrola aktualizácií sa opýta verejného rozhrania GitHubu (`api.github.com`) na najnovšiu verziu AIS+. Prehliadač si najprv vyžiada tvoj súhlas. Neposiela sa nič o tebe ani o AIS. Kontrolu môžeš kedykoľvek vypnúť v časti Diagnostika a aktualizácie.

Odkazy na GitHub, Ko-fi a weby fakúlt sú obyčajné odkazy. Otvoria sa, len keď na ne klikneš.

## Export

Export nastavení (Záloha a zdieľanie) vytvorí súbor len s nastaveniami. Prezývka, fotka, úlohy ani údaje z AIS v ňom nie sú. Súbor ostane u teba, kým ho niekomu nepošleš.

## Ako údaje vymazať

- V nastaveniach: Pokročilé, Obnoviť všetko.
- Alebo rozšírenie odstráň z prehliadača. Chrome pritom zmaže všetko, čo si AIS+ uložil.

## Kontakt

Otázky a problémy: https://github.com/EpicLordSandwich/AISplus/issues
