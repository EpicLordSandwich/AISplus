# AIS+ – ďalší produktový plán po úprave nastavení

Tento dokument zachytáva odsúhlasené smerovanie a oddeľuje už dodané funkcie od backlogu.

## Dodané vo fáze 3

- **Inteligentný panel Dnes:** skutočný rozvrh a pošta načítané z AIS, lokálne úlohy a zrozumiteľné stavy pri nedostupných dátach. Nepoužíva vymyslené náhradné položky.
- **Focus Mode:** zvolená lokálna úloha, potlačenie panelov Pošta/Rozvrh/Úlohy a ovládanie existujúceho Pomodoro časovača. Notifikačné centrum zostáva viditeľné.
- **Notifikačné centrum:** neprečítaná AIS pošta, blízke hodiny, termíny úloh a rozdiely medzi načítanými verziami rozvrhu. Je lokálne v rozhraní AIS+; systémové notifikácie nie sú zapnuté.
- **Automatické prepínanie tém:** časový plán svetlého a tmavého režimu v Auto, s podporou už otvorených stránok a ručným override.

Podrobnosti a hranice implementácie sú v [`phase-3-features.md`](phase-3-features.md).

## Ďalšie funkcie – backlog

### Kalendár a rozvrh
Do backlogu patria: týždenná mriežka, zvýraznenie aktuálnej hodiny, odpočet do ďalšej hodiny, voľné okná a farebné rozlíšenie predmetov. Rozvrh z AIS zostane autoritatívnym zdrojom výučby.

## Vedome odložené alebo zamietnuté

- Drag-and-drop úprava dashboardu: neskôr.
- Semester Manager: neskôr, kvôli veľkému rozsahu a riziku chýb.
- Grade Tracker a Campus Navigator: nezaraďovať.
- Marketplace: samostatný marketplace nie je potrebný, pretože používateľ už vie importovať a zdieľať témy ako súbory.
- Individuálne témy komponentov a kombinovanie tém: nízka priorita / neskôr.
- AI Study Assistant: zatiaľ nezaraďovať, kým nebude jasný bezpečný a súkromný spôsob spracovania študijných dát.

## AI tvorba tém – odporúčanie

Na generovanie farebnej palety a jednoduchého JSON súboru by som do rozšírenia nevkladal LLM. Lepšie je deterministické rozhranie: používateľ vyberie náladu, farbu akcentu, kontrast a rohy; AIS+ z toho zostaví validnú tému. Existujúci import potom prijme výsledný súbor.

Malé lokálne modely existujú, ale nie sú „malé“ z pohľadu rozšírenia: napríklad Qwen3 0.6B v 4-bitovej verzii má približne 429–484 MB podľa kvantizácie. Spúšťanie v prehliadači je možné cez Transformers.js/ONNX a WebGPU, ale WebGPU nie je dostupné všade a CPU fallback môže byť pomalý. Model by sa mal sťahovať samostatne až po výslovnom súhlase používateľa, nie pribaliť do ZIP-u rozšírenia.

## Bezpečnostné pravidlá pre budúce AI funkcie

- Žiadne dáta AIS, e-maily, rozvrh ani osobné údaje neposielať na externý server bez jasného súhlasu.
- Lokálny model musí bežať bez sieťového prenosu používateľského promptu.
- Model má generovať iba obmedzený dátový formát (napr. paletu/JSON), nie spustiteľný JavaScript.
- Každý výstup musí prejsť existujúcou validáciou `AP.validateTheme` a sanitizáciou CSS.
