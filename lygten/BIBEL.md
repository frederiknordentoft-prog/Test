# Sif og lygten — bibel

En bog-app til iPad for en pige, der er ved at lære at læse og er for stor til babybøger. Seks uhyggelige historier. Hver side: et billede i blyant og 3–5 korte linjer. Når hun har læst siden og trykker, **sker det, hun lige har læst**: farven løber ud i billedet, og handlingen spiller. Teksten er årsagen, billedet er virkningen.

## Verden
- **Det Grå** æder farver. Hvor det har været, er alt gråt, og dér bor monstre og dæmoner. De tager dyr.
- **Lygten** har Sif fundet. Dens lys giver farven tilbage. Den er ikke en tryllestav, den løser ikke alt: Sif skal tænke, turde og handle.
- Ingen voksne kommer og hjælper. Ingen dør. Ingen blod. Men det ER uhyggeligt: noget ånder, noget følger efter, noget bruger en andens stemme.

## Sif
Omkring ti år. Kort sort pjusket hår, lang rød halsdug, mørk frakke, store støvler, lygte i hånden. Siger lidt. Tør. Bliver bange og går alligevel. Siger ting som "Slip den kat." og "Det var alt?". Aldrig pjattet, aldrig belærende. Hun vinder ved at lægge mærke til noget.
**Nat** er en sort kat med gule øjne. Sif finder den i historie 1. Derefter går den med i alle historier. Nat siger aldrig noget. Nat synes, det hele er lidt under dens værdighed.

## Historierne
1. **Det sorte træ** (LIX 4). Skov i skumring, røde og kobberfarvede blade når farven kommer. Et gammelt dødt træ, der er vågent: dæmonen **Rod**, med øjne dybt i stammen og rødder som fingre. Den holder en kat i sine rødder. Sif lægger mærke til, at Rod ikke kan nå lygtens lys / at rødderne trækker sig, når lyset rammer. Hun redder katten og kalder den Nat.
2. **Nede i hullet** (LIX 4). Fem hvide kaniner er væk. Et hul i jorden, gange, krystaller og svampe, der lyser blåt og grønt. Monstret **Muld**: kæmpe, blind, med lange hænder og store ører. Den HØRER alt. Vending: her må lyset gerne være tændt, men der må ikke være en lyd. Sif tager støvlerne af. Til sidst bruger hun lyden imod den.
3. **Stemmen i mosen** (LIX 4). Tåge, siv, sort vand, lygtemænd. En ræveunge er væk. Noget i mosen, **Slam**, kan lave alle stemmer. Den siger "Kom her, Sif" med Sifs egen stemme, og den siger "miav". Men Nat siger aldrig miav. Sådan gennemskuer Sif den.
4. **Spejlet på loftet** (LIX 5). Et tomt gult hus, et loft med måneskin, støv, gamle ure, et stort spejl. Tre killinger er væk, men man kan høre dem. Dæmonen **Skab** bor i spejlet og kan kun ses i det. I spejlet står den bag hende. Sif vinder ved at vende spejlet mod et andet spejl / mod sig selv.
5. **Fyret** (LIX 6). Storm, hav, et fyr der er gået ud. En sælunge på et skær. **Dyb** kommer op fra havet, mange arme, ét kæmpe øje, og den slukker alt lys. Sif må gå op ad hele trappen og bruge sin egen lygte til at tænde fyret, selv om hun så står i mørke.
6. **Kongen af Det Grå** (LIX 7). Bjerget, slottet, hvor al farve er låst inde. Alle de dyr, Sif har reddet, kommer. Kongen er kæmpestor og har en krone. Han har aldrig været andet end en skygge: bag ham, ved et lillebitte lys, sidder noget meget lille og bange og kaster den. Sif går hen til det lille i stedet for at slås med det store. Sidste side åbner for mere.

## Sådan skal det skrives
- LIX er et krav, ikke en retning. `node tools/lix.mjs <fil>` afgør det. LIX 4 = cirka 4 ord pr. sætning og **ingen** ord over 6 bogstaver (bøjningen tæller med: "rødderne" er 8).
- **En linje = en sætning** (eller en kort replik med hvem der siger den). Højst 46 tegn. 3–5 linjer pr. side. 11 sider i historie 1–3, 12 sider i 4–6.
- Korte sætninger må ikke lyde som en fibel. Varier: to ord, så seks. Spørg. Gentag med vilje. Stop midt i noget farligt ved sidens slutning, så hun SKAL vende.
- Brug især lydrette og hyppige ord. Undgå ord med svære stumme bogstaver, hvor et lettere ord er lige så godt. Højst 1–2 nye, lidt sværere ord pr. side, og gentag dem senere.
- Rigtigt, mundret dansk, som en god børnebogsforfatter skriver det. Nutid. Ingen oversat-engelsk. Ingen udråbstegn i fortællerens stemme, kun i råb. Replikker med tankestreg: "– Slip den, siger Sif."
- Ingen moral, ingen ros, ingen "husk at være modig". Ingen diminutiver ("lille bitte sød"). Hun er ikke en baby.
- Siden skal have ét tydeligt øjeblik, der kan SKE i billedet, når hun har læst.
- Billedet må ikke afsløre teksten på forhånd. Skriv, hvad der ses FØR (blyant, ventende), og hvad der SKER bagefter.

## Filformat `data/historier/N.json`
```json
{ "nr": 1, "titel": "Det sorte træ", "lix": 4, "dyr": "en sort kat", "monster": "Rod",
  "bagside": "To korte sætninger, der giver lyst til at læse den. Samme LIX.",
  "sider": [
    { "linjer": ["Sif går ind i den grå skov.", "..."],
      "sted": "a1",
      "foer": "Hvad ses i billedet, før hun har læst",
      "sker": "Hvad der sker i billedet, når hun har læst (2-4 sekunder, én klar handling)" } ] }
```
`sted`: bogstavet er et sammenhængende landskab, tallet er stationen i det. Sif går fra station til station. Højst 3 landskaber pr. historie (a, b, c), og nyt landskab betyder, at man vender et blad.
