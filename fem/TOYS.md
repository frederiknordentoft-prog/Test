# Legerummet: kontrakt for de fire legetøj

Et legetøj er en belønning efter fem læste ord. Det varer 30–60 sekunder. Det skal kunne forstås uden ét ord, føles godt i fingeren fra første berøring, og man skal have lyst til at komme tilbage til det.

Målgruppen er en pige på knap 8, der føler sig ældre. **Ikke småbørnsagtigt:** ingen ansigter på ting, ingen konfetti, ingen stjerner, ingen point, ingen udråbstegn, ingen regnbue. Tænk smuk fysisk genstand i et mørkt rum med ét varmt lys: glas, sand, silke, sten. Som noget fra en designbutik.

## Look
- Rummet er mørkt: baggrund `#1B0E18` (blommesort), lidt lysere varmt skær `#3a1f31` bag genstanden. Aldrig rent sort eller blåt.
- Fem materialefarver (altid dem, fra `ctx.colors`): persimmon `#F2603C`, honning `#F5B84B`, jade `#4FB99F`, sø `#4E8FD0`, orkidé `#D07FBE`. Creme `#FFF1E2` til lys/højlys.
- Lyset kommer oppe fra venstre. Ting har højlys, kerneskygge og en blød slagskygge.
- De øverste 84 px tilhører skallen (fem perler, der er uret). Læg intet vigtigt der, men tegn gerne baggrund.

## Modul
Hvert legetøj er én ES-modulfil `js/toys/<id>.js` uden build-trin og uden netværk:

```js
export default {
  id: 'sand', name: 'Sand',
  create(host, ctx) { return { start, pause, resume, resize, finish, destroy, save }; }
};
```

- `host`: en tom `<div>`, der fylder skærmen (position: absolute; inset: 0). Læg dit eget canvas i den.
- `ctx.saved`: det, `save()` gav sidst (eller `null`). Skal tåle alt muligt ugyldigt uden at kaste.
- `ctx.colors`: fem hex-farver. `ctx.snd`: modulet `js/core/sound.js` (læs filen). `ctx.calm`: sand når `prefers-reduced-motion`.
- `start()`: start løkken. `pause()`/`resume()`: appen er i baggrunden. `resize()`: læs `host.clientWidth/Height` igen; **indholdet skal overleve, at iPad'en vendes**.
- `finish()`: tiden er gået. Ingen ny input; lad fysikken falde til ro i en smuk afslutning på 1,2–2,5 s. Returnér et Promise, der altid løses (sæt et loft på 3 s).
- `save()`: lille JSON (< 60 KB) eller `null`. Kaldes efter `finish()` og når appen skjules.
- `destroy()`: stop rAF, lyde, lyttere, GL-kontekst (`WEBGL_lose_context`). Appen opretter legetøjet igen og igen i samme session: **ingen lækager**.

## Krav
- Input: Pointer Events med multi-touch (flere fingre samtidig), `setPointerCapture`, `pointercancel` behandles som slip. Ingen `click`. Ingen hover-afhængighed.
- iPad, 60 fps (gerne 120): `devicePixelRatio` loftes til 2, ingen allokeringer pr. billede i den varme løkke, JS-tid pr. billede under 6 ms på en almindelig pc. Brug fast tidsskridt med akkumulator, og kap `dt` (fx 50 ms), så en pause ikke giver et hop.
- Landskab og portræt, fra 744×1133 til 1366×1024, og det skal også virke i 390×844.
- Hver berøring giver svar i samme billede: syn + lyd.
- Hvis ingen rører i 2,5 s i starten, viser legetøjet selv grebet med en svag demonstration (fx en lille stråle sand), der stopper ved første berøring. Ingen tekst.
- Lyd: brug `ctx.snd`. Lydene skal følge det, der sker (fart, størrelse, tonehøjde), være bløde og aldrig skingre. Toner kun fra `snd.note(n)`.
- Ingen `console`-støj, ingen globale variabler, kode og kommentarer på engelsk. Skriv lidt, klar kode.

## Prøv det
`dev/toy.html?toy=sand&secs=40` kører legetøjet alene (genindlæs beholder `save()`; `&fresh=1` nulstiller).
`node tools/shoot.mjs --toy sand --out <mappe>` tager billeder med en simuleret finger. Se selv på billederne.
