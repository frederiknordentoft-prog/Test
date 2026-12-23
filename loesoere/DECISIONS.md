# Beslutninger

Én linje pr. valg: hvad og hvorfor.

## Miljø
- Projektet ligger i `loesoere/`, fordi repoet i forvejen rummer andre projekter. Alle stier i planen regnes herfra.
- Bygget på Linux uden grafikkort. Ark optages i et rigtigt vindue med softwaregrafik (lavapipe). 60 fps og `SPIL.bat` på Frederiks maskine er derfor ikke bevist her.
- Intet pushes til fjern-repo (planens afsnit 14).
- Arkenes kamera er spillets vinkel (52°, 14 m), men med smallere linse, så panelet kan se kroppen.

## Krop
- Egen `LimbIK` i stedet for `TwoBoneIK3D`: hænderne skal beregnes i samme tick som træffet, ikke i den tegnede positur.
- Fødder, der står, er låst til gulvet og flyttes i skridt. Kun sådan bliver fodglid 0 i målingen.
- Led i overkroppen drejer højst 42° pr. tick uden for et sving (rul: 55°). Det fjerner ryk ved skift mellem klip.
- Fra første kontakt til slip er det hænderne, der bestemmer: positur → arme (med loft over drejning) → tingen lægges i håndfladerne → anden hånd rettes til. Tingen har ingen egen bane. `greb_cm` i `tools/maal` viser største afstand.
- En fastgjort ting kan ikke flytte sig, så dér går kroppen til den: afstand, knæ og ryg indstilles hvert tick efter, hvor langt armene mangler. Ved løsrivning trækker kroppen først på strakte arme; armene bøjes to ticks senere.
- Ved samling op flytter tingen sig først, når hånden er der, dog senest efter 8 ticks, for grebet må højst tage 15. Rækker armene ikke, kommer tingen det sidste stykke (op til ca. 30 cm på 2 ticks).
- Mellem to ticks tegnes tingen langs korden, mens armen drejer i en bue. Hænderne låses derfor igen, når billedet tegnes.
- Arkene viste tingen ét tick foran kroppen, op til 1 m i det hurtigste sving. Optageren tegner nu begge fra samme tick, så ark fra før denne rettelse overdriver afstanden.
- Modstanderens balancegrænse er løsere under hans eget slag. Ellers læser tilføjelsen hans udfald som et fald.

## Kamp
- `long_light` bruger sin egen nøglepose, `long_quick`, fordi `Sword_Attack` går lodret og forsvinder i kameravinklen.
- Lige før et let slag slår til, bliver det til et hårdt, hvis knappen holdes i ca. 9 ticks.
- `SPRAY` erstatter det hårde slag, mens knappen holdes.
- En kastet ting afleverer hele sit stød ved første rigtige kontakt med en krop (masse × hastighedsændring) og springer 10 % tilbage. Overladt til fysikken bruges stødet på en underarm her og et lår dér over seks ticks, og resultatet bliver tilfældigt.
- Strejf på under 12 % af stødet tæller ikke som træf.
- Slag flytter kroppen 1,25 til 1,8 gange hårdere end fysikken siger. Tærsklerne regnes på det rigtige stød.
- Modstanderens egne angreb hedder `foe_jab` og `foe_swing`.

- Ting og spark kan ramme en, der ligger ned. Før var det bedste slag en gave til ham: han lå i sikkerhed i 3 sekunder, og næver var hurtigere end alt inventar (7 s mod 25 s pr. modstander).
- Et træf under 40 N·s afbryder ikke et slag, han er i gang med. Næver bytter slag; en ting i hænderne afgør det.
- Et slag, der får ham til at snuble, sender ham også baglæns (0,045 m/s pr. N·s). Ellers når han aldrig møblerne bag sig.
- En kastet ting kan ikke gribes i de første 24 ticks. Ellers snuppes den ud af sit eget træf.
- Et slag, der er for stort til ét led, fordeles på hele kroppen. Ellers nåede hoften 37 m/s.
- En tung ting rammer der, hvor den når ud i nøgleposen: angriberen går så tæt på, at den ligger mod kroppen, og følger ham, hvis han flytter sig undervejs. Rækkevidden i tabellen er kun et loft, for slukkeren er 60 cm kortere end stangen med samme angreb.
- Skridtet ind i et slag må være 3,5 cm pr. tick (mindst 0,5 m), så de langsomme slag beholder deres rækkevidde.

## Rum
- Når en ting går i stykker i hånden, bliver den bedste del siddende.
- Ødelagte ting kommer igen efter 12 s, så rummet ikke løber tomt.
- Fire slåede modstandere bliver liggende; derefter fjernes den ældste.
