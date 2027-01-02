# Læs og leg

Læsespil til iPad for 1. klasse og op: løs otte opgaver, og få lov at lege. PWA uden konto, uden net efter første besøg, alt gemmes på enheden. Hed først "Fem"; mappen, adressen og `fem.v1` i lageret hedder det stadig, så ingen mister noget.

- **Ord:** læs ordet, find billedet blandt fire. De forkerte ligner på skrift, så første bogstav er ikke nok.
- **Byg:** se og hør ordet, saml det af bogstaver eller stavelser.
- **Sætninger:** find det ene billede, hvor hele sætningen passer.
- **Legerummet:** otte legetøj: Kemi, Bobler, Slim, Kuglebane, Sand og vand (samme glas; en knap i hjørnet skifter), Perler, Domino, Blæk. Spillet trækker et tilfældigt, som fra en blandet bunke: alle kommer, før et kommer igen. `?leg=kemi` på adressen åbner et bestemt. De otte perler er både belønning og ur: fuld perle = læst selv i første forsøg, mindre = hjælp eller fejl.

400 ord på 8 trin, 175 sætninger på 6. Niveauet flytter sig selv efter hvert sæt, og ord, der drillede, kommer igen. Hold på symbolet øverst til højre for siden til voksne.

## Opbygning
Rene ES-moduler, intet byggetrin ud over kopiering. `js/core/engine.js` vælger ord og niveau (ren logik, testet), `js/modules/` er de tre opgaver, `js/toys/` de otte legetøj (kontrakt i `TOYS.md`), `data/` indholdet (`FORMAT.md`).

```
npm test                          # motor + data
node tests/chaos.mjs 45           # tilfældige fingre
node tools/play.mjs ud 1180x820 ord 6   # spiller en runde og tager billeder
npm run build && node tests/offline.mjs # dist/, offline, opdatering
```
Udgives ved at kopiere `dist/` til `fem/` på oversigts-branchen, se `CLAUDE.md` på `main`.

Billeder: Microsoft Fluent Emoji (MIT). Skrift: Lexend (SIL OFL). 3D: three.js (MIT). Al lyd er syntetiseret; ordene læses op af enhedens egen danske stemme.

## Version
Nederst i højre hjørne på alle skærme: nummeret i `package.json` og tidspunktet for `npm run build`. Hæv nummeret ved en ændring, hun kan mærke. En ny version hentes i baggrunden ("henter ny") og tager over af sig selv, når forsiden er åben, aldrig midt i et ord eller et legetøj.
