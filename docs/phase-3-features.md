# AIS+ 2.1 – denné funkcie a časové témy

Táto fáza spája automatické prepínanie vzhľadu, denný prehľad a sústredenie do jednej verzie rozšírenia.

## Automatické prepínanie podľa času

- V nastaveniach **Vzhľad → Režim** je plán svetlého a tmavého režimu s vlastnými časmi.
- Plán sa uplatňuje pri režime **Auto**. Ručne zvolený svetlý alebo tmavý režim má prednosť; témy s pevným režimom plán ignorujú.
- Zmena sa kontroluje aj na už otvorenej stránke, takže používateľ nemusí AIS obnovovať.
- Ak je plán vypnutý, Auto naďalej rešpektuje systémové nastavenie operačného systému.

## Inteligentný panel Dnes

Panel skladá prehľad z existujúcich zdrojov AIS+:

- **Rozvrh:** aktuálne a nasledujúce hodiny z parsera rozvrhu AIS. Používa aj uloženú cache, ak je samostatný panel Rozvrh vypnutý.
- **Pošta:** počet a predmety skutočne neprečítaných správ z prihlásenej AIS schránky; načítava aj uloženú cache, ak je panel Pošta vypnutý.
- **Termíny:** otvorené úlohy uložené používateľom v lokálnom zozname AIS+.
- **Focus Mode:** výber jednej z existujúcich otvorených úloh a ovládanie už existujúceho Pomodoro časovača.

Panel nevytvára náhradné predmety, správy ani termíny. Pri chýbajúcich alebo nedostupných údajoch zobrazí stav alebo chybu. Demo profil môže používať iba existujúce demo dáta a panel ho viditeľne označí štítkom **DEMO**.

## Focus Mode

- Aktivuje sa z bloku Focus Mode v paneli Dnes a vyžaduje aspoň jednu otvorenú lokálnu úlohu.
- Uloží zvolenú úlohu lokálne a zachová stav pri navigácii v AIS.
- Skryje panely Pošta, Rozvrh a Úlohy; panel Dnes s vybranou úlohou a Notifikačné centrum zostávajú dostupné.
- Ak je zapnutý Pomodoro panel, Focus Mode môže existujúci časovač spustiť alebo pozastaviť a zobrazí rovnaký odpočet. Nevytvára druhý časovač.
- Vypnutím panelu Dnes v nastaveniach sa Focus Mode bezpečne vypne.

## Notifikačné centrum

Upozornenia sa zbierajú lokálne z týchto zdrojov:

- skutočné neprečítané správy z AIS schránky,
- lokálne úlohy po termíne alebo s termínom v nasledujúcich 24 hodinách,
- najbližšia hodina, ktorá sa začína do 45 minút,
- zmena rozvrhu zistená porovnaním dvoch skutočne načítaných verzií rozvrhu.

Upozornenia možno jednotlivo alebo hromadne skryť; skrytie sa ukladá lokálne. Notifikačné centrum je zatiaľ iba v rozhraní AIS+. **Systémové notifikácie prehliadača nie sú zapnuté a rozšírenie si na ne nepýta oprávnenie.** Ak sa zdroj nepodarí načítať, panel to oznámi a nebude tvrdiť, že je prehľad úplný.

## Súkromie a hranice

- Rozvrh a pošta sa čítajú z AIS rovnakou prihlásenou reláciou, akú používa otvorená stránka.
- Úlohy, stav Focus Mode a skryté upozornenia zostávajú v `chrome.storage.local`.
- Žiadny obsah sa neposiela externému AI modelu ani na nový server.
- Reálne údaje používateľa neboli dostupné na vzdialené integračné testovanie; funkcie boli overené testami parserov, nastavení a logiky časového plánu. Finálne overenie prihlásenej AIS relácie prebieha po načítaní rozšírenia v používateľovom prehliadači.

## Testovanie

`npm test` kontroluje syntax JavaScriptu a spúšťa jednotkové testy. Testy časového plánu overujú lokálny čas, zmenu na hranici, interval cez polnoc, ručný override aj migráciu starších nastavení.
