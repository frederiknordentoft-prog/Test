# Agnes Verden 2 – plan

iPad-app til én bestemt pige, der er blevet for stor til version 1. Installeres fra Safari og virker offline.
Ingen reklamer, ingen køb, ingen dataindsamling, ingen links ud.

## Hvad var galt med version 1

1. **For let.** Puslespil med 2–6 brikker, 3–4 trin i alt, og alle begyndte på det letteste.
2. **For få udgaver.** Påklædning havde tre slags vejr. Efter to besøg havde hun set alt.
3. **Kulisserne var døde.** Kun tingene i opgaven svarede.
4. **Intet nyt at glæde sig til** ud over en blomst.

## De fire svar

1. **Otte trin i hvert spil.** Hun begynder på trin 3. Indtil sin første fejl stiger hun ét trin for hver fejlfri opgave (`learn()` i `store.ts`), så hun er på sit rigtige niveau i løbet af ét spil. Derefter to fejlfri i træk. Mange fejl giver et trin ned. Voksne kan flytte trinnet i panelet.
2. **Opgavetyper, ikke kun flere ting.** Hvert spil har mindst fire forskellige slags opgaver, som blandes. `nyt()` husker på tværs af besøg, hvad der er brugt, så intet kommer igen for tidligt.
3. **Alt kan trykkes på.** `src/liv.ts`: træer, buske, skyer, vinduer, ure, musehuller … hver ting har 3–6 svar, aldrig det samme to gange i træk, og et sjældent.
4. **Køkkenet, gaver og hemmeligheder.** Efter hvert spil pakker hun en gave ud, som åbner noget nyt et sted (`src/gaver/`). Overalt er der hemmeligheder (`src/hemmeligheder/`), der samles i en bog.

## Designregler

| Regel | Hvorfor |
|---|---|
| Mål mindst 1,8 cm inkl. slør; opgavens ting helst 2,5 cm og op | Små hænder |
| Alt, der kan trækkes, kan også løses med tryk på ting og så på mål | Træk er svært |
| Forkert giver en rolig lyd og en grund, aldrig kryds eller rødt | Hun skal turde prøve |
| Sværere betyder, at hun skal **tænke** mere (huske, sammenligne, to ting på én gang, rækkefølge, udelukke), ikke at tingene bliver mindre eller flere | "For let" løses ikke med travlhed |
| Alt siges højt på dansk. Et tryk på Agnes gentager opgaven | Hun kan ikke læse |
| Hygge har intet rigtigt eller forkert (køkkenet, mal, frit spil) | Leg er ikke en prøve |
| Kulisser taler ikke, mens en opgave bliver sagt, og tager aldrig et tryk fra opgaven | Opgaven skal kunne høres |
| Hver ting hun selv laver, bliver til noget (tegningen går rundt, toget kører, kagen spises) | Slutningen er det sjove |

## Trinene (fælles målestok)

1–2 hjælp til den, der kører fast · 3 begyndelse: som det sværeste i version 1 · 4–5 to ting på én gang · 6 huske eller planlægge · 7–8 skal kunne drille en kvik femårig.

## Stederne

### Køkkenet (nyt, hovedattraktion) – hygge, intet rigtigt eller forkert
Alt på ét billede: gæster bag disken (øverst), køkkenbord (nederst). Tag en ingrediens → læg den på **skærebrættet** og hak → på **panden** (rå, gylden, brun, brændt; vend den) eller i **gryden** (suppe af op til fire ting, farven blandes) eller **blenderen** → **drys og sovs** (ketchup, honning, chokolade, krymmel, slim, chili) → stabl på tallerkenen eller giv det direkte ved at trække det til en mund. Man må springe alt over og give en rå fisk.
**Gæster:** fra start et lidt ulækkert **monster**, en **prinsesse** og en **enhjørning**. Flere ringer på døren: drage, trold, robot, snemand, pirat, bedstemor, Agnes selv. Tryk på en gæst eller stol for at bytte.
**Smag** udregnes af madens egenskaber (slags, udskåret, stegt/kogt, sovs), så hver kombination giver mening:
monstret elsker ostetæer, orme, brændt, slim, løg, fiskehoveder, og synes kage er bvadr. Prinsessen elsker jordbær, kage, fine små stykker, chokolade, og synes løg, orme og brændt er bræk. Enhjørningen elsker gulerod, æble, krymmel, græs, regnbuesuppe, og synes pølse og fisk er ad.
**Reaktioner:** elsker ("Tak, Agnes! Lækkert!", hjerteøjne, dans) · kan lide · mærkeligt men okay · **bræk** ("Bvadr! Det er ulækkert!", grøn i hovedet, spytter ud, og monstret snupper det i luften) · særlige: chili = ild ud af munden, løg = tårer, citron = sur mund, sodavand = bøvs, bønner = prut, popcorn på panden springer, slim strækker sig, regnbuemad = regnbueman.
**Ae:** før fingeren frem og tilbage over en gæst: spinder, fniser, kælelyde, hjerter, til sidst helt salig. Prik på maven, næsen, hornet giver hver sit.
**Ønsker:** en gang imellem en tankeboble ("Mon jeg må få en stegt gulerod?"). Opfyldes det, bliver der fest. Gør det ikke, sker der ingenting.

### Puslespil – rumforståelse, udholdenhed
Trin 1: 4 brikker, 2: 6, 3: 9, 4: 12, 5: 16, 6: 20, 7: 24, 8: 30. Brikkerne ligger i en bunke/skuffe og kommer frem lidt ad gangen, så skærmen aldrig drukner. Skyggebilledet bliver svagere, fra trin 5 kan det kun ses ved at holde på billedet. Mindst 16 motiver, der **bliver levende**, når billedet er samlet, og kan trykkes på. Fra trin 4 veksles med andre slags: et billede i strimler, der er byttet om; en brik, der er drejet; et levende puslespil, hvor motivet bevæger sig i brikkerne; find den manglende brik blandt fire, der ligner.

### Klæd på – ord, logik, hukommelse, rolleleg
Mindst 14 anledninger: regn, sne, sol, blæst, seng, fødselsdag, svømning, brandmand, astronaut, ballet, ridder, læge, pirat, cirkus, fisketur … Man klæder ikke kun Agnes på, men også monstret, bamsen og enhjørningen. Opgavetyper: vælg det, der passer · det, der *ikke* passer · farver og mønstre ("den stribede trøje og de røde sko") · rækkefølge (strømper før sko, undertøj før bukser) · husk det, Agnes sagde, når skabet åbner · find makkeren til vanten · klæd ud som billedet · frit karneval. Bagefter går hun **ud i vejret/scenen**, og der kan leges: hop i vandpytter, kast sneboldt, sluk ilden, svæv i rummet.

### Farver – bliver til farveblanding (monstrene får mad i køkkenet i stedet)
Troldmandens værksted: hæld farver i en gryde, og bland den farve, kunden vil have. Trin 3: to farver til en ny; 4–5: lys/mørk med hvidt og sort, tre dele (to blå og en gul); 6: gæt hvilken der mangler; 7–8: hukommelse, tre farver, mønster af farver i lag. Farven **bruges** bagefter: hus males, kamæleon skifter farve, drage får pletter, eliksirer giver figuren en sjov virkning (kæmpe, lille, svæver, usynlig).

### Bjørnene – størrelse, sammenligning, to egenskaber
Op til fem bjørne og fem størrelser. Opgavetyper: skål/seng/hue efter størrelse · to egenskaber ("den store blå") · stil op fra mindst til størst · vippe: hvem er tungest · stabl et tårn · hvem har taget min grød (udelukkelse) · mellemst · mønster stor-lille-lille.

### Kagen – tal, mængde, opskrift
Tal 1–10. Opgavetyper: sæt n lys · tæl prikkerne og vælg tallet · én mere/én mindre · opskrift (3 jordbær, 2 kirsebær) · del lige mellem gæsterne · hvor mange mangler · tal i rækkefølge · to kager: hvor er der flest · læg sammen med pynt (7–8). Bagefter pustes, skæres og spises kagen.

### Toget – former, mønstre, logik
Flere former (oval, rektangel, femkant, halvcirkel, kryds, dråbe) og drejninger. Opgavetyper: form i hul · farve og form · mønster (rød-blå-rød-?) · byg vognen af former · tre egenskaber · hvem skal af hvor (passagerer og stationer) · spor: læg skinner, så toget når frem. Bagefter **køreturen**: tunnel, bro, hop, fløjte, dyr der stiger på.

### Bondegården – lytte, ordforråd, hukommelse
Gemte dyr, unger og mødre, ordene bag, i, oven på, under, ved siden af. Opgavetyper: hvem siger det · find det dyr, der gemmer sig bag … · to beskeder på én gang · hvem mangler nu · lydrækker der skal huskes · gåder ("jeg har lyserød snude og elsker mudder") · mor og unge · aftenrunde hvor alle skal i seng det rigtige sted.

### Musik – gehør, rytme, hukommelse
Flere instrumenter (xylofon, klaver, trommer, dyrekor, glas). Opgavetyper: eko (gentag 2–6 toner) · følg sangen (mange kendte børnesange uden ophavsret) · hvilken er højest/dybest · find den, der spiller · rytme på tromme · slut sangen færdig. Og et band, der altid kan sættes i gang, og en optager, der husker hendes egen melodi.

### Tegn og mal – kreativitet
Mange flere motiver, spejltegning (mandala), prik til prik, magiske pensler (regnbue, glimmer, blomster, dyrespor), stempler, og **tegningen bliver levende**: den hopper ned fra papiret, danser og går bagefter rundt i verdenen.

### Verdenen (hub) – udforskning
Panorama på fem skærme med to steder på hver: skov, eng, legeplads, sø og bakke, og nattehimmel efter klokken. Et træk bladrer én skærm, og verdenen falder altid til ro på en hel skærm. **Tre lag, der kan kendes på et øjeblik:** *spil* står forrest på en lys, rund plads med guldkant, som intet andet har, og med åben eng omkring · *sjove ting* er mindre og roligere, uden plads, i små grupper bagved · *kulisse* er dæmpet, uden ansigter og uden bevægelse, der lokker. Hellere for lidt end for meget: nye ting skifter plads med dagen i stedet for at stå ved siden af. Alt svarer. Ting, der ændrer sig fra dag til dag. Bogen med hemmeligheder viser fundne og skygger af ufundne, og et tryk på en skygge giver et hint om, hvor man skal lede.

## Teknik

- TypeScript + Canvas 2D + Vite, nul runtime-afhængigheder. Al grafik og alle effektlyde laves i kode.
- `src/engine` scene, lyd, partikler · `src/scenes/game.ts` rammen om alle spil · `src/liv.ts` levende kulisser · `src/gaver.ts`, `src/hemmeligheder.ts` samler filerne i mapperne af samme navn · `src/nav.ts` veje mellem scener.
- Tale: `voice/lines/<sted>.json`. Forstavelsen `@monster ` giver figurens tonehøjde. Røst-v3, lavet på forhånd og kontrolleret med talegenkendelse.
- Test: `tests/play.mjs` spiller alt igennem med rigtige berøringer på alle trin, trykker på hver levende ting, tumler, måler trykmål og hukommelse.
