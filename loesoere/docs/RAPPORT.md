# Løsøre: rapport efter 24 runder

**Loopet stoppede med `STOP_LOFT`:** alle 24 runder er brugt på fase 0. Den er bygget færdig, men nåede ikke kravet (80 på hver akse og 85 i snit, to paneler i træk). Fase 1 (lagerrummet og de 125 ting) og fase 2 (den færdige bane) er ikke begyndt.

| Akse | Runde 1 (anker) | Runde 2 | Runde 10 | Runde 24 | Krav |
| --- | --- | --- | --- | --- | --- |
| Kontrol | 40 | 59 | 76 | 76 | 80 |
| Vægt | 40 | 60 | 78 | 77 | 80 |
| Animation | 40 | 48 | 74 | **74** | 80 |
| Rummet | 40 | 56 | 75 | 78 | 80 |
| Variation | 40 | 60 | 74 | 83 | 80 |
| Læsbarhed | 40 | 57 | 73 | 75 | 80 |
| **Snit** | 40,0 | 56,7 | 75,0 | 77,2 | 85 |

Panelet giver point, før rundens rettelser laves. Tallene for runde 24 viser altså spillet efter runde 23; de sidste rettelser vandt blindtesten 3-0, men har ikke fået point.

## Hvad flyttede mest
- **Runde 4 til 6 (61 til 70):** slukkerens stråle blev et rigtigt træf, tingene løftes og reolen skubbes med vægt, og stolen fælder den, der falder over den.
- **Runde 8 til 10 (70 til 75):** stolen svinges i ryglænet, faldet følger det, der ramte, slaget løber gennem kroppen, og næve og potte rører det, de rammer.
- **Efter runde 10:** variation steg mest (74 til 83), da hvert slag og kast fik sin egen vej.

## Prøvet uden held
- Runde 16: reolen falder hel og bliver liggende. Rummet blev mindre levende. I runde 21 vandt mellemvejen: den splintres først i gulvet.
- Runde 18: modstanderens slag med mere korrekt fodarbejde. Det så lettere ud. En ny balance mellem tingene røg med ud uden at være afgjort (mærket `forsoeg-r18-balance`).
- Runde 20: stolen slæbes lavt og tungt i optrækket. Det så tøvende ud.

## Svageste sted
**Animation (74)** er lavest på panelet og har ikke været over 75. Det vigtigste for spillets idé er dog, at **rummet kun belønner den, der kender det**. Målt over 30 minutter pr. bot: bedste brug af tingene 4,0 s pr. modstander, kun næver 10,7 s, tilfældigt spil 14,3 s.

## Forbehold
- Point er fra AI-paneler, der ser billedark og måltal, ikke spillet i bevægelse. Samme spil fik 76,7 og 75,7 i to runder, og én akse svingede 5 point.
- 60 billeder i sekundet og `SPIL.bat` er ikke prøvet på Windows; her er ingen grafikkort.
- Motoren gik ned tre gange tidligt i forløbet uden kendt årsag. Det er ikke set siden, men heller ikke løst (`DECISIONS.md`).
- Næste modstander kommer efter 1 s, ikke planens 3 s, og ét tryk er nok til at rive løs. Begge valg er begrundet i `DECISIONS.md`.
