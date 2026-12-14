# AIS+ 2.4.1

## Stabilizácia pred vydaním

- Opravený rollback pri zlyhaní uloženia z histórie Späť/Znova pre profilové nastavenia.
- Kontrola aktualizácií je označená ako ručná; text už nesľubuje neexistujúce periodické kontroly.
- Prístup ku GitHub Releases sa vyžiada iba po explicitnom kliknutí na „Skontrolovať teraz“ a obmedzuje sa na voliteľný origin `https://api.github.com/*`.
- Service worker pred požiadavkou nezávisle overí, či bolo oprávnenie udelené.
- Manifest a kontrola manifestu potvrdzujú neprítomnosť širokých `host_permissions`.
- Pridané regresné testy pre opravu histórie a model oprávnenia na aktualizácie.

## Overenie

- `npm test` kontroluje JS syntax, reprodukovateľnosť generovaného CSS, manifest a regresné testy.
- Testovanie s reálnym AIS účtom, správaním jednotlivých šablón AIS a publikovaným Chrome balíkom zostáva predvydacou manuálnou kontrolou.
