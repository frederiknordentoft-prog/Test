# PULS · UI-demo til ledelsen

Klikbar demo af PULS, en dansk prediction market-app, vist i en iPhone-ramme. Ved siden af telefonen ligger panelet »Bag kulissen«. Det viser husets bog live: omsætning, bruttospilleindtægt, margin, spilleafgift og værste udfald. Under 760 px bredde fylder appen hele skærmen, og panelet ligger under den. Tryk på PULS-logoet for at hoppe dertil.

Der er ingen backend og ingen rigtige penge. Brugeren starter med 10.000 demo-kr. Markederne nævner rigtige personer og begivenheder, men alle priser, handler, handlende og kommentarer er simulerede. Planen ligger i `../plan/index.html`.

## Kør

```bash
npm ci
npm run dev                  # udvikling
npm test                     # LS-LMSR-motoren
npm run build                # typecheck + build til dist/
npx vite preview --port 4173 # i en anden terminal
node qa/flow.cjs <mappe>     # hele demo-flowet med skærmbilleder
node qa/axe.cjs              # axe-core: serious/critical på forside, marked og købsark
```

## Motor

- LS-LMSR i `src/engine/lslmsr.ts`. α = 0,05 / (n · ln n) giver 5 % overround, når alle udfald er lige sandsynlige.
- Huset starter hvert marked med q₀ = 50.000–200.000 pr. udfald. Det maksimale tab på et nyt marked er 5 % af q₀.
- Loft: 1.000 kr pr. handel og 5.000 kr pr. kunde pr. marked.
- Cash-out sælger til sandsynlighed, ikke til pris, og trækker et gebyr på 2 % (`CASHOUT_FEE`). Spreadet er lig marginen, så en kunde ikke slipper for den ved at købe og straks sælge. At holde kontrakten til afgørelsen er gebyrfrit.
- Ren LS-LMSR har lavere margin ved skæve priser, og prispåvirkning ved køb og cash-out koster huset. Målt med »Simulér en uges handel«:

  | Overround | Cash-out-gebyr | Hele bogen | En uges ny handel |
  |---|---|---|---|
  | 4 % | 2 % | 3,2 % | 3,8 % |
  | 5 % | 0 | 3,9 % | 4,3 % |
  | 5 % | 2 % | 4,0 % | 4,8 % |
  | 4,5 % | 2 % | 3,6 % | 4,4 % |

  Demoen kører 5 % og 2 %. Skal den løbende handel ramme 4 %, er 4 % overround med 2 % gebyr det nærmeste (3,8 %). Hele bogen ligger lavere, fordi den også bærer prispåvirkningen fra husets egne startpositioner.

## Kontooprettelse (simuleret)

Man kan se alle markeder uden konto. Første tryk på Køb åbner oprettelsen: MitID, indbetalingsgrænse (lovkrav før første indbetaling) og indbetaling. Bagefter står købet klar. Panelet måler tiden fra første tryk på Køb til gennemført køb.

Alt er simuleret. Der er ingen felter til CPR, kode eller kortnummer, ingen anmodninger sendes, og MitID og betalingsmetoderne står som tekst uden deres logoer.

## Demo-flow (står også i panelet)

1. Åbn »Grønland i nytårstalen« på forsiden.
2. Tryk Køb JA og opret en konto: MitID, grænse, indbetaling. Køb så for 500 kr. Hold knappen nede.
3. Gå til Live og start talen. Den afspilles på 75 sekunder.
4. Når »Grønland« bliver sagt, vises afgørelsen.
5. Se træfsikkerheden under Profil.
6. Tryk »Simulér en uges handel« i panelet.

## Grafik

Appen har ingen fotos eller genererede billeder. Alt er tegnet i kode, så det er skarpt i alle størrelser og ligner resten af produktet:

- Piktogrammer pr. marked på kategoriens farve og rigtige flag, hvor et land er emnet: `Thumb` i `src/components/graphics.tsx`.
- Mærker under Profil: `Badge` samme sted.
- Logoet er tegnet om som SVG fra masterfilen `puls/brand/puls-logo.png`: `Logo` i `src/components/ui.tsx`. Ordmærket er Archivo i bredde 103 og vægt 600. Resten af appen bruger systemskriften (SF Pro på Apple-enheder, Inter ellers).
- App-ikon og favicon (`public/apple-touch-icon.png`, `public/favicon-32.png`) er renderet fra samme SVG som `AppIcon`.

Grafernes farver følger udfaldet, ikke placeringen, og er valideret for kontrast og farveblindhed mod den mørke baggrund: `SERIES` i `src/components/charts.tsx`. »Andet« er neutral grå.
