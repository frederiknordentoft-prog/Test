# Agnes Verden

Lærespil til iPad for børn på 3–5 år: et køkken, ni spil og en verden, hvor alt kan trykkes på. Uden reklamer, køb eller dataindsamling. Virker uden net efter første start. Tankerne bag står i [PLAN.md](PLAN.md).

## Læg spillet på en iPad (ca. 1 minut pr. iPad)

1. Åbn spillets adresse i **Safari**.
2. Tryk på **Del** (firkanten med pilen op) → **Føj til hjemmeskærm**. Lad "Åbn som webapp" være slået til → **Tilføj**.
3. Åbn **Agnes** fra ikonet én gang, mens der er net, og vent et halvt minut. Derefter virker det offline.

**Ny udgave:** appen henter den selv, når der er net, men tager den først i brug, når den har været helt lukket (stryg den væk i appskifteren) og åbnes igen.

Anbefalet: slå **Styret adgang** til (Indstillinger → Tilgængelighed → Styret adgang). Tryk tre gange på top- eller hjemmeknappen inde i spillet, så kan barnet ikke komme ud af det.

**Kræver iPadOS 16.4 eller nyere. Undgå 26.0 og 26.1:** de har en fejl i selve iPadOS, der kan gøre apps på hjemmeskærmen tavse ([WebKit 291892](https://bugs.webkit.org/show_bug.cgi?id=291892), [295518](https://bugs.webkit.org/show_bug.cgi?id=295518)).

## Til de voksne

Hold **tandhjulet** øverst til højre nede i to sekunder: tidsgrænse, lyd, jeres egen sang, sværhedsgrad i hvert spil (trin 1–8), Agnes' udseende, tegninger (del/slet) og nulstilling. Alt gemmes kun på den enkelte iPad.

**Titelsangen** kan skiftes på to måder:
- På den enkelte iPad: tandhjulet → "Vælg jeres egen sang". Sangen bliver på iPad'en og kommer ikke på nettet.
- For alle iPads: læg filen som `public/musik/agnes.mp3`, byg og udgiv. Så ligger den offentligt sammen med spillet.

## Udvikling

```bash
npm install
npm run dev                         # http://localhost:5173  (?test&spil=farver springer direkte til et spil, ark.html?m=dyr viser tegningerne)
npm run build && npm test           # spiller alle spil igennem med touch-events; npm test -- toj-3 levende-a for enkelte
node tests/ivrig/koer.mjs alle 3,8 2  # robot med urolige fingre spiller hele spil i hurtig tid (npm run preview på 4317 imens)
npm run dev -- --port 4316 & npm run assets   # ikon og opstartsbilleder ud fra spillets egen grafik
```

| Mappe | Indhold |
|---|---|
| `src/engine` | Løkke-uafhængig motor: scener, træk/tryk, tweens, partikler, lyd |
| `src/art` | Al grafik som kode |
| `src/games` | De ti steder, med indhold i `src/<sted>/`; `src/scenes/game.ts` er fælles ramme (otte trin, hjælp, feedback, fest, gaver) |
| `src/hub`, `src/scenes` | Verdenen, bogen med hemmeligheder, titel og søvn |
| `src/liv.ts` | Levende kulisser: træer, skyer, vinduer og andet, der svarer på tryk |
| `src/gaver`, `src/hemmeligheder` | Én fil pr. sted; nye filer kommer selv med (genstart udviklingsserveren) |
| `voice` | Manuskript (`lines/<sted>.json`), generering og ASR-kontrol af talen |

**Ny tale:** ret `voice/lines/<sted>.json`, og kør `voice/gen_voice.py` og `voice/pick_voice.py` (se toppen af filerne). Stemmen er syntetisk: [CoRal Røst-v3](https://huggingface.co/CoRal-project/roest-v3-chatterbox-500m) (OpenRAIL). Skrifttypen er Fredoka (SIL OFL).
