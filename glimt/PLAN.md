# Glimt · plan

Et originalt puslespil i genren "før en flok i mål". Små lysvæsner (glimt) går af sig selv gennem mørke grotter.
Du giver enkelte glimt en evne, så nok af dem når portalen. Webapp til iPad (Safari, touch), virker også med mus og tastatur.
Intet navn, ingen figurer, baner, musik eller grafik fra Lemmings.

## Mål for kvalitet
- 60 fps på iPad (120 fps-interpolation på ProMotion), ingen hak ved gravning.
- Ser dyrt ud uden købte assets: lys fra hvert glimt, bloom, partikler, procedural sten- og krystaltekstur.
- Lydspor og effekter syntetiseres i browseren.
- Alle baner bevist løsbare af automatiske tests (gemte løsninger afspilles i en headless simulation).

## Kernemekanik
- Verbet: tryk på et glimt med en valgt evne. Resten sker af sig selv.
- 8 evner: Klatrer, Svæver, Springer, Stopper, Bygger, Borer, Skråborer, Graver.
  - Klatrer og Svæver er permanente og kan kombineres.
  - Springer er ny i forhold til genren: et langt hop over kløfter.
  - En Stopper kan få en handlingsevne (fx Graver) og bliver dermed frigivet. Så kan alle reddes.
- Fald over en grænse slukker glimtet. Lava, vand og kanten af banen gør det samme.
- Stjerner: 1 = mål nået, 2 = højere mål, 3 = alle reddet.

## Signaturfunktion: spol tilbage
- Simulationen er deterministisk (fast 30 Hz-takt, ingen tilfældighed i logikken).
- Øjebliksbilleder hvert sekund + log over terrænændringer → hold knappen nede og spol glidende tilbage.
- Det fjerner genrens største irritation: at starte hele banen forfra for én fejl.
- Samme determinisme giver løsningstests gratis.

## Teknik
- Vite + TypeScript, ingen runtime-afhængigheder. Ingen React: spillet er én canvas og en lille DOM-HUD; React ville kun koste.
- `sim/`: ren TypeScript uden DOM. Terræn er en pixelmaske (Uint8Array: luft, jord, stål, mursten).
  Baner beskrives som former (polygoner, ellipser, rektangler med støjkanter), rasteriseres ved load.
- `render/`: rå WebGL2.
  1. Baggrund: shader med parallakse-lag, tåge og svævende støv.
  2. Terræn: maske som tekstur (opdateres med `texSubImage2D` på det beskidte område), procedural albedo bagt én gang pr. bane,
     normaler og indre skygge udledt af masken, kantlys på overflader.
  3. Lys-buffer i lav opløsning: hvert glimt, portaler og krystaller tegner additivt lys, som terrænet læser.
  4. Glimt som sprites fra et atlas tegnet med Canvas2D ved opstart (procedural figur, alle animationer).
  5. Partikler (pool på 4000, instanced).
  6. Efterbehandling: bloom (dual-filter), tonemapping, vignet, let kromatisk aberration ved tilbagespoling.
  - Dynamisk opløsning: render-skala sænkes automatisk, hvis frametiden stiger.
- `audio/`: WebAudio-synth. Generativ ambient-musik i pentatonisk skala, der reagerer på aktivitet.
  Bygger-mursten spiller stigende toner. Reddede glimt giver stigende klokketoner i serie.
- `ui/`: DOM-overlay. Titelskærm med spillet kørende bag ved, baneoversigt med stjerner, banekort, resultatskærm, indstillinger.
- Gemmer fremskridt i localStorage (med try/catch, spillet virker uden).

## Touch-design (iPad)
- Tryk og hold på et glimt: nærmeste gyldige glimt markeres. Træk for at skifte, slip for at tildele.
- Stor træfradius. Der foretrækkes glimt, som evnen faktisk kan bruges på.
- To fingre: zoom og panorér. Pause og tildel er altid muligt.
- Evnelinje i bunden med 8 store knapper og antal. Pause, 3× fart, spol tilbage (hold), genstart.
- `touch-action: none`, ingen tekstmarkering, safe-area-insets.

## Baner (12, i tre verdener)
Lær → test → drej → kombinér.
- Grotten: Borer · Graver · Bygger · Stopper · Klatrer · Svæver.
- Krystalhallerne: Springer · Skråborer · Stopper+Bygger · stålvægge.
- Dybet (lava): Svæver+Bygger · finale med alle evner.

## Verifikation
- Vitest: terrænrasterisering, determinisme (samme input → samme hash), spol tilbage = samme tilstand som frisk kørsel,
  hver bane løses af sin gemte løsning, og ingen bane løses uden input.
- Playwright: iPad-viewport med touch, screenshots af titel, spil og resultat, ingen konsolfejl, frametid målt.

## Levering
- Publiceres som Claude-artefakt (link, der åbner på iPad). Koden committes til `glimt/` på arbejdsbranchen.
