# Levende Lys

Spilleautomat uden hjul. Indsatsen er 5 lys, og gevinsten er antallet af flammer gange prisen på ét lys.
Når seks ens rører hinanden, tænder de. Flammerne smelter de slukkede naboer, og nye lys rejser sig.
Går ilden ubrudt fra forkant til bagkant, vokser bordet.

    python3 -m http.server     # åbn http://localhost:8000
    node --test                # en million runder: tilbagebetaling, træfchance, gevinst altid over indsatsen

`?seed=39` giver en kendt første runde (39 mindste gevinst, 107 tretten flammer, 53 bordet vokser, 21506 Lyshavet, 1 ingen gevinst).

| Fil | Indhold |
|---|---|
| `rules.js` | Hele matematikken. `round()` returnerer den færdige runde. |
| `game.js` | Tegner runden. Hvert billede er en funktion af rundens ur. Ændrer aldrig udfaldet. |
| `sound.js` | Al lyd, beregnet i browseren. |

Teoretisk tilbagebetaling 96,03 % · gevinst i 30,65 % af runderne · bordet vokser i 1 af 12,7 · Lyshavet i 1 af 185 · højst 58,8 × indsatsen.

Det er en demo med legepenge. Rigtige penge kræver, at udfaldet trækkes på en server med certificeret
tilfældighed, og at operatøren har tilladelse. StopSpillet og ROFUS er nævnt i regelarket.
