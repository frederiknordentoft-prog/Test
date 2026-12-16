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

- LS-LMSR i `src/engine/lslmsr.ts`. α = 0,04 / (n · ln n) giver 4 % margin, når alle udfald er lige sandsynlige.
- Huset starter hvert marked med q₀ = 50.000–200.000 pr. udfald. Det maksimale tab på et nyt marked er 4 % af q₀.
- Loft: 1.000 kr pr. handel og 5.000 kr pr. kunde pr. marked.
- Cash-out sælger til sandsynlighed, ikke til pris. Spreadet er lig marginen, så en kunde ikke slipper for den ved at købe og straks sælge.
- Ren LS-LMSR har lavere margin ved skæve priser. På dette katalog lander margin af omsætning på cirka 3 %, ikke 4 %.

## Demo-flow (står også i panelet)

1. Åbn »Grønland i nytårstalen« på forsiden.
2. Køb JA for 500 kr. Hold knappen nede.
3. Gå til Live og start talen. Den afspilles på 75 sekunder.
4. Når »Grønland« bliver sagt, vises afgørelsen.
5. Se træfsikkerheden under Profil.
6. Tryk »Simulér en uges handel« i panelet.

## Billeder

Ligger i `public/img/` som WebP med samme navne som i billedbriefen. Markedsbilleder hedder det samme som markedets id. Alle `tale-*`-markeder bruger `tale-ord`. Ikonerne er `public/favicon-32.png` og `public/apple-touch-icon.png`.

De nuværende filer er skåret ud af ChatGPT-oversigtsarkene og er kun 180–260 px brede. Når de fulde opløsninger kommer, gemmes de under de samme navne. Koden skal ikke ændres. Masterlogoet ligger i `puls/brand/puls-logo.png`. I appen er det tegnet om som SVG i `Logo` i `src/components/ui.tsx`, i masterfilens egne koordinater, så det er skarpt i alle størrelser. Ordmærket er Archivo i bredde 103 og vægt 600.
