# Tegnebogen: sådan laver man et landskab

Et landskab er én fil, `src/stories/<id>.ts` (`1a`, `3b` ...), som eksporterer et `SetDef` som default. Det findes af sig selv, intet skal skrives ind andre steder. Figurer ligger i `src/cast/*.ts`. Referencen er **`src/stories/1a.ts`** med `skov.ts` og `cast/rod.ts`: læs dem først, og dernæst `src/stage/set.ts` (typerne), `src/stage/puppet.ts`, `src/paper/builder.ts`, `src/paper/scene.ts`.

Historierne står i `data/historier/<nr>.json`: `linjer` er teksten, `foer` er billedet mens hun læser, `sker` er det der sker, når hun trykker. `BIBEL.md` har verden og figurerne.

## Princippet
- **Læs først, så sker det.** Før tryk står siden i blyant (`s.t < 0`). Efter tryk løber farven ud fra lygten, og handlingen spiller (`0..dur`). Blyantsbilledet må *ikke* afsløre det, teksten fortæller. Hvad der dukker op undervejs, skal være skjult (`shown = false`, `joint.a = 0`), mens hun læser.
- Går hun videre, går kameraet og Sif ca. 24 tern mod højre til næste station, og papiret tegnes foran hende.
- Ét øjeblik pr. side. Ét sted øjet skal hen. Handlingen skal kunne forstås uden tekst, og teksten uden billede.

## Mål og koordinater
- 1 tern = 1 enhed, y nedad, jorden ligger ved 0. Sif er 4,7 høj, Nat 1,9. Kameraet står i y = -3,5 og viser 13,5 tern i højden (ca. -10,2 til 3,2) og mindst 15,2 i bredden: alt vigtigt ligger inden for ±7 af stationens `x`. I et højt billede (iPad på højkant) ses der mere himmel op til ca. y = -16 og jord ned til 5; i et bredt ses ±11.
- Stationer ligger 24-25 fra hinanden; `x` stiger. Farven stopper 13,2 til højre for stationen, og papiret er blankt fra 19: noget fra en senere side må ikke ses fra siden før.
- Parallakse: et lag med `par: 0.3` lægges i sine egne koordinater: det, der står i x, er midt i billedet når kameraet er i x / par. y er som det ses fra kameraets normale højde. Et lag skal dække fra `x0*par - 12` til `x1*par + 12`.
- Lag: `far[]` (bagerst først), `ground`, `near[]` (bag figurerne), `front[]` (foran, uskarpt, se `bank`). Figurers plan: `'bag'` bag jorden (kan stige op af den), `'plan'` på stien, `'foran'` foran alt. `order` sorterer i planet; Sif er 1, Nat -1.

## Papir og blæk
- `new LayerBuilder(linje)`; `l.sheet(punkter, {paint, shade, step, depth, fill, line, hatch, mat})` er et klippet stykke; tredje tal 1 i et punkt = skarpt hjørne. `l.strip(ryg, bredde(t), {...})` er en streg/et blad. `l.glow`, `l.beam`. `paint` er en farve, `wash(a,b,y0,y1)` eller en funktion `(x,y)=>RGB` (brug den: malet lys og skygge er det, der gør det smukt).
- `Mat.sheet` bliver til blyant uden farve. `Mat.ink` beholder altid sin farve: kun til figurers blækstreg og øjne. `Mat.mist` er tåge. `line: INK` kun på den linje man går på.
- Figurer: `PuppetDef` med dele på led. `cut()` er et stykke med blækkant, `ink()` en pennestreg med tryk i, `chain()`+`curl()` noget langt der bøjer (rødder, tentakler, fingre, haler). `colour: true` = altid i farve (kun Sif, Nat, deres ting). Alt andet er blyant, til farven når det.
- `free` (0..1) = hvor meget mørket skånes: øjne 0,95, monstre 0,2-0,35.
- Genbrug: `paper/forest` (column, limb, fern, foliage, crown, moss, caps, litter, boulder), `bark`, `flora` (tuft, sward, reed, seedheads), `land` (slab, on, strata, pocket, roots, slopeStrokes), `rock` (chalk, rock, turf), `sea` (water, surf), `reef` (peaks, kelp, ribbons, fan, bones, lamp), `ravine`, `heaven` (sunDisc, stars, cloud, rag, shaft), `foreground` (bank). `rng(tal)` er den eneste tilfældighed; aldrig `Math.random`.

## En station
`{ side, x, zoom?, y?, sif: {x, pose, flip?, y?} | null, sifEnd?, nat?, natEnd?, dur, fra?, farve?, play(s) }`
- `sif`/`nat` er stillingen mens der læses; `...End` hvor de er, når det er sket (de går selv derhen). Skal noget styres præcist: sæt `s.sif.x/y/flip/r/shown` og `s.pose('bange')`, `s.kat('hvaes')` i `play`.
- `play(s)` kaldes i hvert billede for *alle* stationer i landskabet og skal være en **ren funktion af `s.t`** (og `s.now` til åndedræt): s.t < 0 venter, 0..dur sker, = dur for altid efter. Ingen hukommelse. `s.k(a,b,ease)` går 0→1 mellem sekund a og b; `s.puls(a,b,c,d)` op og ned igen.
- En figur, der kun hører til én side, skal have sin plads (og evt. `shown=false`) sat i den sides `play` for alle værdier af t. Bruges den på flere sider, så lad én station bestemme: tjek `s.live`, eller lav flere i `cast`.
- Lys: `s.lantern = {k, r}` (k 0 = slukket, r 0 = hun har den ikke), `s.lamp(x,y,r,k,farve)` højst 5 ad gangen. `night` i scenen bestemmer, hvor mørkt der er; `dusk` er blyantssidens lys: hold den lys (omkring 0,78-0,85, `sky` 1,3-1,5), så siden ligner en tegning på papir og ikke en sort nat. Kun når teksten siger mørke, må den være mørk.
- `s.burst({kind,at,x,y,n,force,up,life,size,colors})` kinds: stoev gnist sne regn blad boble aske. `s.ryst(at,amp,len)`. `s.cam` flytter kameraet.
- Lyd: `s.lyd(sekund,'navn',styrke)`. Brug disse navne når de passer: taend sluk pote skridt kravl svip bump dunk ryst klang knirk pust brag plask dryp pling svup ekko stemme knurre brum vinge hop glas glasbrud tik suk sus bid. Find kun på et nyt navn, når intet passer, og skriv i kommentaren hvad det er. `sound: [{bed}]`: skov mark hule mose hus storm hav bjerg sal. `music`: `rod muld slam skab dyb konge` eller `ro`.
- Hendes støvler, sokker, grå halsdug: `s.sko`, `s.hals`, `s.graa`. Løse ting: `STOEVLE`, `LYGTE` i `cast/sif.ts`. Nat som sten: `natDef(true)`. Noget i hendes hænder: `s.after.push(() => { const h = s.sif.point('haand', 0, 0.2); ... })`.
- `dur` 4-7 sekunder. Start med et kvart sekunds ro, lad det vigtige ramme tydeligt, og giv det sidste sekund til at stå.

## Sådan skal det se ud
Klippet papir, pen og akvarel, som i en dyr billedbog. Dybde i mindst tre fjerne lag, disede bagerst. Én varm farve (lygten) mod en kølig verden; hvert landskab har sin egen, tydeligt forskellige palet på 4-5 farver. Store enkle former, få men rigtige detaljer. Monstre er rigtig uhyggelige og flotte: store, med vægt, øjne der lever, langsomme og så hurtige; aldrig søde, aldrig blod. Dyrene er dyr, tegnet med samme pen som Nat: ikke bamser. Ingen stjerner, hjerter, konfetti, runde kindpletter, smileys, taletekst i billedet.

## Sådan ser man det
`node tools/shot.mjs <id> [sider] [tider] --out <fil.jpg> [--w 900 --h 600]`, fx `node tools/shot.mjs 1a 3,4 v,1.5,3.2,s+4 --out /tmp/x.jpg`. `v` er mens hun læser, `h` halvvejs, `s` slut, `s+4` fire sekunder efter. Kig på billedet med Read. Tjek også `--w 700 --h 820` (højt) og `--w 1000 --h 500` (bredt), og `npx tsc --noEmit`. Højst 300.000 trekanter i landskab + figurer, og under 900 ms bagning (`tris`, `ms` skrives ud).
