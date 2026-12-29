# Træk: kontrakten for fase 1

Et træk er én fil i `game/scripts/traits/<navn>.gd` (`extends PropTrait`, navn med små bogstaver) og én test i `game/tests/traits/<navn>.gd` (`extends TestCase`, `func run()`). Flere ting deler samme træk, så skriv det aldrig til én bestemt ting. Kode og kommentarer på engelsk, testens fejltekster på dansk, tabs, statiske typer (utypede variabler er fejl, også løkkevariabler over `duplicate()`), korte filer. Se `spray.gd`, `topple.gd`, `roll.gd`, `shatter.gd` som forbilleder.

## Regler for alle træk

1. **Trækket skal kunne ses oppefra uden tekst** (kamera 52° nedad, 14 m væk). Kan man ikke se det på et stillbillede, findes det ikke. Ingen hvide blink, ingen skadestal, ingen squash & stretch, ikke rigtigt blod (robotterne har blå firkanter i sig, `PixelBlood`).
2. **Et kast udløser altid trækket** (med mindre planen siger andet), også når tingen er let. Det første træf er det, der gælder.
3. Kald `fired(at)` netop én gang, når virkningen indtræder. Test T11 og målingerne tæller det.
4. Tunge optællinger pr. tick er forbudt. Noder, du laver, rydder op efter sig selv, også når tingen går i stykker eller rummet genstartes.
5. Et træk ændrer aldrig stødet i N·s direkte, undtagen gennem `strike_bonus()`.
6. `on_light = false` betyder, at lette slag ikke udløser `on_hit`.

## Kroge i `PropTrait`

| Krog | Hvornår |
| --- | --- |
| `setup()` | tingen er klar |
| `tick(delta)` | hver tick; `prop.state`, `prop.holder`, `prop.linear_velocity` |
| `on_taken(by)` / `on_launched(v)` / `on_rest()` | grebet / sparket eller sendt af sted / ligger stille efter flugt |
| `launches(by, v, w) -> bool` | kastet slippes nu. `true`: trækket kaster selv noget, og han beholder tingen (STACK) |
| `on_swing(by, heavy)` | hver tick fra 6 ticks før svinget til og med træffet, med tingen i hånden (REFLECT) |
| `on_hit(e, victim, thrown)` | tingen ramte en krop, holdt eller i flugt. `e.point`, `e.bone`, `e.direction`, `e.impulse_ns` |
| `on_contact(by, hits, heavy)` | træffets tick, efter alle ramte har fået deres. `hits` 0: ingen var der (SLAM, STICK) |
| `on_ground_hit(point, impulse)` | ramte gulv, væg eller en anden ting i flugt |
| `on_break(at, v)` | går i stykker nu |
| `on_struck(e) -> bool` / `on_bumped(dir, by)` | bliver selv ramt / en krop river den ned |
| `blocks(e, by) -> bool` | holdt mellem et slag og ham |
| `aims_at() -> Vector3` | mens den holdes nede: stedet, han retter den mod (SAW) |
| `points()` / `shots()` | den er ladt og holdes oppe og rettet / så mange skud er der i den, -1: den skyder ikke (GUN) |
| `turned() -> float`, `stoops() -> bool` | mens den holdes nede: så langt han drejer sig i hoften (REAP), og om han går i knæ mod det lave |
| `hits_all(heavy)`, `strike_bonus()`, `splits()`, `can_hold()`, `hold(by, delta)` | se `prop_trait.gd` |

Hjælp: `room()`, `around(at, r, but)` (levende kroppe inden for r, nærmest først), `fired(at)`.

## Det, trækket kan ramme uden om `HitResolver`

Et træk, der selv leder efter det, det rammer (som `SAW`, `MOW` og `Blast`), skal spørge om alle fire: folk og ting (`Events.hit_landed`, `Prop.struck`), fast inventar (`meta "whole"`, `Events.fixed_struck`) og varer (laget `GOODS`, `Events.goods_struck` med stederne). Så følger gæld, kombo, lyd og splinter med af sig selv. Sæt `e.bone` til den knogle, der er ramt: så ved `Limbs`, hvilken arm eller hvilket ben det er.

## Det, der kan ske med en krop (`Actor`)

`escalate(Reaction)`, `stun_for(s)`, `blind_for(s)`, `pin_for(s)`, `root_for(s)` (benene bundet; et stød, der ellers får ham til at snuble, vælter ham), `slow_for(s)` (halv fart), `shock_for(s)`, `distract(at, s)` (ser derhen, angriber ikke), `hop_from(at)` (taber alt og springer væk), `slip(v)`, `trip(v)`, `drop_item()`, `interrupt()`, `shove(impuls)`, `bone_now(bone)`, `body_at()`, `is_down()`. Opponent: `tempt(prop)` (går efter tingen). Player: `catches(prop) -> bool` (tager den ud af luften, hvis hånden er fri), `spare` (tingen i den anden hånd).

`Attached.on(prop, actor, bone, offset, seconds, then)`: tingen sidder på ham, til tiden er gået, og falder så af. Noget med åbning opad kommer ned over hovedet med `offset = Attached.over_head(prop)` på `&"Head"`; så har han selv hænderne på det og hiver i det.

`FloorPatch.lay(room, Kind, at, radius, {"life","fall_ns","to","by","prop_id","color","spares_player"})`: SHARDS, WATER, HOT, LITTER, SHEETS, CORD (fra `at` til `to`). Hvad de gør, står i tabellen i `Substances`; skriv ikke særtilfælde. `Substances.power(room, at, by, prop, not_him)`: strøm i jorden ved `at`. `Substances.shake(actor)`: ryster og taber alt. `Cloud.puff(room, at, r, s)`. `ImpactFx` har støv, spåner, gnister, damp, papir.

`Fires.of(room).light(hvad, sted, af)`: noget brænder. `hvad` er en robot, en ting, et stykke inventar (kroppen med meta `whole`) eller `null` for varerne på stedet. Højst 16 ildsteder ad gangen; det, der er tændt af det, der er tændt af flammen, tænder ikke mere efter tredje led, så det går altid ud. En `WATER`-pyt og en `Cloud` slukker. Ildens træf har `e.burns` (og `grinds`): der flyver ingen spåner eller blå firkanter af dem. En gasflaske og en lunte ved ilden tændes. `Fires` findes kun, mens noget brænder, og ryger med R (gruppen `fires`).

Tinge-siden: `prop.nozzle`/`prop.hose`/`prop.mouth()` (SPRAY: mundingen, +Y er vejen ud). STACK: knuderne `Stack1..n` skjules selv, når `hp` falder; det, der kastes, er `def.breaks_into[0]`.

## De nye træk, præcist

| Træk | Sådan |
| --- | --- |
| `SLAM` | Hårdt slag eller kast: trykbølge fra nedslaget. Alle inden for 1,5 m (ikke ham selv) får `STUMBLE` væk fra midten. Ses som en ring af støv, der løber ud langs gulvet til netop 1,5 m. Virker også, når slaget rammer gulvet uden at ramme nogen, og når et kast lander. |
| `HOOD` | Hårdt slag eller kast mod en stående: sætter sig over hovedet (`Attached` på `Head`, så tingen vender på hovedet eller med hullet nedad), blind i 4 s, så falder den af og har brugt ét slag. Kun én hætte ad gangen. Den, der holdt den, slipper den. |
| `STICK` | Et hårdt slag, der ikke rammer nogen, men når væg eller træting inden for rækkevidde, sætter sig fast: han må vride (hold/tryk slag i ca. 0,4 s) og får næste slag 50 % hårdere (`strike_bonus`). Kast, der rammer væg eller træ med spidsen, bliver siddende og kan rives fri. Mod en krop: tingen bider sig fast et øjeblik og river ham med, næste slag er 50 % hårdere. |
| `STICKY` | Klæber til offeret (kast: selve tingen sidder på brystet; slag: en stump i tingens farve). Halv fart i 4 s. |
| `STUN` | Findes. Gør det synligt oppefra: noget, der kredser om hovedet lavt og diskret, så længe `stun_s` varer. |
| `WET` | Første kast eller hårde slag slår hul: pyt med 2 m i diameter i 20 s under offeret. Går den i stykker, kommer pytten altid. |
| `SHOCK` | Offeret taber alt og ryster i 1 s; alle i samme pyt også (`Substances`). En strømting, der lander i en pyt, giver også stød. |
| `HOT` | Offeret slipper alt og hopper væk; et varmt felt på gulvet holder folk på afstand i 3 s. |
| `SPILL` | Hårdt slag, kast eller brud: småting i tingens farve på gulvet (LITTER, 20 s). Højst to gange pr. ting, før den er tom. |
| `PAPER` | Papir i luften i 4 s; modstandere i løb snubler i det (SHEETS). |
| `RETURN` | Et kast, der rammer nogen, flyver tilbage til den, der kastede, og gribes, hvis hånden er fri (`catches`). Misser den, bliver den liggende. En PUSH-ting svinger tilbage, hvor den kom fra. |
| `BOUNCE` | Et kast springer videre fra den første til op til tre mål i alt, i en bue mellem dem. Uden flere mål: et hop og så i ro. |
| `SLIDE` | Et kast eller spark går ned i gulvhøjde og glider op til 8 m; rammer benene: `KNOCKDOWN`. |
| `STACK` | Kast sender ét stykke ad gangen (hurtigt efter hinanden), til stablen er brugt; det sidste kast er resten. |
| `WRAP` | Kast eller hårdt slag vikler sig om benene: `root_for(2)`, og man ser viklingerne om skinnebenene i tingens farve. |
| `TETHER` | Rives tingen løs af sit fæste, rykker snoren det nærmeste løse med sig (inden for 1,5 m). Kastes den, ligger snoren bagefter på gulvet mellem kasteren og nedslaget som en snubletråd (CORD, 8 s, højst 4 m). I hånden hænger en kort ledning efter den. |
| `REFLECT` | En kastet ting, der er på vej mod ham, når han slår (vinduet er `on_swing`), sendes tilbage mod den, der kastede, med mindst samme fart, og `instigator` skifter. Rammer slaget en løs ting på gulvet, får den mere fart end ellers. |
| `DOUBLE` | Slides den op, eller kastes den og rammer, knækker den i to; i hånden bliver der én i hver (`splits()`), og de slår skiftevis. |
| `NOISE` | Alle inden for 6 m ser derhen i 2 s (`distract`), ikke spilleren. Ses som to-tre tynde buer, der løber ud fra tingen. |
| `BAIT` | Kastes eller tabes den på gulvet, går modstandere efter den i stedet for spilleren (`tempt`), til de har stået med den lidt eller er blevet ramt. Virker højst to gange pr. ting. |
| `SHIELD` | Findes. Holdt op stopper den også ting, der kastes mod ham, og koster et slag. |
| `SPRAY` | Findes for slange. Skal også virke med `nozzle`: farven og virkningen følger tingens andet træk (WET: vand, blinder ikke, men skubber dobbelt og efterlader pyt; BLIND: fløde i ansigtet; ellers luft/pulver, der skubber). |
| `SAW` | Holdes nede som `SPRAY` (`PropDef.can_be_held_down()`) og kører, til knappen slippes. Hver 5. tick et bid med rigtigt `HitEvent` (`grinds`, `bone`, `blow_ns`) i det, klingen er i: krop, ting eller fast inventar. Robotten rystes og sidder fast. Motoren er tom efter 14 s; så kan den kun slå. Modstandere kan kun slå med den. Sigter han på en arm eller et ben (`Intent.side`), går den i netop dét, til det brækker; ellers i kroppen. Varer (`Goods`) tager den en håndfuld af pr. bid. |
| `ROCKET` | Et hårdt slag eller kast åbner ventilen: 0,8 s hvislen, så af sted langs sin egen akse og `Blast` ved det første, den rammer. Lette slag åbner den først, når den er på sit sidste. `Blast` tager folk (hele kroppen, ikke ét lem), ting, fast inventar og varer, en kasse varer pr. tick. |
| `MOW` | PUSH: sendt af sted kører den selv i 3,5 s og mejer ben, ting og inventar ned. Den vender ved det, den ikke kan komme igennem. Hver tur slider den ét slag. Tre bid (60 N·s) brækker et ben, og varer på lave podier og nederste hylder ryger med. |
| `GUN` | Så længe der er skud i den, holder han den oppe og rettet, og venstre er aftrækkeren: skuddet er der på samme tick, når løbet peger derhen; er det mere end 40 grader fra eller løftet i parade, venter det, til det er rettet (højst 7 ticks). Er den tom, klikker den selv, og næste tryk slår. Tallene pr. våben står i `GUNS`. Hvert skud er en stråle, der går gennem glas og én række varer (halvdelen er tilbage bagved) og stopper i resten; det, flere hagl bringer til samme lem, ting eller række, lægges sammen til ét `HitEvent` med `shot`, `bone` og `tears`, det værste til sidst. `fan`: hagl i vifte, `racks`: pumpes, `hurls`: slynger den, der får det hele, `sweeps`: resten af hylden hopper ned, `auto` og `nails`: kører, mens der holdes, og sømmene bliver siddende (`Nails`, højst 90). Tom klikker den én gang og er så et slagvåben. Kun vagten skyder igen, og kun med pistol (`Marksman`): rød streg i 53 ticks, stille de sidste 13, 50 af spillerens 220, én ad gangen. De andre slår med den. |
| `SLICE` | Klingen går igennem: et slag, let eller hårdt, rammer alle i buen, og 9 ticks efter træffet går den videre gennem varerne langs hylden. Næsten intet stop i slaget. Ses som en lysende bue efter spidsen (`Trail`). |
| `SALVO` | Et slag, et stød fra 45 N·s, et kast eller venstre holdt nede tænder lunten: 0,8 s, så 14 kugler (`Cracker`) med et kvart sekund imellem. På gulvet går de til alle sider og op; i hånden derhen, hvor han peger. Hver springer som en lille `Blast` (`big` under 1: ingen vælter af én alene). Knust, mens den er tændt, sender den fem på én gang. |
| `REAP` | Holdes nede: han drejer sig i hoften fra side til side (58 grader hver vej), og klingen går lige over gulvet. Alt lavt i den vej får et bid hver gang, robotterne i benene, og andet bid får dem ned. Det, der står højt, rører den ikke. 14 s på tanken. |
| `FIRE` | Holdes nede: en flamme på 2,1 m. Robotter, pap, papir, stof og træ tændes og brænder videre af sig selv, resten får bid. 12 s på flasken. Selve ilden er `Fires`, se ovenfor. Et løst lem kan også brænde. |
