# PULS 2

Klikbar demo af et dansk prediction market på en væddemålslicens. Priser, handler og kunder er simulerede.

```
npm install
npm run dev        # udvikling
npm test           # motor, butik og serier
npm run build && npm run preview
npm run e2e        # hele flowet i en browser, med tilgængelighedstjek (kræver global Playwright)
```

## Kode

| Fil | Ansvar |
|---|---|
| `src/engine.ts` | LS-LMSR og puljer. Rene funktioner, bøger ændres aldrig |
| `src/store.ts` | Al tilstand: markeder, kuponer, konto, kombi, afgørelse |
| `src/sim.ts` | Publikum, tid og nytårstalen |
| `src/markets.ts`, `src/series.ts` | Spørgsmål, regler og kilder |
| `src/chart.tsx` | Grafen. Tegner selv fra butikken, 60 gange i sekundet |
| `src/screens/`, `src/ui.tsx` | Skærme og de få dele, de deler |
| `src/desk.tsx` | Husets side: omsætning, margin, afgift og licens |

Prisen er sandsynligheden plus α gange markedets entropi. Marginen er derfor ens på alle udfald i et marked og størst, når det er mest usikkert.

## Demo på tre minutter

1. Tryk JA på det øverste kort. Opret konto: kunden skriver selv sin grænse.
2. Skub for at købe. Kvitteringen viser samme køb som kontrakt og som væddemål.
3. Åbn markedet, vælg Live på grafen, og se pengene gå ind og ud.
4. Køb Dagens kombi. Sammenlign marginen på husets side.
5. Live: kør talen. Ord bliver afgjort og udbetalt, når de falder.
6. Simulér en uge.

## Fra demo til licens

Kravene står i bekendtgørelse nr. 684 af 11. juni 2025 om online væddemål. Mangler helt: særskilt konto til kundernes penge (§ 11), overvågning af spilleadfærd (§ 16), SAFE-datalager (§ 26) og certificering (§ 28). MitID (§ 7) og ROFUS (§ 19) er kun simuleret.

Vejr, klima og inflation til fast pris skal afklares juridisk først. De er mærket `clarify` i data.
