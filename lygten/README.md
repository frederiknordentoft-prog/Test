# Sif og lygten

En bog til iPad (og iPhone) for en, der er ved at lære at læse. Seks uhyggelige historier om Sif, katten Nat og en lygte, der giver verden farve: tre på lix 4 og én på hver af 5, 6 og 7.

**Læs først, så sker det.** Siden står i blyant, mens hun læser. Trykker hun *Tænd*, løber farven ud fra lygten, og det, hun har læst, sker. Ordene er delt i to toner; et tryk på et ord løfter det ud, viser delene og siger det højt. Ingen stjerner og ingen point: bøgerne på hylden får farve, efterhånden som de bliver læst, og dem, hun redder, flytter hjem til Sif.

## Byg og kør
`npm install`, `npm run dev`, `npx vite build` (lægger alt i `dist/`, kan ligge i en undermappe og virker uden net efter første besøg).

## Hvor er hvad
- `data/historier/*.json`: teksten. `data/stavelser.json`: hvor ordene deles. `BIBEL.md`: verden og skriveregler. `TEGNEBOG.md`: sådan laver man et landskab.
- `src/stories`: landskaberne, ét øjeblik pr. side. `src/cast`: figurerne. `src/stage`, `src/paper`: motoren (WebGL2, klippet papir). `src/ui`: hylden, siden og ordsedlen. `src/audio`: al lyd, lavet i koden.
- `public/forsider`, `public/ikon-*.png` er tegnet af motoren selv (`tools/forsider.mjs`, `tools/ikon.mjs`).

## Tjek
- `node tools/lix.mjs` lixtal pr. historie · `node tools/stavelser.mjs` alle ord har en deling · `node tools/tekst.mjs` teksten kan være på alle sider, størrelser og skærme
- `node tools/uro.mjs <tal> <tryk> <bog>` vilde tryk · `node tools/uden-net.mjs` det byggede uden net · `node tools/lyd.mjs` måler lyden
- `node tools/shot.mjs <landskab>` billedark · `node tools/app.mjs ud.jpg 1180x820 side:1.3 tryk` går gennem appen
