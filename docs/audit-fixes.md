# AIS+ – záznam úprav a kontroly

## Notifikačné centrum

- Upravená šírka a vnútorné odsadenie bočného panela.
- Hlavička sa môže zalomiť bez kolízie nadpisu, počítadla a akcií.
- Upozornenia majú dvojstĺpcové rozloženie na širších obrazovkách; tlačidlo „Skryť“ je zarovnané k obsahu a na úzkych obrazovkách prejde pod text.
- Dlhé predmety, mená a názvy sa môžu zalomiť bez vytláčania tlačidiel mimo panel.
- Pridané regresné testy pre rozloženie a zalamovanie.

## Ikony kariet

- Pri vlastnej ikone dostane SVG stavovú triedu `ap-icon-custom`.
- Pôvodné SVG kresby sa skryjú a nahraná ikona zostane viditeľná.
- Odstránenie vlastnej ikony odstráni stavovú triedu a obnoví pôvodnú kresbu.

## Notifikačný render loop

- Page-wide `MutationObserver` sledoval aj notifikačný panel mimo `.ap-ui`.
- Výmena obsahu panela vyvolávala ďalšie `update()` a opakované vykresľovanie.
- Observer teraz ignoruje mutácie v `.ap-notice-overlay` a `.ap-notice-trigger`.

## Vlastné témy a texty

- Pridané tlačidlo „Kopírovať štruktúru témy“ so vzorovým `theme.json` a voliteľným `theme.css` vrátane komentárov.
- Zadanie pre AI teraz výslovne vyžaduje hotový ZIP s `theme.json` a prípadným `theme.css` v koreňovom priečinku, ktorý sa dá priamo nahrať do AIS+.
- Reset editora obnovuje odvodené predvolené tokeny, písmo, zaoblenie a vlastné CSS namiesto opätovného načítania už upravených tokenov.
- Právne informácie boli prepísané do konkrétnejších a zrozumiteľnejších viet.

## Dokumentový server

- Prerender pravidlá obsahujú aj konkrétnu stránku `/auth/dok_server/index.pl?lang=sk` s okamžitou eager úrovňou.
- Ostatné odkazy do dokumentového servera sa naďalej prerenderujú s miernejšou úrovňou.

## Kontrola

- `npm test`: 48/48 testov úspešných.
- JavaScript syntax, zostavené CSS a manifest kontroly prešli.
- Manifest V3; bez širokých `host_permissions`; voliteľný GitHub prístup zostáva opt-in.
- Automatický Playwright vizuálny test ikon stále nemožno dokončiť v tomto prostredí: Chromium blokuje lokálny `file://` fixture (`ERR_BLOCKED_BY_ADMINISTRATOR`). Notifikačný panel ani zmeny nastavení preto zatiaľ nie sú potvrdené živým vizuálnym testom priamo v AIS.

## Ešte otvorené z používateľského zoznamu

- Živý náhľad zmien vlastnej témy priamo na otvorenej stránke AIS (nie iba v ukážke editora).
- Zjednotenie všetkých voliteľných prepínačov do jednej centrálnej sekcie nastavení.
- Zmena profilovej fotografie v demo profile.
- Overenie, prečo sa v konkrétnej konfigurácii neprejaví farba hlavičky, a oprava po reprodukcii v živom AIS.


## Consolidated optional features

- Added a single `Voliteľné funkcie` settings section with switches for Today, mail, schedule, tasks, Pomodoro, notifications, AIS+ logo, operational notices and the AIS search/help controls.
- Duplicate switches were removed from the detailed AIS-elements and productivity sections. The home-layout editor remains the place to arrange cards; the central switches add/remove those same cards and stay synchronized with the layout editor.

## Live custom-theme preview

- Theme editor changes are published temporarily through a dedicated local-storage key and applied by already-open AIS tabs immediately.
- The preview is validated with the existing custom-theme validator, does not overwrite saved settings, and is cleared when the editor closes or the draft is reset.
- Preview publishing starts only after the user actually changes a theme value, so simply opening settings does not unexpectedly restyle AIS.
- Validation: `npm test` passes (48/48 Node tests); JavaScript, generated CSS and manifest checks pass. Live behavior still needs a quick check in a real AIS tab because this environment cannot run the extension against a signed-in AIS session.
