# AIS+ 2.2.0 – redizajn nastavení

## Čo sa zmenilo

- Navigácia je rozdelená podľa úloh: prehľad, vzhľad, domovská stránka, produktivita, AIS, osobné a pokročilé nastavenia.
- Každá položka navigácie smeruje na vlastnú sekciu. Rozvrh, šablóny pošty, odkazy a ikony už nie sú schované v jednej všeobecnej sekcii Domov.
- Úlohy a Pomodoro majú samostatnú sekciu Produktivita. Ich existujúce identifikátory a väzby na uložené nastavenia zostali zachované.
- Pribudol prehľad s priamymi vstupmi do hlavných oblastí, jednotné nadpisy sekcií, konzistentnejšie rozostupy a responzívna navigácia.
- Vyhľadávanie ignoruje diakritiku a podporuje klávesovú skratku Ctrl+K / Cmd+K.
- Stav ukladania zostáva viditeľný v hlavičke: ukladá sa, uložené, uložené iba lokálne alebo chyba.
- Pribudlo Späť / Znova a Ctrl+Z / Ctrl+Shift+Z. História má limit 30 krokov, platí počas otvorenia tejto karty nastavení a pri externých zmenách z inej karty alebo zariadenia sa vyčistí. Zmeny profilu sa vracajú tiež.
- Obnovenie predvolených hodnôt je rozdelené podľa nových kategórií. Obnovenie navigácie vráti odkazy a ikony; ostatné kategórie neovplyvní.
- V sekcii Produktivita je zobrazený skutočný stav Focus Mode načítaný z lokálneho úložiska. Samotné zapnutie/vypnutie Focus Mode zostáva na paneli Dnes v AIS.

## Použiteľnosť

Zmeny cielia na pochopiteľnosť (názvy blízke študentským úlohám), efektívnosť (priame sekcie a vyhľadávanie), zapamätateľnosť (opakované rozloženie a ovládacie prvky), prevenciu chýb (potvrdenie resetov a návrat zmien), viditeľnosť stavu systému (stav ukladania) a konzistenciu (rovnaké vzory kariet a ovládania).

## Zachovanie existujúceho správania

Neboli zmenené schémy nastavení, kľúče uloženia, parser rozvrhu, načítavanie pošty ani logika panelov na stránke AIS. Existujúce prvky boli presunuté do tematicky vhodných sekcií; ich `id` zostali rovnaké, aby sa nerozbili existujúce väzby v JavaScripte.

## Overenie

`npm test` kontroluje syntax JavaScriptu a spúšťa jednotkové testy. Statický test navigácie overuje jedinečnosť ID, existenciu cieľových panelov a umiestnenie hlavných nastavení. Samostatný Chromium smoke test overil vykreslenie, navigáciu, vyhľadávanie, uloženie, Späť/Znova a rozloženie pri šírke 360 px.
