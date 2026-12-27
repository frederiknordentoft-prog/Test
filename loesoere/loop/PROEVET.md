# Prøvet uden held

Det, der står her, prøves ikke igen.


## Runde 16 (rullet tilbage, blind A/B 0 mod 3)

- Prøvet, vægt: bogreolen falder hel ned over ham fra 54 grader, ligger på ham så længe den holder ham nede, og går først i stykker, når han skubber den af; støv og kameraryk ved landingen.
- Prøvet, animation: han går slap, når hofterne lander, og et slag mod en liggende kaster ham videre (stangen svinger benene rundt).
- Hvorfor det tabte: reolen. Som én hel klods med lidt støv gjorde den rummet mindre levende end brædder og bøger, der flyver og bliver liggende, og den skjulte ham helt i spillets kamera, så længe den lå der. Det var hele reolen, der blev liggende, som tabte; at den når gulvet, før den går i stykker, er ikke prøvet alene.
- Den slappe krop fik blandet svar og afgjorde intet: to dommere foretrak, at han bliver nede og skubbes hen ad gulvet, én foretrak, at kroppen bøjer og løfter benene ved slaget. Alle tre så, at han kom hurtigere op i den nye udgave, og ingen af dem så det som en fordel.

## Runde 18 (rullet tilbage, blind A/B 0 mod 3)

- Prøvet, animation: modstanderens slag drevet fra bagfoden med begge fødder på gulvet, bagfoden drejende på fodballen, hoften 40 cm frem i stedet for 50, kroppen lænet 13 grader i stedet for 25 og den strakte arm til at nå ham; den lille fik sine egne nøgleposer (`straight`), den store otte ticks sving, og han gik 45 grader ud i stedet for 35.
- Prøvet, balance: hårdere tunge slag med stang, brede ting og potte, mere ondt af skår og reol, hyldebræt til 2 slag, og ting flyttet tættere på kampen.
- Hvorfor det tabte: slaget. Oprejst og samlet lignede det mest en armbevægelse og føltes lettere. Dommerne kunne lide det gamle: hele kroppen går med, dybt udfald, overkroppen lænet ind, den frie arm svinger ud bagud og et synligt eftersving, så slaget har vægt og er let at aflæse, både i spillets kamera og fra siden.
- Balancen blev rullet tilbage sammen med slaget og er ikke afgjort: dommerne så kun stillbilleder og næsten ingen forskel (lidt større støvskyer ved hårde slag, andre faldpositurer, i enkelte ark længere kast, hvilket talte svagt for det nye).
- Balancen må derfor gerne prøves igen: den ligger som commit 5264bae (mærket `forsoeg-r18-balance`). Målt over flere frø gik stolens andel af tingenes stød hos `FASTEST` fra 55 til 29 % og stangens fra 7 til 26 %, og `RANDOM` kom fra 3,2 til 1,1 s efter `FISTS` pr. modstander (gentagne målinger svinger over 1 s).

## Runde 20 (rullet tilbage, blind A/B 0 mod 3)

- Prøvet, vægt: stolens optræk 22 ticks hårdt (før 16) og 14 let (før 10, sving 6 i stedet for 4) med nye nøglepositurer: han synker under den, den hænger lavt ved knæene og slæbes rundt langs gulvet, kroppen læner sig til den modsatte side, og fødderne skubbes i stedet for at løftes (også med slukkeren).
- Prøvet, animation: modstanderens bagfod bliver på gulvet gennem hans slag, og den forreste træder tilbage til en bred stilling.
- Hvorfor det tabte: stolen, på vægt og tempo. Det gamle optræk svinger den helt bagud og ud fra kroppen eller op over hovedet, så truslen er let at aflæse og slaget tungt; det nye samlede den foran eller tæt ved kroppen og så tøvende ud. Det gamle rammer også tidligere (let ca. tick 17 mod 22-26, hårdt 32 mod 40) og følger mere igennem, så det virker kontant.
- Ved det nye kunne dommerne lide det længere hold: lidt mere tilløb (én), og at stolen trukket tilbage varsler slaget tydeligere (én).
- Dommerne så kun stillbilleder. Modstanderens bagfod afgjorde intet (kun små forskelle i `modstander_slaar`) og må gerne prøves igen: commit 7ae59ca. Det hele ligger på mærket `forsoeg-r20-stol`.

## Runde 26 (fase 1, rullet tilbage, blind A/B 0 mod 3)

- Prøvet, animation: store og tunge ting (OVERHEAD, WIDE, SHIELD) løftet fra knæene: han stiller sig ud for tingen, bøjer sig, til begge hænder er på dens sider, og først derefter letter den, benene først (e2221bd); lagermandens kasteoptræk med hoften frem, hagen ned og tingen bagud på strakte arme, så hovedet går fri af den (60b6a9b).
- Hvorfor det tabte: løftet, på vægt og tempo. I dommernes billeder stod han mere oprejst og ens i det nye, hvor han i det gamle går tydeligt i knæ og får tingen med op (cementsæk i favnen, madrassen vipper med, han sætter sig ned om dækket). Trykluftflasken blev svunget højt og så let ud, hvor den før hang lavt og tung. Løft og kast var 5-20 ticks senere færdige (cementsækken ved T149-163 mod T129-143), så det virkede mindre kvikt. I kampen mod én sad modstanderen mere i knæ, hvor han før lå fladt og var let at aflæse.
- Ved det nye kunne dommerne lide bildækket: det vælter modstanderen omkuld, hvor han før blev stående med dækket om hovedet (alle tre). Én så også, at bordet over lagermandens hoved dækker mindre af ham.
- Kasteoptrækket afgjorde intet for sig og må gerne prøves igen. Fejlen, det rettede, står der stadig: i `folk_lagermand_kaster` er hovedet op til 12,5 cm inde i sofabordet.
- Dommerne så kun stillbilleder. Alle tests var grønne; `maal.json` var bedre for greb og krop, bortset fra trykluftflasken (inde i kroppen 13 ticks mod 3, men 4,0 cm mod 9,3) og madrassen (største ryk 58,4 mod 51,6 grader). Det hele ligger på mærket `forsoeg-r26-loeft`.

## Runde 34 (fase 1, rullet tilbage, blind A/B 0 mod 3)

- Prøvet, variation: træffet viser, hvad der ramte. Madrassen vælter ham vandret og langt, en sæk ovenfra sætter ham ned, bundne ben får ham til at falde som et træ; dun, splinter, skår, papir og jord i stedet for de samme blå dråber, og støv i tingens farve. Kun næver og hårde, smalle ting slår stadig sved af ham. En kastet ting tager 2,5 gange det, den flytter ham, et hurtigt slag 1,5, og jab og cross er svagere (f8343d1).
- Prøvet, læsbarhed: modstanderen stiller sig fri af spilleren og de andre i billedet, støv bag de to, stjerner 0,3 s efter slaget, små ting båret over skulderen, slag ovenfra 40 grader til siden, tydeligere flaskehals (a5df024).
- Hvorfor det tabte: træffet, på vægt og klarhed. Uden de blå dråber så man dårligere, hvor slaget landede og i hvilken retning, så bl.a. bildæk og rullebord virkede lettere. De ramte blev oftere grå, faldt i ét med gulvet og var sværere at skelne fra hinanden.
- Ved det gamle (beholdte) kunne dommerne lide de lyseblå dråber med støvpust, der viser slagets sted og retning, at modstanderne oftere beholder deres farve, og større støvskyer og flere stjerner i nogle kampe. To så stol og skraldespand vælte i `rum_kvittering`.
- Ved det nye kunne de lide de hvide splinter og stumper fra madras og cementsæk, der viser materialet og at tingene går i stykker, og at den grå krop med gul ring tydeligt viser, hvem der er ude. Det opvejede ikke de svagere træf.
- Placeringen i billedet (a5df024) afgjorde intet for sig og må gerne prøves igen, ligesom rettelserne af vasen gennem skinnebenet og armene, der sprang 84 grader i et tick.
- Dommerne så kun stillbilleder. Det hele ligger på mærket `forsoeg-r34-traef`.

## Runde 36 (fase 1, rullet tilbage, blind A/B 1 mod 2)

- Prøvet, læsbarhed: tingens forkant mødte hans bryst i stedet for at stå inde i ham, armene længere frem, spilleren mere til siden i billedet og 0,25-0,35 m tilbage efter et træf med en ting; ting i begge hænder holdt foran knæene, når han snubler (aeb3e83).
- Prøvet, animation: en mand kastes med hoften først, folder sig over grebet, drejer i luften med hoved, arme og ben trukket efter og rammer den anden med siden (e055858).
- Hvorfor det tabte: rummet og klarheden, snævert (to dommere sagde selv lille margin, den tredje, der valgte det nye, et snævert valg). Manden kastet i reolen blev en mørk klat, der var svær at læse; trillebøren flyttede sig mindre, færre ting fløj omkring (paraplyen blev hængende), og i `rum_kamp_tilfaeldig` nåede han ikke at ramme modstander nummer to. Dommerne siger ikke, hvilken af de to ændringer der gjorde det; reolen og paraplyen peger på kastet, trillebøren og nummer to på afstanden i kampen (mit skøn, ikke afprøvet hver for sig).
- Ved det gamle (beholdte) kunne dommerne lide, at man kan følge den kastede hele vejen ind i reolen, at rummet virker mere levende, og at den anden modstander også bliver ramt.
- Ved det nye kunne de lide, at de faldne ligger fladt og tungt, især efter kastet (det gamle ender halvt knælende), at modstanderne går tydeligere i gulvet, udfaldet efter slaget i `rum_kamp_en`, og at støvskyen ved cementsækken skjuler mindre.
- Det flade fald efter kastet talte for det nye. Det og rettelsen af tingen gennem underbenet må gerne prøves igen, hvis den kastede stadig kan ses i reolen.
- Dommerne så kun stillbilleder. Det hele ligger på mærket `forsoeg-r36-klump-kast`.

## Runde 38 (fase 1, rullet tilbage, blind A/B 1 mod 2)

- Prøvet, animation: en mand hives op med hoften før benene og armene, kastet har 12 ticks sving og 13 tilbage (før 9 og 16), og den kastedes hoved, arme og ben trækkes efter (08d9195); ingen led over livet drejer mere end 30 grader i et tick uden for sving, hænderne går lige efter løse ting, støttefoden glider ikke, manden hænger mere oprejst ved siden af den, der holder ham, og løvblæseren går ikke ind i maven (51da53e).
- Hvorfor det tabte: vægten og rummet, knebent (alle tre dommere sagde, at udgaverne ligger tæt). I `ting_tallerkener` slynger træffet i den gamle modstanderen længere bagud, så han lander udstrakt; i den nye synker han næsten sammen på stedet (alle tre). I `rum_kamp_en` vælter skraldespanden i den gamle og strør stumper ud, i den nye sker der næsten intet (to). Den ene så desuden en løsere kastet mand i det gamle, den anden en næsten sort mand i reolen i det nye. Dommerne siger ikke, hvilken af de to ændringer der gjorde det; tallerkenen og skraldespanden peger på armene og fødderne i 51da53e (mit skøn, ikke afprøvet hver for sig).
- Ved det nye kunne dommerne lide `rum_mand_i_reol`: manden rammer reolen med støvpuf og vrider sig rundt, hvor han før lå vandret og stift og så ud til at svæve (den tredje, som valgte det nye), og han var lettere at skelne fra baggrunden (den første, som ellers valgte det gamle; den anden så det modsatte).
- Hivet og kastet afgjorde intet for sig (`folk_lagermand_kaster` så ens ud for to dommere) og må gerne prøves igen. Det hele ligger på mærket `forsoeg-r38-kast`.
