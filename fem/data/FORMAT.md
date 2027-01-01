# Data til læsningen

## `data/words.js` — `export const WORDS = [ … ]`, ét ord pr. linje
```js
{ w: 'banan', s: ['ba', 'nan'], t: 1, l: 4, i: '1f34c', k: 'mad', x: ['citron'], d: ['kanin', 'balkon'] },
```
- `w` ordet, små bogstaver. Almindeligt dansk, som en pige på 7–8 kender fra tale.
- `s` ordet delt, så det er lettest at **læse** (samlet giver det præcis `w`). Sammensatte ord deles mellem delene først: `['fod','bold']`, `['sol','sik','ke']`. Ellers stavelser efter dansk læsepraksis: `['æb','le']`, `['kat','te']`, `['ti','ger']`.
- `t` nummeret (fra 0) på den del, der har hovedtrykket.
- `l` trin 1–8:
  1. lydrette, 2–3 bogstaver (is, ko, sol, bil)
  2. én stavelse, 3–4 bogstaver, kort vokal, dobbeltkonsonant, æ/ø/å (fisk, hest, kat, løg)
  3. konsonantklynger, én stavelse (træ, frø, skib, flag, stol)
  4. to stavelser, lette (måne, kage, banan, tiger)
  5. drilske: stumme bogstaver, blødt d, hj/hv/gn/nd/ld, lyd og skrift følges ikke ad (hund, brød, hjul, guld, hjerte)
  6. sammensatte (fodbold, snemand, solsikke, tandbørste)
  7. tre stavelser eller mere (elefant, kænguru, trompet er 2 og hører ikke til her)
  8. lange og svære (helikopter, edderkop, skildpadde, sommerfugl, vandmelon)
- `i` billedfil i `img/` uden `.webp`. Billedet skal **utvetydigt** vise ordet for et barn. Hvert billede bruges til højst ét ord.
- `k` emne: dyr, mad, natur, ting, tøj, hjem, by, krop, leg, musik, folk, følelser.
- `x` ord i listen, hvis billede også kunne forstås som dette ord (båd/skib, mus/rotte). De vises aldrig sammen. Gælder begge veje.
- `d` 2–5 ord **fra listen**, der ligner mest på skrift: samme begyndelse, samme længde, ét bogstav til forskel (hus/mus/bus, kat/hat/kage). De bruges som forkerte svar, så man er nødt til at læse hele ordet. Aldrig ord fra `x`.

## `data/sentences.js` — `export const SENTENCES = [ … ]`
```js
{ id: 's001', l: 2, t: 'Katten sover på sengen.', ok: SCENE, no: [SCENE, SCENE, SCENE] },
```
`SCENE` er beskrevet i `js/core/scene.js`. Trin 1–6:
1. to-tre ord: navneord med tillægsord eller antal (En rød bil. To fisk.)
2. kort sætning med handling (Pigen løber. Hunden spiser kage.)
3. forholdsord: på, under, over, ved siden af, foran, bag
4. to oplysninger, der begge skal passe (Den sorte kat sidder under træet, og det regner.)
5. gåder uden facit i teksten (Det er gult og surt.)
6. lidt længere, hvor man skal tænke eller holde to sætninger sammen, også ikke/eller/men

De tre forkerte billeder skal hver afvige på **ét** ord eller to fra sætningen, og på forskellige steder, så man ikke kan nøjes med at læse det første ord.
