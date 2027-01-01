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
