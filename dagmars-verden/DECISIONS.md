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
