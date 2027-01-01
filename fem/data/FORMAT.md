# Data til læsningen

## `data/words.js` — `export const WORDS = [ … ]`, ét ord pr. linje
```js
{ w: 'banan', s: ['ba', 'nan'], t: 1, l: 4, i: '1f34c', k: 'mad', x: ['citron'], d: ['kanin', 'balkon'] },
```
- `w` ordet, små bogstaver. Almindeligt dansk, som en pige på 7–8 kender fra tale.
- `s` ordet delt, så det er lettest at **læse** (samlet giver det præcis `w`). Sammensatte ord deles mellem delene først: `['fod','bold']`, `['sol','sik','ke']`. Ellers stavelser efter dansk læsepraksis: `['æb','le']`, `['kat','te']`, `['ti','ger']`.
- `t` nummeret (fra 0) på den del, der har hovedtrykket.
- `m` kun i sammensatte ord med tre dele eller flere: nummeret (fra 0) på den del, hvor det **andet ord** begynder. `['sol','sik','ke']` har `m: 1`, `['hø','re','te','le','fo','ner']` har `m: 2`. Så bliver mellemrummet størst dér, hvor de to ord mødes. Er der tre ord i ordet, så vælg det sted, hvor det deler sig naturligt (værktøjs + kasse). Ord med to dele og ord, der ikke er sammensatte (elefant, telefon, paraply), har ikke feltet.
- `l` trin 1–8:
  1. lydrette, 2–3 bogstaver (is, ko, sol, bil)
  2. én stavelse, 3–4 bogstaver, kort vokal, dobbeltkonsonant, æ/ø/å (fisk, hest, film, får)
  3. konsonantklynger, én stavelse (træ, frø, skib, stol)
  4. to stavelser, lette (måne, kage, banan, tiger)
  5. drilske: stumme bogstaver, blødt d, hj/hv/gn/nd/ld, lyd og skrift følges ikke ad (hund, brød, hjul, løg, hjerte)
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

### De fire billeder
Kun ét passer til sætningen. Men det rigtige må **ikke** være det, der ligner de andre mest. Hvis hvert forkert billede afviger ét sted, står det rigtige i midten, og så kan det findes uden at læse. Derfor skal hvert træk, der betyder noget, være på to af de fire billeder:
- `kryds(f, [a, A], [b, B])`: to træk, hvor det sidste forkerte billede har begge afvigelser. Ræven bag træet, ulven bag træet, ræven foran, ulven foran. Begge ord skal læses.
- `tern(f, [a, A], [b, B], [c, C])`: tre træk, hvor hvert forkert billede har to afvigelser. Rød bil/hus/sol, blå bil/træ/sol, blå bil/hus/regn, rød bil/træ/regn. Ét ord er aldrig nok.
- En gang imellem er det et forkert billede, der ligner de andre mest (s321, s422, s607), eller tre almindelige forkerte, når de er det, man let læser forkert (s603).

Skift mellem, hvilket ord der ikke bliver prøvet, så man ikke kan lære, at et bestemt sted i sætningen er ligegyldigt. Alle fire skal være lige pæne og lige sandsynlige, og ingen må se forkert ud på en måde, der afslører den.

Mål: den, der altid vælger billedet med flest ting, pladser og baggrund til fælles med de andre, skal ramme 25–45 % på hvert af trin 2, 3, 4 og 6 og under 50 % på trin 1. Nu er det 24, 28, 28, 29 og 27 % på trin 1, 2, 3, 4 og 6.

### Folk
Samme figur hedder altid det samme. Dem, der står (`dame`, `mand`), løfter eller danser, er **damen** og **manden**. Dem, der løber, går, cykler, klatrer, ror, surfer, svømmer eller kaster, er **pigen** og **drengen**. Ansigterne `surpige`, `surdreng`, `gladpige` og `gladdreng` er også pige og dreng.
