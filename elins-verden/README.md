# Elins Verden

Et iPad-spil til Elin på 5 år, der skal i skole til sommer. Ni steder med tre opgavespil hver giver nye venner, og dem leger man med i Legelandet, på papiret, i ponysalonen og på rapscenen. Planen og begrundelserne står i [PLAN.md](PLAN.md).

## Læg det på en iPad
1. iPadOS skal være 16.4 eller nyere, men helst ikke 26.0 eller 26.1. De kan gøre apps på hjemmeskærmen tavse. Opdatér dem først.
2. Åbn adressen i **Safari** → **Del** → **Føj til hjemmeskærm** (lad "Åbn som webapp" være slået til).
3. Åbn **Elin** fra ikonet med wi-fi, og vent et halvt minut. Derefter virker alt uden net.
4. Første gang Elin vil rappe eller optage en film, spørger iPad'en om mikrofonen. Tryk **Tillad**.

Vil I holde hende inde i spillet, så brug **Styret adgang** (Indstillinger → Tilgængelighed).

## Til de voksne
Hold tandhjulet i hubben nede i to sekunder: tidsgrænse, lyd, mikrofon, egen titelsang, hvad Elin øver, og hvilket trin hvert spil står på, familiens egne ord til Tryllestaven, Elins udseende, hvilket dyr Guli-bas er, tegninger og optagelser.

**Egne ord** er stedet til efternavn, vejnavn og by. De bliver på iPad'en og kommer aldrig ud på nettet. Det gør tegninger, raps og film heller ikke.

## Udvikling
```
npm install
npm run dev          # http://localhost:4326  (?test&spil=rim.vers, &type=tosse, ?valg=rim, ?rum=gaard, ?sted=rap, ?hub, &speed=4)
npm run build        # dist/ med service worker
npm test             # robotten spiller alt på den byggede version
npm test -- rim.vers  # kun ét spil. JOBS=2 kører to ad gangen
URL=… node tests/ivrig/koer.mjs rim.vers 1,8 3   # urolige fingre: spil, niveauer, antal gange
node tests/billede.mjs "ark.html?m=figurer" ark    # tegneark
```
| Mappe | Indhold |
|---|---|
| `src/engine` | scene, træk, partikler, lyd, mikrofon |
| `src/art` | alle tegninger som kode: figurer, ponyer, ikoner, miljøer |
| `src/scenes` | titel, hub, søvn og rammerne `game.ts` (opgaver, hjælp, gaver) og `play.ts` |
| `src/games`, `src/lege` | opgavespillene, og hvilke tre der hører til hvert sted |
| `src/play` | Legelandet, papir, ponysalon, rapscene, samlebog |
| `voice/lines` | alle replikker. `@drage ` forrest = sagt med dragens stemme |

**Ny eller ændret replik:** ret i `voice/lines/*.json`, slet gamle optagelser af linjen, og kør `voice/gen_voice.py`, `voice/pick_voice.py` og til sidst `voice/hoer.py` (se toppen af filerne; de bruger værktøjerne fra `talvennerne2/scripts/tts`).

**Enkeltord, tal og bogstaver** (`w.`, `n.`, `b.`) er svære for stemmen alene. De indtales derfor også inde i en hel sætning, og `voice/klip.py` klipper ordet ud. Hvert klip bliver bedømt, som Elin hører det: helt alene. Før blev hele sætningen bedømt, og så slap et klip igennem, hvor "sko" manglede sit s.

**Titelsangen** ligger i `public/musik/elin.mp3`. Den kan også skiftes på den enkelte iPad under tandhjulet.
