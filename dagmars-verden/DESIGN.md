# Den levende tegnebog — design og arkitektur

Du tegner et væsen frit, det rejser sig fra papiret, og **formen du tegnede bestemmer, hvad det kan**.
PWA til iPad (Safari, landskab, finger + Pencil), offline, ingen netværkskald efter indlæsning.

## Principper
1. Ingen tegning bliver afvist. En prik eller en krusedulle får også liv.
2. 1 tern på papiret = 1 tern i verdenen. Det er spillets skjulte matematik.
3. Form giver bevægelse, blæk giver materiale.
4. Hver side har mindst tre vidt forskellige løsninger og et modkrav mod den oplagte.

Forbudt: stjerner, point, konfetti, ros, maskotter, talebobler, tutorial-popups, evne-knapper, bobleskrift, regnbuefarver, emoji, målebjælker, quiz.
Tone: stemningsfuld, lidt mystisk, smuk, tør. Humor kommer af bevægelse, aldrig af tekst. Intet dør: streger bliver til blæk og løber tilbage.
Tekst: dansk, tørt, uden udråbstegn, højst 12 ord ad gangen, mindst 20 px.

## Look: levende papir
Et diorama af klippet, lagt papir med blæk og akvarel i rigtigt lys. Lag på lag med bløde slagskygger, papirkorn, akvarelkanter, luftperspektiv.
Falmet verden = gråt papir med blyantsstreg. Restaureret = akvarel i fuld farve. Palet i `src/core/palette.ts`. Accentfarven bruges kun på det, spilleren skal se.

## Afvigelser fra den oprindelige plan (se DECISIONS.md)
- Rå WebGL2 i stedet for PixiJS; egen lille simulation i stedet for Rapier; 40 linjer IndexedDB i stedet for Dexie; håndskrevet service worker.
- **Kropsbro:** et væsen er støttet, så længe dets tyngdepunkt ligger mellem to kontaktpunkter med jord under. En krop på 8 tern går altså hen over en kløft på 7.
- **Ternene i verdenen:** når arket er åbent, fader et svagt kvadratnet frem i verdenen i samme mål som på arket.
- **Farvekilden:** hver side har én indtørret farvekilde i accentfarven. Rører væsnet den, løber farven ud fra dets fødder.
- **Indbyggere:** gamle væsner bliver boende på siden, hvor de blev tegnet.
- **Blyanten:** en blyant ligger i sidens nederste venstre hjørne og åbner arket (ud over at holde på væsnet).

- **Skoven (side 5–8):** her tæller det, man er lavet af. Søen, stammen på stenen, harpiksen og den sovende bor i `sim/things.ts`; `livePage` giver hver side sin egen bevægelige grund.
- **Natten (side 9–12):** lys er en ting i reglerne (`sim/light.ts`), og billedet bruger samme lys (`world/dark.ts`). Sten findes kun, når de er belyst; tråden er sidens grund, som giver sig; den sky i passagen er en blød væg.
- **Hånden (side 12):** `sim/chase.ts` styrer jagten. `rig/lose.ts` klipper et lems streger ud, resten rigges i workeren og overtager kroppen midt i løbet. Tegningen i bogen røres aldrig.
- **Finalen (side 13, `white`):** én side, som først er slutningen og bagefter den frie side. `things.act` (`ACT` i `sim/page.ts`) går gennem ni trin; reglerne står i `sim/finale.ts`, billedet, lyden og kameraet i `finale.ts`. `crowd.ts` fører alle, der nogensinde er tegnet, `creature/heap.ts` lægger dem til en trappe, og trappens trin er sidens grund. `world/giant.ts` er Viskeren, `rig/face.ts` finder øjnene i det, der blev tegnet.
- **Finalens tider:** 5 sek. stilhed. De ni første kommer én ad gangen i den rækkefølge, de blev tegnet, resten tættere og tættere (12 tager ca. 17 sek., 80 ca. 30). Hånden løfter på ca. 3,5 sek. Øjnene er åbne efter 2,5 sek., og billedet står stille til 4,3; farven kommer efter 5,5. Landet bliver stående, til man rører ved det efter 10,5 sek., når melodien er spillet til ende, ellers i 20.
- **Den frie side:** `world/weather.ts` har timen og vejret, `world/light.ts` farverne for hver time, `world/sky.ts` sol, måne, skyer, regn og sne. Før side 1 ligger side 13, og efter side 13 ligger side 1.
- **Bogens bagside:** `book/group.ts` stiller alle op, `book/portrait.ts` tegner dem med sidens farve under hver, skriver navnet fra omslaget med samme hånd og laver billedet, der kan gemmes.
- **Gemt om finalen:** `Book.face` er ansigtets streger, `Book.ended` dagen. I `kv` ligger kladden til ansigtet under `face:<bog>` og vejret under `sky:<bog>`.
- **Flokken:** fra side 6 skifter man væsen ved at trykke på det.

## Koordinater
1 enhed = 1 tern. **y peger nedad overalt** (ark, verden, rig, skærm). Arket er 16 × 12 med (0,0) øverst til venstre. Et væsens verdensposition er `rig.origin`: jordpunktet under tyngdepunktet. Rig-data er altid i ark-koordinater og i den retning, det blev tegnet; spejling sker ved visning.

## Moduler
| Mappe | Ansvar | Offentlig flade |
|---|---|---|
| `core/` | typer, GL-lag, frame-uniforms, pointer, loop, gem, palet | `types.ts`, `gl.ts`, `frame.ts`, … |
| `rig/` | streg → levende krop. Ren TypeScript, ingen DOM, kører i worker | `buildRig(d): Rig` (kaster aldrig), `rigAsync(d)` |
| `creature/` | evner, personlighed, animation, tegning af væsnet | `deriveAbilities`, `derivePersonality`, `Animator`, `CreatureView` |
| `sim/` | deterministisk controller, terræn, sidelogik, bot | `Body`, `stepBody`, `PageRun` |
| `ink/` | stregen, blækrenderer, arket | `StrokeBuilder`, `InkRenderer`, `Sheet` |
| `world/` | papirdioramaet, farven der vender tilbage, efterbehandling | `World`, `Post` |
| `audio/` | alt syntetiseret | `AudioApi` i `api.ts` |
| `book/` | bordet, hylden, omslaget, feltbogen, indstillinger | `BookScene` |
| `pages/` | geometri og data pr. side | `PAGES` |
| `flow.ts` | bogens og kladdens regler uden skærm og ur: hvad en side giver, hvem der er hvem | `solve`, `mend`, `adopt`, … |
| `game.ts`, `stage.ts` | hele bogen; én side under spil | `Game`, `Stage` |
| `lab/` | isolerede dev-scener til skærmbilleder: `/lab.html?lab=navn` | |

Alle shaders giver premultiplied alpha. Fælles GLSL ligger i `FRAME_GLSL`. Alt GPU-state kan genskabes ud fra CPU-data.

## Værktøjer
- `node tools/shot.mjs "/lab.html?lab=x" out.png --dpr 2 --eval "js"` starter sin egen server og tager et billede.
- Chromium bruger software-WebGL her: fps kan ikke måles, kun JS-tid.
