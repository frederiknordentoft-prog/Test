# Beslutninger

| Valg | Hvorfor |
|---|---|
| Rå WebGL2 i stedet for PixiJS | Næsten alt på skærmen kræver egne shaders. Et tyndt lag på 200 linjer giver fuld kontrol og en brøkdel af indlæsningen |
| Egen simulation i stedet for Rapier | Væsnet er en controller, ikke en ragdoll. Der er ingen stive legemer at simulere, og resultatet er stadig deterministisk |
| 50 linjer IndexedDB i stedet for Dexie | To tabeller og ingen forespørgsler |
| Håndskrevet service worker | Én liste filer, cache først. Opdatering slår igennem ved næste start, aldrig midt i et spil |
| Kropsbro | Et væsen er støttet, når tyngdepunktet ligger mellem to kontaktpunkter. En lang krop kan altså måles og tegnes som bro. Det gør ternene til den bedste løsning |
| Ternnet i verdenen, når arket er åbent | Ellers er målet usynligt, og matematikken bliver aldrig opdaget |
| Farvekilden i accentfarve | Siden mangler ellers et synligt mål |
| Gamle væsner bor på siden | Bygger op til finalen og belønner at tegne flere |
| Blyant i hjørnet åbner arket | "Hold på væsnet i 0,5 sek." findes ingen af sig selv |
| Rigtige tegninger og testnoter er i `.gitignore` | Repoet er offentligt |
| Side 4 har en lodret væg på 4,5 tern | Ellers løste én lav slange side 2, 3 og 4 i første forsøg |
| Væsnet opløses til blæk og løber op på arket, når det skal tegnes om | Ellers står det og kigger frem bag papiret |
| Viskeren holder mindst 3 tern afstand til væsnet | To lyse papirfigurer oven i hinanden kan ikke læses |
| Fingerstregen er tyndere end pennen ved fuldt tryk | Knurhår og ører flød sammen |
| Rig-testens grænse er planens 150/250 ms, ikke vores egne 60 ms | 60 lå midt i målestøjen på en delt maskine |
| Manifestet har intet `id` | Det blev opløst til domænets rod, som deles med andre apps |
| Stammen på side 6 kræver 42 i vægt, ikke planens 40 | To almindelige væsner i blæk er nok sammen, og grafit alene klarer højst 60 % af tegningerne |
| Grafit skal veje mere for at stå på bunden af søen (fodfæste 5,5) | Ellers løste ét tungt væsen både side 5 og 6 |
| Stammen kan stadig trykkes ned ved et senere besøg, hvis siden blev løst med vinger eller rav | Ellers kan de andre løsninger ikke prøves |
| Tilbagevendepunkter også bag forhindringen | Et væsen, der tegnes om på en farvet side, skal ikke forfra |
| Det førte væsen står stille, mens arket er åbent | Ellers driver eller synker det, mens man tegner |
| Et hop larmer lige så meget som at gå, også bagefter | Ellers var hop hen over den sovende både hurtigere og stillere end at liste |
| Fra side 6 skifter man væsen ved at trykke på det. De andre er fladere og blegere | Man skal kunne se, hvem man fører |
| Farvekilden er også koral i skoven | Ét fast signal for "her". Rav ville ligne harpiksen |
| Viskeren går mod højre efter side 4 | Mod skoven, ikke væk fra den |
| Papirkuglen ved arket sletter hele tegningen og kan fortrydes | Et barn skal kunne begynde forfra uden viskelæder |
| Navnet på omslaget er først færdigt, når man rører OK-lappen | Før gik bogen videre af sig selv efter 2,6 sekunder, også midt i navnet |
| Versionslinje på bordet, som også siger til, når en nyere er hentet | Ellers kan man ikke se, om opdateringen er slået igennem. Nummeret er første tal i `package.json` og tælles op ved hver udgivelse |
| Et lem rammes én gang hos alle på side 12, første gang de løber igennem | Ellers løb de fleste hele vejen uden at opleve sidens idé. Derefter er den sikker, der bliver ved med at løbe |
| Hånden tager aldrig den del, øjnene sidder på | Et væsen uden hoved er uhyggeligt. I stedet bliver det til blæk og løber helt tilbage |
| Det, der tegnes under jagten, gemmes som et nyt væsen | Originalen i bogen må aldrig miste streger |
| Side 12 er 152 tern lang, ikke 100, og slipper alle igennem | 100 tern er kun 20 sekunder for en kat. Siden er en oplevelse, ikke en prøve |
| Vandet på side 10 bliver tungere nedad | Ellers løste blæk med en enkelt streg glød tre sider i træk |
| Side 10 kan ikke løses med ét blæk | Her skal man blande eller være to. Et lille lys driver forbi den sky, når man sidder fast, og viser hvorfor |
| Et væsen uden glød kan krydse side 9 sammen med ildfluerne | Siden skal kunne løses af den, der ikke har opdaget det nye blæk |
| Natten er næsten grå, til farven kommer | Blå til lidt lysere blå var ingen belønning |
| Lyde hentes pr. kapitel | Alt på én gang fyldte 108 MB i hukommelsen |
| Finalen og den frie side er samme side | Landet, der farves, er det, man bagefter bor i. Der er ingen menu og intet at vælge |
| Er siden lukket, før ansigtet er begyndt, begynder den forfra. Er der tegnet på det, åbner den oppe på hånden | Kladden så tabt ud, når hele vejen skulle gås igen for at se den |
| Opvågningen kommer igen, til den er set til ende | En tablet, der smider spillet ud af hukommelsen, må ikke tage bogens bedste øjeblik |
| De ni første kommer én ad gangen, og ingen overhaler | Ellers var det, hele bogen sparer op til, en klump på to sekunder |
| Trappen venter ikke på dem, der kun kommer for at se på | Med 80 stod alt ellers stille i syv sekunder |
| Hånden løfter ikke, mens arket er åbent, og sænkes igen, hvis ingen står på den | Ellers sad man fast for altid |
| Melodien spilles til ende, også når bogen lukker imens | Det er første gang, den kommer hjem |
| Ansigtet er gemt, før øjnene åbner | Intet af det, der sker bagefter, kan gå tabt |
| Højst 40 kommer tæt på, resten står mindre og længere inde | Flere kan hverken ses eller tegnes i tide |
| Få væsner giver en lav trappe, og hånden rækker længere ned | Ingen skal mangle noget, fordi de har tegnet lidt |
| De andres skridt og kald laves af lydmotoren, ikke af væsnerne selv | Kun så kan de gå fra hver sin takt til en fælles |
| Viskeren farves af timens lys som alt andet | Hvid om natten lignede den noget, der var klistret på |
| Er alt, hvad der er tegnet, to ringe, er de øjnene, ikke hovedet | Ellers blinkede kun pupillerne |
