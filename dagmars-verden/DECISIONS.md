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
