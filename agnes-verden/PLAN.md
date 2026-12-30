# Agnes Verden – plan

iPad-app til en ca. 3-årig. Installeres fra Safari ("Føj til hjemmeskærm") og virker derefter offline.
Ingen reklamer, ingen køb, ingen dataindsamling og ingen links ud.

## Designregler (og hvor de kommer fra)

| Regel | Hvorfor | I appen |
|---|---|---|
| Mål på mindst 2 × 2 cm | Nielsen Norman Group | Alt barnet skal ramme er mindst 110 pt; det meste er 130–200 |
| Træk er svært for 3-årige | I ét studie lykkedes træk-og-slip kun i ca. 54 % af forsøgene | Store fangzoner med magnet, en tabt ting venter på fingeren, og alt kan også løses med tryk-tryk |
| Tænke, ikke bare trykke | "Four pillars" (Hirsh-Pasek m.fl. 2015) | Hvert spil har ét læringsmål, og effekter kommer kun, når de betyder noget |
| Feedback skal forklare | Samme | Forkert giver aldrig et "forkert"-signal, men en grund: "Jeg spiser kun rødt!" |
| Barnet kan ikke læse | – | Alt siges højt på dansk. Et tryk på Agnes gentager opgaven |
| Naturligt stop | Børn har svært ved at stoppe selv | Korte runder og en valgfri tidsgrænse, hvor Agnes bliver træt |

## Verdenen

Én skærm uden scroll: Agnes står midt i et landskab med ni steder. Alt reagerer på tryk (sol, skyer, dam).
**Loop:** vælg sted → 3–5 små opgaver → fest → en blomst vokser frem i verdenen → vælg igen.
Blomsterne bliver stående. Undervejs dukker regnbue, sommerfugle og luftballon op. Verdenen følger klokken: dag, aften og nat.

| Spil | Lærer | Niveauer (tilpasser sig selv) |
|---|---|---|
| Farvemonstre | Farver, sortering | 2 → 4 farver |
| De tre bjørne | Stor/mellem/lille | 2 → 3 bjørne |
| Fødselsdagskage | Antal 1–5, én-til-én-tælling | 1–2 → 1–5, derefter "hvor mange?" |
| Formtoget | Former | 2 → 4 former |
| Puslespil | Rumforståelse | 2 → 3 → 4 → 6 brikker |
| Klæd Agnes på | Vejr, ord, logik, rolleleg | 2 → 4 ting, flere afledere |
| Bondegården | Lytte, ordforråd | 2 → 4 dyr; navn → lyd |
| Musik | Rytme, årsag og virkning | Frit spil + følg stjernen |
| Tegn og mal | Finmotorik, kreativitet | Fri tegning, malebog, stempler |

## Teknik

- TypeScript + Canvas 2D + Vite, nul runtime-afhængigheder. Al grafik og alle effektlyde laves i kode.
- Tale: Røst-v3 (samme model og stemme som Talvennerne 2), lavet på forhånd og kontrolleret med talegenkendelse.
- Lyd: Web Audio, som genskabes efter en tur i baggrunden, fordi iPadOS kan efterlade den stum.
- Offline: egen service worker med scope i egen mappe.
- Test: automatisk gennemspilning af alle spil med touch, "vild tumling"-test og skærmbilleder i alle iPad-formater.
