# AIS+ 2.4.2

## Notifikačné centrum

- Bočný panel je samostatný prvok AIS+ a nezávisí od štýlového prepínača dashboardových panelov.
- Opravené spracovanie klávesovej skratky `Alt + Shift + N`, vrátane situácie, keď je fokus v textovom poli; ostatné skratky v editovateľných poliach zostávajú potlačené.
- Tlačidlo zvončeka zobrazuje používateľom nastavenú kombináciu.
- Panel obnovuje existujúce AIS cache pošty a rozvrhu a číta lokálne úlohy; pri nedostupnosti zdroja zobrazí stav namiesto fiktívnych položiek.
- Používateľ si môže zapnúť a zoradiť bloky Upozornenia, Rozvrh, Úlohy a Pošta.
- Zatváranie, scroll lock, návrat fokusu, Escape a klávesová navigácia majú regresné testy.

## Vlastná téma

- Vizuálny editor v **Nastavenia → Vzhľad → Vlastná téma** umožňuje upravovať samostatnú svetlú a tmavú paletu.
- Komponentové farby zahŕňajú povrchy, nadpisy, okraje, akcenty a focus ring; hlavičku a jej ovládacie prvky; breadcrumb; karty a ich hlavičky; tlačidlá; polia; prepínače; tabuľky; záložky; vyskakovacie okná; počítadlá a stavové prvky.
- Možno nastaviť písmo a zaoblenie; rešpektuje sa globálny override písma a zaoblenia a editor túto prioritu vysvetľuje.
- Živý náhľad a kontrola kontrastu upozorňujú na slabý kontrast bežného textu.
- Importované témy prechádzajú whitelist validáciou tokenov a prísnou validáciou farieb.

## Stabilita a vydanie

- Doplnený reprodukovateľný CSS build a kontrola, či `build/ais-plus.css` zodpovedá zdrojovým štýlom.
- Opravený rollback histórie Späť/Znova pri chybe ukladania profilových hodnôt.
- Kontrola aktualizácií vyžaduje voliteľné oprávnenie iba po výslovnej akcii používateľa; manifest neobsahuje široké hostiteľské oprávnenia.
- Rozšírené regresné testy pre notifikácie, komponentové farby, import tém, históriu a bezpečnosť odkazov.

## Overenie v tejto zostave

- `npm test`: úspešný; kontrola JavaScript syntaxe, CSS buildu, manifestu a **41 Node regresných testov**.
- Playwright/Chromium browser testy nebolo možné v izolovanom pracovnom prostredí dokončiť: Chromium blokoval `file://` aj lokálny testovací HTTP server s `ERR_BLOCKED_BY_ADMINISTRATOR`. Nie sú preto označené ako úspešné.
- Reálne prihlásenie a integrácia s AIS STU neboli v tomto prostredí dostupné. Pred verejným vydaním treba manuálne overiť aktuálny HTML výstup AIS, načítanie rozvrhu a pošty a správanie na podporovaných prehliadačoch.
