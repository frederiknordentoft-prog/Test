# Genstande: sådan bygges én

Én mappe, `game/props/<id>/`, og kun `build.gd` skrives i hånden. Resten (`<id>.tres`, `<id>.scn`, `<id>_broken.scn`) laves af `tools/build_props`. Vægt, greb, fæste, holdbarhed, kast, træk og pris kommer fra `game/data/objects.csv` og må ikke gentages. Læs `game/tools/prop_kit.gd` (alle byggeklodser) og et par af de færdige, fx `office_chair` (WIDE), `metal_rod` (LONG med beslag), `potted_plant` (ONE_HAND), `bookshelf` (PUSH), `water_jug` (OVERHEAD), `whiteboard` (SHIELD).

```gdscript
extends RefCounted
const MAT := Defs.Mat.METAL            # lyd, spåner, og hvad der river sig løs: WOOD METAL GLASS CERAMIC PLASTIC PAPER FABRIC SOIL
const BITE := 1.2                      # hvor ondt den gør ud over sin vægt: hård og smal eller tung 1.3-1.8, almindelig 1.0, let og bred 0.3-0.8, blød 0.04-0.35. Den er også, hvor hårdt den går ud over andre ting
const SHOVE := 0.6                     # hvor meget den flytter ham, når det er mere, end den gør ondt (bløde og brede ting). Uden: som BITE
const TOUGH := 350.0                   # hvor mange N·s den tager, før den er i stykker, når det ikke er som dens materiale (Harm.TAKES). Uden: som MAT
const BREAKS: Array[StringName] = [&"wood_stick"]   # det bedste stykke først; det bliver i hånden. Kun hvis der giver mening
const ROUND := true                    # samme hele vejen rundt om Y: hånden tager den nærmeste side (kun ONE_HAND)
static func build(k: PropKit) -> void:
static func build_broken(k: PropKit) -> void:
```

## Krav

1. **Rigtige mål i meter**, som tingen er i virkeligheden. +Y er op, tingen står, som den står i rummet, midten af højden i 0. Hænger den på en væg, vender ryggen mod -Z.
2. **Den skal kunne kendes oppefra** (52° nedad, 14 m væk, ca. 120 billedpunkter pr. meter på en almindelig skærm). Overdriv det, der gør tingen til sig selv: silhuet, låg, hanke, tud, stribe, farvefelt. Toppen betyder mere end siderne. Detaljer under 2 cm ses ikke; brug dem ikke. Farver med tydelig forskel mellem delene. Undgå store flader i modstandernes blå (0.2, 0.3, 0.42), spillerens gule og gulvets grå.
3. **Ligner den en anden på listen**, så find det, der skiller dem ad (kost og skovl, hammer og kødhammer, gryde og spand, elkedel og kaffekande), og gør det stort.
4. **Greb.** `k.grip_a(sted, tommel, håndflade)` hvor `tommel` går langs håndtaget, og `håndflade` peger fra hånden ind i tingen. ONE_HAND: kun A, der hvor man ville tage om den, med den tunge ende langs +tommel. LONG: A nær midten, B 0,25-0,35 m længere mod enden, begge med tommel mod den tunge ende. WIDE: A på -X-siden og B på +X-siden, tommel som på stolen eller kassen (op). OVERHEAD: A og B på siderne under midten, håndflade ind mod tingen, så den kan bæres over hovedet. SHIELD: A og B på bagsiden eller siderne, forsiden er +Z. PUSH: A og B i brysthøjde på forsiden (+Z), 0,45 m fra hinanden. Afstanden mellem A og B er højst 0,75 m. Tomlerne må aldrig ligge på linjen mellem A og B (så findes der ingen holdning; giv dem en skrå del). En ONE_HAND-ting bæres med tommelen næsten lodret: hænger den i et håndtag på langs, så sæt tommelen på skrå, fx (1, 1.3, 0). Se de færdige.
5. **Form** (`solid_box`, `solid_cyl`, `solid_ball`): højst 5, tæt på det, man ser, mindst 3 cm tykke. Tyngdepunktet med `k.center_of_mass`, hvis det ikke er i midten.
6. **Slid.** `k.wear()` og derefter et par tydelige revner, buler eller hakker, som kan ses oppefra. Vises, når der er ét slag tilbage. Ting med `slag` 1 har ingen.
7. **Knækket.** `build_broken`: 5-9 løse stykker (`k.piece`) i tingens egne farver, så det ses, hvad det var.
8. **Fæste.** Er `faeste` ikke NONE, så lav `k.mount()`: det, der bliver siddende på væggen eller gulvet (klips, beslag, stikdåse med lidt ledning, skruer), synligt fra kameraet. CABLE: ledning fra tingen ned til en stikdåse. `k.torn()` er valgfrit.

## Hvad trækkene kræver af tingen

`SPRAY`: `k.nozzle(sted, retning)`, hvor strålen kommer ud (+tommel for stave og flasker, +Z fra håndfladen ellers). `SAW`: `k.blade(sted, retning, længde)`, hvor den bider, og `k.motor("motor" eller "whine", sted, retning)`; det efter `k.disc(sted, akse)` drejer rundt, og det efter `k.teeth(1)` og `k.teeth(2)` ses på skift, mens den kører. `MOW`: kun `k.motor`, og forenden mod -Z. `REAP`: `k.nozzle` midt i klingen, `k.disc` om den og `k.motor("buzz", …)`; klingen ligger skråt på stangen, så den er vandret, når den peger ned foran ham. `FIRE`: `k.nozzle`, hvor flammen kommer ud, og `k.motor("flame", sted, retning, false)` (ryger ikke). `SALVO`: ingenting, kuglerne kommer op af toppen (+Y). `SLICE`: klingen ender ved +tommel. `const TEARS` (som BITE og SHOVE): så meget lettere end dens vægt tager den et lem af. `MOW`: kun `k.motor`, og forenden mod -Z. Kugle på kæde: `k.chain(fra, til, radius)`; det, der bygges bagefter, er kuglen. `STACK`: `slag` stykker, ét pr. lag, nederst først: `k.stack(1)`, `k.stack(2)` …, og `BREAKS[0]` er ét stykke alene; det, der ikke er stykker (vognen, bakken), bygges før første `k.stack`. `DOUBLE`: `BREAKS` er to halvdele, ONE_HAND, én til hver hånd. `HOOD`: tingen skal være hul opad, når den står, eller flad med et hul til et hoved. Hul og dyb betyder mindst 0,27 m. Er åbningen et andet sted (en kegle), så sig det med `k.opening(sted, ud)`. `STICK`: `k.point(sted, ind)` er den spids eller æg, der går i, hvis det ikke er den fjerne ende af skaftet. `SPILL`: småtingene på gulvet får tingens tydeligste farve, så indholdet skal kunne ses og have den stærkeste farve. `WRAP`, `STICKY` og `TETHER` uden CABLE tager farven på det, du bygger først. `TETHER`: snoren tegnes af trækket selv; byg kun stikket eller spolen, og er tingen selv en snor, så skriv `k.no_tail()`. `BAIT` med `slag` 1: skal have en rest i `BREAKS`, ellers er der intet tilbage, der lokker. `SHATTER`, `WET`, `HOT`, `CLOUD` osv. kræver intet. `GUN`: `k.nozzle(sted, retning)` er mundingen, det efter `k.slide()` går tilbage ved hvert skud (og tager `grip_b` med, hvis den skal pumpes), `const TEARS` over 1 river lemmer af, og tallene lægges i `GUNS` under tingens id. Kugle på kæde: `k.chain(fra, til, radius)`; det, der bygges bagefter, er kuglen. `STACK`: `slag` stykker, ét pr. lag, nederst først: `k.stack(1)`, `k.stack(2)` …, og `BREAKS[0]` er ét stykke alene; det, der ikke er stykker (vognen, bakken), bygges før første `k.stack`. `DOUBLE`: `BREAKS` er to halvdele, ONE_HAND, én til hver hånd. `HOOD`: tingen skal være hul opad, når den står, eller flad med et hul til et hoved. Hul og dyb betyder mindst 0,27 m. Er åbningen et andet sted (en kegle), så sig det med `k.opening(sted, ud)`. `STICK`: `k.point(sted, ind)` er den spids eller æg, der går i, hvis det ikke er den fjerne ende af skaftet. `SPILL`: småtingene på gulvet får tingens tydeligste farve, så indholdet skal kunne ses og have den stærkeste farve. `WRAP`, `STICKY` og `TETHER` uden CABLE tager farven på det, du bygger først. `TETHER`: snoren tegnes af trækket selv; byg kun stikket eller spolen, og er tingen selv en snor, så skriv `k.no_tail()`. `BAIT` med `slag` 1: skal have en rest i `BREAKS`, ellers er der intet tilbage, der lokker. `SHATTER`, `WET`, `HOT`, `CLOUD` osv. kræver intet.

## Rester

Rester er ting for sig (egen mappe, egen `build.gd` med `const DATA := {navn, kg, greb, faeste, slag, kast_ms, traek, pris_kr}` og to træk) og tæller ikke med i de 135. Brug først dem, der findes: `wood_stick` (halvt kosteskaft), `shelf_board`, `metal_tube` (stump rør), `glass_neck` (flaskehals), `pot_shard`, `plastic_shell` (stykke kabinet), `bent_plate` (bøjet plade). Ellers lav din egen med id'et `<ting>_<del>`, fx `egg_tray_egg`.

## Varer er ikke ting

Det, der står i rækker på hylder og borde (dåser, flasker, æsker, tallerkener), er `Goods` og bygges ikke her: 12 slags i `KINDS` i `game/scripts/props/goods.gd`, stillet op af `game/rooms/shop_fit.gd` og `StockPlan.SOLD`. De kan ikke tages i hånden og tæller ikke med i de 139. Skal der stå mere end én af en ting, så skriv den i `StockPlan.MORE`. Skal en ny ting stå på en hylde, tager den pladsen fra varer eller kasser i `RACKS`; hvad der står i rummet, regnes selv med i gælden.

## Regler

Skriv kun i dine egne mapper. Rør ikke `prop_kit.gd` eller anden fælles kode; mangler der noget, så skriv det i rapporten. Kør ikke `--import`, og åbn ikke vinduer i projektmappen. Kode på engelsk, navne på dansk. Kort: de færdige ting er 30-60 linjer.
