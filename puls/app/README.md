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

  Tabellen er målt på det første sæt markeder. Med de 80 markeder af i dag ligger hele bogen på 3,8 % ved start og 3,6 % efter en uges simuleret handel. Flere skæve og flerudfaldsmarkeder trækker ned.
- Puljer (kurser på krypto, aktier og el) bruger ikke LS-LMSR. Huset tager fast 4 % af puljen, se »Puljer« nedenfor.

## Kontooprettelse (simuleret)

Man kan se alle markeder uden konto. Første tryk på Køb åbner oprettelsen: MitID, indbetalingsgrænse (lovkrav før første indbetaling) og indbetaling. Bagefter står købet klar. Panelet måler tiden fra første tryk på Køb til gennemført køb.

Alt er simuleret. Der er ingen felter til CPR, kode eller kortnummer, ingen anmodninger sendes, og MitID og betalingsmetoderne står som tekst uden deres logoer.

## Fast rytme og nyheder

Forsiden har to slags markeder:

- **Fast rytme**: samme spørgsmål på fast skema, og en ny runde åbner, så snart den forrige lukker. Der er altid noget åbent, også på dage uden nyheder.
  - Hver dag: Over 5 °C i København (DMI), elpris over 2 kr. pr. kWh i Østdanmark (Nord Pool, som pulje) og vindstrøm over 50 % af forbruget (Energinet).
  - Hver uge: Socialdemokratiet over 20 % i Voxmeter, og over halvdelen af Hitlistens top 40 er danske numre (IFPI).
  - Hver måned: over 75 % af nye personbiler er elbiler (Mobility Denmark) og inflation over 2,0 % (Danmarks Statistik).
- **I nyhederne**: enkeltstående begivenheder som nytårstalen, hvid jul og Eurovision. Listen viser de varme først og derefter efter omsætning.

Serierne er defineret i `src/data/series.ts`. Hver runde er et almindeligt LS-LMSR-marked, så køb, cash-out, afgørelse og husets bog virker som for alle andre markeder. Rundesiden viser nedtælling og de sidste 14 runder som søjler over eller under grænsen.

Regler for serierne:

- **Kun offentlige tal, der kan afgøres automatisk.** Ingen sport. Kurser (el) kun som pulje, se nedenfor.
- **Handlen lukker, før kilden kan vise svaret.** Huset er modpart. Var vejrrunden åben, mens DMI viser dagens målinger, kunne kunderne handle mod huset med svaret i hånden.

Panelet har en knap, der spoler demo-uret til næste lukketid. Ugesimuleringen kører uret en uge frem, så serierne afgøres og genåbner undervejs. Panelet viser også omsætning pr. år ved en antaget omsætning pr. runde. Tallet er en antagelse, ikke et estimat. Ret det i `series.ts`.

## Hvad er et godt væddemål?

Markederne er valgt efter seks krav:

1. **Ét klart svar fra én offentlig kilde**, helst maskinlæsbar, så AI kan afgøre automatisk. Eksempler: DMI, Energinet, Danmarks Statistik, Folketingets åbne data, Kongehusets udskrift af talen, borgerforslag.dk, Wikimedia-statistik, Netflix Top 10, SteamDB, NASA Exoplanet Archive, NSIDC, CoinGecko og blokkæden selv.
2. **Folk følger allerede tallet.** Nytårstalen, Voxmeter, Hitlisten, elprisen og bitcoin har et publikum i forvejen.
3. **Reel usikkerhed ved åbning.** Ingen spørgsmål, hvor svaret står 95/5 fra start, og ingen årstal, der næsten er kendt (fx fødsler i 2026 opgjort i december).
4. **Lukker, før svaret kan kendes.**
5. **Ingen kan styre udfaldet billigt.** Ingen væddemål på nedbrud, tweets fra én person eller andet, som én spiller kan påvirke.
6. **Intet usmageligt.** Ingen død, krig, terror, ulykker, sygdom eller børn.

Google Trends er fravalgt: tallene er stikprøver og kan ikke genskabes, så en afgørelse kan ikke efterprøves.

Arbejdsgangen bag (ikke bygget i demoen): AI foreslår spørgsmål og regler ud fra nyheder og datakilder, et menneske godkender, AI afgør fra kilden, og kunden kan klage i 48 timer. Markeder med `auto: true` i `src/data/markets.ts` afgøres sådan.

Demoen har 80 åbne spørgsmål i otte kategorier. To er nye: **Videnskab** og **Krypto og aktier**.

| Kategori | Før | Nu |
|---|---|---|
| Medier (med ordene i nytårstalen) | 9 | 19 |
| Politik | 3 | 8 |
| Verden | 2 | 6 |
| Kultur | 3 | 9 |
| Tech og AI | 2 | 6 |
| Samfund | 7 | 16 |
| Videnskab | 0 | 7 |
| Krypto og aktier | 0 | 9 |

## Puljer: kurser på krypto, aktier og el

Et væddemål med fast pris på en kurs (»slutter bitcoin over X?«) er en binær option. Finanstilsynet har forbudt dem over for detailkunder siden 2019. Spilleloven § 2, stk. 3 holder væddemål på finansielle aktivers fremtidige værdi uden for loven, hvis de er finansielle instrumenter. Skattestyrelsens juridiske vejledning (J.A.2.4) siger, at et væddemål ikke er et derivat, når det udbydes som **puljevæddemål**, og at puljen må afgøres på ét instruments kursudvikling eller på flere instrumenters relative udvikling.

Derfor kører kurserne på en anden motor end resten af appen:

- Alle indsatser går i én pulje pr. marked. Ved lukning deler dem, der fik ret, puljen efter indsats.
- Huset tager 4 % af puljen (`POOL_RAKE` i `src/state/store.ts`) og har ingen position. Huset kan ikke tabe på en pulje.
- Kunden ser et gangetal (fx ×1,92): hvad 1 kr giver tilbage, hvis puljen lukkede nu. Det flytter sig med hver indsats og fastsættes først ved lukning.
- En indsats kan ikke sælges før lukning.
- Puljen lukker, før perioden, der måles på, begynder.

Krypto-begivenheder uden kurs, fx om ECB beslutter den digitale euro, eller om en dansk bank tilbyder bitcoin, er almindelige markeder med fast pris.

## Lovlig ramme (vores læsning, ikke et responsum)

| Status | Hvad | I demoen |
|---|---|---|
| Tilladt | Begivenheder, tal og målinger med fast pris. Spilleloven § 5, nr. 4: væddemål på »resultatet af en fremtidig begivenhed«. | De fleste markeder |
| Tilladt | Kurser på krypto, aktier og el som puljevæddemål (SKAT J.A.2.4). | 6 puljer |
| Afklar | Vejr, klima og inflation med fast pris. MiFID II bilag I, afsnit C, nr. 10 nævner derivater på klimavariable og officielle økonomiske statistikker. Danske Spil udbyder hvid jul, men det bør afklares med en advokat. | 9 markeder, listet i `AMBER` i `src/data/markets.ts` |
| Udeladt | Kurser med fast pris. Død, krig, terror, ulykker, sygdom og børn. Udfald, som én person kan styre. | Ingen |

Kilder:

- Skattestyrelsen, Den juridiske vejledning, J.A.2.4 Væddemål på den fremtidige værdi af finansielle aktiver.
- Finanstilsynet: permanent forbud mod binære optioner til detailkunder fra 2019.
- Spilleloven § 2, stk. 3 og § 5.
- MiFID II (direktiv 2014/65/EU), bilag I, afsnit C.

## Demo-flow (står også i panelet)

1. Åbn »Grønland i nytårstalen« på forsiden.
2. Tryk Køb JA og opret en konto: MitID, grænse, indbetaling. Køb så for 500 kr. Hold knappen nede.
3. Gå til Live og start talen. Den afspilles på 75 sekunder.
4. Når »Grønland« bliver sagt, vises afgørelsen.
5. Se træfsikkerheden under Profil.
6. Åbn en runde under »Fast rytme«, køb, og tryk »Spol til næste afgørelse« i panelet. Afgørelsen vises, og næste runde er åben.
7. Tryk »Simulér en uges handel« i panelet.

## Grafik

Appen har ingen fotos eller genererede billeder. Alt er tegnet i kode, så det er skarpt i alle størrelser og ligner resten af produktet:

- Piktogrammer pr. marked på kategoriens farve og rigtige flag, hvor et land er emnet: `Thumb` i `src/components/graphics.tsx`.
- Mærker under Profil: `Badge` samme sted.
- Logoet er tegnet om som SVG fra masterfilen `puls/brand/puls-logo.png`: `Logo` i `src/components/ui.tsx`. Ordmærket er Archivo i bredde 103 og vægt 600. Resten af appen bruger systemskriften (SF Pro på Apple-enheder, Inter ellers).
- App-ikon og favicon (`public/apple-touch-icon.png`, `public/favicon-32.png`) er renderet fra samme SVG som `AppIcon`.

Grafernes farver følger udfaldet, ikke placeringen, og er valideret for kontrast og farveblindhed mod den mørke baggrund: `SERIES` i `src/components/charts.tsx`. »Andet« er neutral grå.
