# AIS+

Rozšírenie prehliadača pre [is.stuba.sk](https://is.stuba.sk) (AIS STU). Dáva AIS-u nový vzhľad, tmavý režim a pridáva funkcie, ktoré pri každodennom používaní chýbajú. Obsah AIS nemení a nič nikam neodosiela.

Neoficiálne, bez spojenia so STU.

## Funkcie

- **Témy:** všeobecné (Default, Minimal OLED, Vysoký kontrast, Pastelová s vlastnou farbou, Bez vzhľadu) so svetlým, tmavým aj automatickým režimom. Zábavné témy s vlastným štýlom: Nostalgia, Console '06, Frosted Glass, OS Y, CRT, Jantárový terminál, 8-Bit Green, System X, Retro 95, Blue Panel, Cloud City, BIOS, Comic Pop a Noviny.
- **Vlastné pozadie** zvlášť pre svetlý a tmavý režim, s kontrolou kontrastu textu.
- **Domovská stránka:** náhľad pošty, rozvrh na dnes, zajtra alebo týždeň (export do CSV a ICS), úlohy a pomodoro.
- **Odkazy v lište** s počtom neprečítaných správ a dokumentov.
- **Hľadanie Ctrl+K** v odkazoch a kartách AIS, bez ohľadu na diakritiku.
- **Vlastné klávesové skratky.**
- **Súčasti a vlastné CSS:** každá časť AIS má vlastný variant a editor CSS.
- **Prezývka a fotka**, demo profil na zdieľanie obrazovky.
- Režimy pre farbosleposť, export a import nastavení, synchronizácia cez účet prehliadača, vypnutie na konkrétnej stránke.

## Inštalácia

1. Stiahni repozitár alebo release zip a rozbaľ ho.
2. Chrome: `chrome://extensions` → zapni režim vývojára → **Načítať rozbalené** → vyber priečinok s `manifest.json`.

## Súkromie

Všetko beží lokálne v prehliadači. Nastavenia sa ukladajú v `chrome.storage` a synchronizujú cez tvoj účet prehliadača. Prezývka, fotka, pozadie a demo režim zostávajú len v danom zariadení. Pošta a rozvrh sa čítajú z AIS s tvojím prihlásením a neopúšťajú prehliadač. Voliteľná kontrola aktualizácií sa pýta len GitHubu, a len keď ju zapneš.

## Vývoj

- `src/core/` zdieľaná logika (nastavenia, témy), `src/content/` content scripty, `options/` a `popup/` stránky rozšírenia.
- Štýly sú v `build/ais-plus.css`.
- Testy: `node --test tests/*.test.mjs` a `python3 tests/<názov>.test.py` (Playwright; `CHROME=/cesta/k/chrome` použije nainštalovaný prehliadač).
