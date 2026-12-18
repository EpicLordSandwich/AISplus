# Podklady na zverejnenie v obchodoch

Hotové odpovede na formulár Chrome Web Store, aby sa pri podaní nič nevymýšľalo narýchlo.
Každé tvrdenie nižšie je overené v kóde; keď sa kód zmení, treba prejsť aj tento súbor.

Stav k verzii 2.8.0.

## Jediný účel (single purpose)

> AIS+ mení vzhľad univerzitného informačného systému UIS/AIS a dopĺňa doň pomôcky pre
> študentov tej istej školy: témy a nastavenie vzhľadu, domovskú stránku s náhľadom pošty
> a rozvrhu, upozornenia, vyhľadávanie a klávesové skratky. Beží len na AIS deviatich škôl,
> ktoré tento systém používajú.

Všetko, čo rozšírenie robí, spadá pod túto jednu vec. Nemá žiadnu funkciu mimo AIS.

## Zdôvodnenie oprávnení

| Oprávnenie | Prečo |
| --- | --- |
| `storage` | Nastavenia, vlastné témy, úlohy, profil a krátkodobé kópie pošty a rozvrhu sa ukladajú v prehliadači. Bez neho si rozšírenie nepamätá nič. |
| `unlimitedStorage` | Používateľ si môže nahrať vlastné pozadia a ikony kariet. Obrázky sa ukladajú ako dátové URL a bežný limit 5 MB by ich nepobral. |
| `activeTab` | Ikona v paneli vypína a zapína AIS+ na práve otvorenej stránke a ukazuje jej stav. Bez nej by sa to dalo len cez nastavenia. |
| `optional_host_permissions: https://api.github.com/*` | Len kontrola novej verzie, a len keď si ju používateľ zapne — prehliadač si vtedy vypýta súhlas zvlášť. Posiela sa prázdna požiadavka na verejné rozhranie, žiadne údaje. |
| `content_scripts` na deviatich doménach AIS | Rozšírenie musí prekresliť samotnú stránku AIS a doplniť do nej panely. Domény sú vymenované jedna po druhej, žiadne `<all_urls>` ani zástupné znaky. |

Zoznam domén je na jednom mieste v `src/core/text.js` a `tools/sync-hosts.mjs` ho prepisuje
do manifestu, takže sa nemôžu rozísť.

## Nakladanie s údajmi (karta Privacy practices)

Toto je moje čítanie kódu — certifikáciu podpisuješ ty, tak si to prejdi.

Zaškrtnúť **áno**:

- **Osobné údaje** — AIS+ si ukladá tvoju profilovú fotku z AIS do lokálneho úložiska, aby ju
  nastavenia vedeli ukázať vedľa vlastnej. Meno a prezývka sa zobrazujú v hlavičke.
- **Osobná komunikácia** — panel Pošta si ukladá zoznam správ (odosielateľ, predmet, dátum,
  prečítané) ako krátkodobú kópiu, aby sa panel ukázal hneď.
- **Obsah webových stránok** — rozšírenie číta a rozoberá stránky AIS, na ktorých beží.

Zaškrtnúť **nie**: zdravotné údaje, finančné údaje, overovacie údaje (rozšírenie sa nikdy
nedotkne hesla ani prihlasovacieho formulára), poloha, história prehliadania, aktivita
používateľa (nemeria sa kliknutie, pohyb myšou ani stláčanie klávesov, nie je tu žiadna
analytika).

Pri každej položke treba dopísať, že údaje **neopúšťajú zariadenie**. Od augusta 2026 ale platí,
že „nikam to neodchádza" nie je dôvod zaškrtnúť nie — priznať sa musí aj to, čo ostáva lokálne.

Certifikácie, ktoré sa dajú podpísať bez výhrad:

- Údaje sa nepredávajú ani neprenášajú tretím stranám.
- Nepoužívajú sa na reklamu ani na zisťovanie bonity.
- Zbiera sa len to, čo je na uvedený účel nevyhnutné.

### Zverejnenie priamo v rozšírení

Pravidlá z júla 2026 (vymáhané od 1. augusta 2026) žiadajú, aby bolo nakladanie s údajmi
viditeľné v samotnom rozšírení, nie len v odkazovaných zásadách. To už splnené je:
nastavenia → **Právne informácie** popisujú, čo sa číta z AIS, čo sa ukladá a kam čo odchádza,
a **Pomocník → Kde sú uložené tvoje údaje** to hovorí ešte raz v skratke.

### Odkaz na zásady ochrany súkromia

`PRIVACY.md` v repozitári. Do formulára patrí verejná adresa cez HTTPS, teda:

```
https://github.com/EpicLordSandwich/AISplus/blob/main/PRIVACY.md
```

Keď sa zmení to, čo rozšírenie robí s údajmi, treba zmeniť zásady **aj** odpovede vo formulári —
od augusta 2026 sa kontroluje, či si navzájom zodpovedajú.

## Text do obchodu

Krátky popis (je to `description` v manifeste, 108 znakov):

```
Vzhľad a pomôcky pre univerzitný AIS: témy, domovská stránka s poštou a rozvrhom, upozornenia a sústredenie.
```

Dlhý popis sa dá poskladať z `README.md`. Do prvých dvoch viet patrí, že ide o **neoficiálne**
rozšírenie, ktoré nie je produktom žiadnej univerzity ani prevádzkovateľa AIS — v rozšírení to
napísané je a v obchode to patrí na začiatok, aby to nevyzeralo ako oficiálna aplikácia školy.

## Čo ešte chýba

- Vývojárske konto Google s dvojstupňovým overením a jednorazový poplatok 5 USD.
- Snímky obrazovky: 1 až 5 kusov, 1280 × 800 alebo 640 × 400. V `README.md` už nejaké sú, ale
  treba ich orezať na tento rozmer.
- Ikona 128 × 128 je v `icons/icon128.png`, tá je hotová.
- Rozhodnúť, či obmedziť distribúciu na krajiny, kde tie školy sú. Štandardne sa zverejňuje
  celosvetovo.

## Ostatné obchody

- **Edge Add-ons** — beží na tom istom Chromiu, balík sa dá podať bez zmeny. Formulár je
  podobný, odpovede vyššie platia.
- **Firefox (addons.mozilla.org)** — vyskúšané, ale nezlúčené do repozitára. Manifest potrebuje
  `browser_specific_settings.gecko` a `background.scripts` popri `service_worker`. Kontrola AMO
  prešla s nula chybami a piatimi upozorneniami, z toho jedno je `data_collection_permissions`,
  ktoré Firefox odvtedy vyžaduje.
- **Safari** — implementácia sa neplánuje, vyžaduje si zabalenie cez Xcode a platené vývojárske
  konto Apple.
