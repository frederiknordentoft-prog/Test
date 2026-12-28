# Løsøre: build-plan til Claude Code

```
TIL_FASE    = 2     # 0 = kun kampfølelsen, 1 = også alle genstande, 2 = også det færdige kontor
MAKS_RUNDER = 24    # loft over forbedringsrunder i alt
```

## Til Frederik: sådan starter du

1. Læg filen i en tom mappe, fx `C:\Users\frede\Desktop\Loesoere`.
2. Valgfrit, men det giver bedre bevægelser: hent de to gratis pakker (Standard), og læg zip-filerne i undermappen `_incoming`:
   [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) og [Universal Animation Library 2](https://quaternius.itch.io/universal-animation-library-2).
3. Åbn Claude Code i mappen, slå auto mode til, og indsæt:

```
/goal Byg spillet efter LOESOERE-BUILD-PLAN.md, og følg loopet i afsnit 10. Betingelsen er opfyldt, når den nyeste linje i samtalen, der begynder med "GOD_NOK:", siger FÆRDIG, STOP_PLATEAU eller STOP_LOFT. Kør god_nok efter hver runde, og vis hele linjen. Siger den FORTSÆT, SPRING eller NÆSTE_FASE, så gå straks videre uden at spørge.
```

4. Sig ja, når den første gang vil starte et workflow. Lad maskinen være tændt og Claude Code åben. Spilvinduer åbner og lukker undervejs, når den optager.

**Mens den kører**

- `SPIL.bat` starter altid den bedste udgave indtil nu. Den findes, så snart fase 0 er bygget.
- Skriv i `loop/FEEDBACK.md`, når noget irriterer dig: `- [ ] stolen føles for let`. Næste runde løser dine punkter først, og agenterne kan ikke stemme dem ned.
- Stop med `/goal clear`. Start igen med samme kommando; alt ligger på disken.
- Rammer du din forbrugsgrænse, venter den og fortsætter selv. Går den i stå, så start igen med samme kommando.
- Følg agenterne med `/workflows`. Har du Pro, skal Dynamic workflows først slås til i `/config`.

Alt herunder er til Claude Code.

---

## 1. Rolle og standard

Du er principal gameplay-programmør med speciale i kampfølelse og fysik. Byg uden opsyn, og stil ingen spørgsmål. Grønne tests er minimum. Målet er, at et slag med en kontorstol føles tungt, præcist og sjovt.

Prioritér i denne rækkefølge, når noget strider mod hinanden:

1. Følelsen i greb, slag og kast
2. Præcis kontrol over spilleren
3. Troværdige kroppe, der rammes og falder
4. Mængden af indhold
5. Grafik

## 2. Målet

Et PC-spil set skråt oppefra. Spilleren rydder kontorer og butikker ved at slå, sparke, kaste og rive inventaret løs og bruge det som våben. Firmaet skylder spilleren penge, og alt, der smadres, trækkes fra gælden.

Spillet har mindst 100 forskellige genstande, som man både kan slå og kaste med. Bilaget har 125.

Den centrale designregel: **inventaret skal være sjovere end næverne, ikke bare stærkere.** Det nærmeste forbillede, Midnight Fight Express, fik kritik netop dér. Hver genstand skal kunne noget, som ingen anden kan.

## 3. Låste beslutninger

Genåbn dem ikke.

| Emne | Beslutning |
| --- | --- |
| Engine | Godot 4.8 stable, GDScript med statiske typer, Forward+ |
| Fysik | Jolt, 60 ticks i sekundet, fysik-interpolation slået til |
| Spilleren | Styres af animation og kode. Aldrig af kludedukke eller fysiske kræfter |
| Modstandere | Altid fysiske kroppe, der følger animationen (`puppet`-tilstand) |
| Kludedukke | Tilføjelsen `godot-active-ragdoll` v0.6.0 (MIT), kopieret ind i projektet |
| Kamera | Perspektiv, 52° nedad, FOV 35, cirka 14 m væk, fast retning |
| Vold | Hård slapstick. Buler, støn og fald. Intet blod, ingen lemlæstelse |
| Genstande | De 125 i bilag A. Loopet må fjerne svage, men aldrig komme under 110 i alt og 100, der både kan slås og kastes med |
| Forskellighed | To genstande må dele ét træk, men aldrig både greb og samme to træk |
| Våben | Ingen skydevåben |
| Spillere | Én. Ingen co-op, ingen online |
| Sprog | Dansk UI og danske navne. Engelsk kode, filnavne og commits |
| Epic-indhold | Brug ikke animationer fra Unreals Game Animation Sample. Licensen uden for Unreal er uafklaret |
| Udtryk | Realistiske proportioner, enkle materialer. Ingen hvide blink, skadestal eller squash & stretch |

## 4. Definition of Done for fase 0

Fasen er først bygget, når alt her er bevist med en kommando eller en fil. Derefter begynder loopet i afsnit 10:

- [ ] `tests/run_all.tscn` kører headless og slutter med exit code 0 (testene T1 til T10 i afsnit 9)
- [ ] Loggen fra testkørslen har ingen `ERROR`, `SCRIPT ERROR` eller `WARNING` fra projektets egen kode
- [ ] `loop/bedst/` har et kontaktark for hvert angreb og hver af de fem genstande
- [ ] Begge workflows ligger i `.claude/workflows/`, og `god_nok` svarer
- [ ] `SPIL.bat` starter spillet direkte i rummet, uden menu, på under 10 sekunder efter første import
- [ ] Et helt forløb virker i et rigtigt vindue: slå, spark stol, saml op, sving, kast, riv brandslukker løs, vælt reol, slå modstanderen ud, tryk genstart
- [ ] `README.md`, `DECISIONS.md`, `THIRD_PARTY.md` og `SPILTEST.md` findes
- [ ] Alt er committet, ét formål pr. commit

## 5. Arkitektur

```
SPIL.bat                    # starter spilbar/game
_incoming/                  # Frederiks zip-filer; aldrig i git
.claude/workflows/          # loesoere-runde.js, loesoere-genstande.js
loop/                       # config.json, scores.jsonl, FEEDBACK.md, PROEVET.md, maaling.json
loop/anker/ bedst/ kandidat/ ab/ genkend/   # optagelser; aldrig i git
spilbar/                    # git worktree af grenen bedst; aldrig i git
game/project.godot          # selve Godot-projektet ligger i game/
game/addons/active_ragdoll/ # kopieret fra v0.6.0
game/assets/mannequin/      # CC0-figur, klip, bonemap, .import-filer
game/scripts/core/          # defs, attack_def, prop_def, hit_event, events (autoload), prop_registry
game/scripts/combat/        # attack_runner, hit_sweep, hit_resolver, hit_stop
game/scripts/actor/         # player, opponent, actor_body, hand_ik, pose_clip
game/scripts/props/         # prop, anchor, prop_breaker
game/scripts/traits/        # én fil pr. træk i bilag B
game/scripts/feel/          # camera_rig, impact_audio, debris_budget
game/data/objects.csv       # bilag A; game/data/props/*.tres laves ud fra den
game/data/attacks/*.tres
game/props/<id>/<id>.tscn, <id>_broken.tscn
game/rooms/, game/tests/, game/tools/
```

Fysiklag: 1 verden, 2 spiller, 3 genstande, 4 småstykker, 10 kludedukker. Småstykker kolliderer med verden og genstande, men aldrig med spilleren.

**Ét angreb, én vej gennem koden.** `AttackRunner` tæller ticks → `HitSweep` finder træf → `HitResolver` laver én `HitEvent` → `Events.hit_landed` → krop, genstand, lyd, kamera og controller reagerer hver for sig. Ingen af dem kalder hinanden.

**En ny genstand er data.** Den kræver en `.tres`, en scene og en knækket scene. Ny kode er kun tilladt som et nyt træk i `scripts/traits/`, og et træk skal kunne bruges af flere ting.

## 6. Kontrakter

Koden er kompileret og afprøvet i Godot 4.8. Brug den, som den står.

```gdscript
class_name Defs
enum Grip { ONE_HAND, LONG, WIDE, OVERHEAD, PUSH, SHIELD }
enum Mat { WOOD, METAL, GLASS, CERAMIC, PLASTIC, PAPER, FABRIC, SOIL }
enum Anchor { NONE, CLIPS, CABLE, BRACKET, SCREWS, CASE }
enum PropState { ANCHORED, STRAINING, LOOSE, HELD, THROWN, BROKEN }
enum Reaction { FLINCH, STUMBLE, KNOCKDOWN }
```

```gdscript
class_name AttackDef
extends Resource
## Alle varigheder er i physics-ticks (60 Hz). Træffet sker på tick windup + swing.
@export var id: StringName
@export var clip: StringName
@export var clip_swing_s := 0.10    ## tid i klippet, hvor svinget begynder
@export var clip_contact_s := 0.20  ## tid i klippet, hvor træffet ser rigtigt ud
@export var clip_end_s := 0.87
@export var windup := 6
@export var swing := 3
@export var hitstop := 2            ## når det rammer: så mange ticks slæber det, han slår med, gennem den ramte
@export var recovery := 9
@export var cancel_after := 4       ## ticks inde i recovery, hvor undvig/grib må afbryde
@export var impulse_ns := 15.0
@export var reach_m := 0.9
@export var arc_deg := 60.0

func contact_tick() -> int:
	return windup + swing

func total_ticks(connected: bool) -> int:
	return windup + swing + recovery + (hitstop if connected else 0)

## Oversætter spillets tick til tid i klippet, så ethvert klip kan følge frame-tabellen.
func clip_time(tick: int, connected: bool) -> float:
	if tick <= windup:
		return remap(tick, 0, windup, 0.0, clip_swing_s)
	if tick <= contact_tick():
		return remap(tick, windup, contact_tick(), clip_swing_s, clip_contact_s)
	var t := tick - contact_tick()
	if connected:
		return _dragged(t)              # 30-60 % af svingets fart i `hitstop` ticks, og jævnt op igen; aldrig stille
	return remap(mini(t, recovery), 0, recovery, clip_contact_s, clip_end_s)
```

```gdscript
class_name PropDef
extends Resource
@export var id: StringName
@export var display_name := ""
@export var mass_kg := 1.0
@export var grip := Defs.Grip.ONE_HAND
@export var material := Defs.Mat.WOOD
@export var anchor := Defs.Anchor.NONE
@export var anchor_hold_s := 0.0     ## holdetid før den slipper; 0 når anchor er NONE
@export var anchor_break_ns := 0.0   ## stød, der river den løs uden holdetid
@export var durability_hits := 1
@export var traits: Array[StringName] = []  ## id'er fra bilag B
@export var light: AttackDef
@export var heavy: AttackDef
@export var throw_speed_ms := 8.0
@export var breaks_into: Array[StringName] = []  ## id'er i PropRegistry, aldrig PackedScene
@export var price_kr := 0

func validate() -> PackedStringArray:
	var e := PackedStringArray()
	if id.is_empty(): e.append("id mangler")
	if display_name.is_empty(): e.append("display_name mangler")
	if mass_kg <= 0.0: e.append("mass_kg skal være > 0")
	if traits.size() < 2: e.append("mindst to træk: ellers er tingen pynt")
	if (anchor == Defs.Anchor.NONE) != is_zero_approx(anchor_hold_s): e.append("anchor og anchor_hold_s passer ikke sammen")
	if durability_hits < 1: e.append("durability_hits skal være >= 1")
	if price_kr <= 0: e.append("price_kr skal være > 0")
	return e
```

```gdscript
class_name HitEvent
extends RefCounted
var attacker: Node3D
var victim: Node3D
var prop: Node3D          ## null ved næver og spark
var bone: StringName      ## ramt knogle i SkeletonProfileHumanoid
var point := Vector3.ZERO
var direction := Vector3.ZERO
var impulse_ns := 0.0
var hitstop := 0          ## ticks, tingen slæber; den ramte holdes aldrig
var delay := 0            ## ticks, til stødet når ham (en bølge gennem gulvet)
```

```gdscript
# events.gd, autoload "Events"
extends Node
@warning_ignore_start("unused_signal")
signal hit_landed(e: HitEvent)
signal prop_state_changed(prop: Node3D, from: Defs.PropState, to: Defs.PropState)
signal prop_broken(prop: Node3D, by: Node3D)
signal actor_down(actor: Node3D)
signal actor_up(actor: Node3D)
@warning_ignore_restore("unused_signal")
```

Hver genstandsscene har roden `Prop` (`RigidBody3D`) med `@export var def: PropDef` og markørerne `GripA` og `GripB` (`Marker3D`). Enhåndsting har kun `GripA`. Tingen må kunne skifte hånd: intet i koden må antage højre hånd.

### Startværdier for angreb

| id | Klip | swing_s / contact_s | windup | swing | hitstop | recovery | N·s | rækkevidde | bue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `jab` | `Punch_Jab` | 0,10 / 0,20 | 6 | 3 | 2 | 9 | 15 | 0,9 m | 50° |
| `cross` | `Punch_Cross` | 0,13 / 0,30 | 8 | 3 | 3 | 12 | 30 | 0,9 m | 50° |
| `kick` | nøglepose `kick_front` | egen | 9 | 3 | 3 | 13 | 60 | 1,1 m | 50° |
| `one_light` | `Sword_Attack` | 0,30 / 0,43 | 8 | 3 | 3 | 11 | 35 | 1,2 m | 90° |
| `long_light` | `Sword_Attack` | 0,30 / 0,43 | 11 | 4 | 3 | 14 | 45 | 1,9 m | 110° |
| `long_heavy` | nøglepose `long_swing` | egen | 15 | 5 | 5 | 19 | 80 | 1,9 m | 150° |
| `wide_light` | nøglepose `wide_shove` | egen | 10 | 4 | 3 | 14 | 60 | 1,1 m | 60° |
| `wide_heavy` | nøglepose `wide_swing` | egen | 18 | 6 | 6 | 22 | 110 | 1,4 m | 140° |
| `one_heavy` * | nøglepose `one_swing` | egen | 12 | 4 | 4 | 15 | 55 | 1,2 m | 110° |
| `overhead_light` * | nøglepose `overhead_shove` | egen | 14 | 4 | 4 | 16 | 70 | 1,0 m | 60° |
| `overhead_heavy` * | nøglepose `overhead_slam` | egen | 20 | 6 | 6 | 24 | 120 | 1,2 m | 70° |
| `shield_light` * | nøglepose `shield_bash` | egen | 10 | 4 | 3 | 14 | 55 | 1,0 m | 80° |
| `shield_heavy` * | nøglepose `shield_charge` | egen | 12 | 18 | 5 | 18 | 90 | 1,2 m | 80° |

Angreb med * bygges i fase 1, undtagen `one_heavy`, som potteplanten bruger i fase 0.

Kontakttiderne for de fire klip er målt på hændernes bane i filen.

**Masse skalerer grebets angreb**, så en ny ting ikke kræver nye angreb. Med `r = sqrt(mass_kg / ref)` og `ref` = 3 kg (`ONE_HAND`), 2,5 kg (`LONG`), 12 kg (`WIDE`), 15 kg (`OVERHEAD`), 14 kg (`SHIELD`):
impuls × `clamp(r, 0.9, 1.6)`, windup og recovery × `clamp(r, 0.8, 1.4)`. Lette ting bliver hurtigere, men ingen ting må slå svagere end `cross`.

**Reaktion efter impuls:** under 40 N·s `FLINCH`, 40 til 90 `STUMBLE`, over 90 `KNOCKDOWN`. En modstander tåler 260 N·s i alt, før han bliver liggende.

**Fæste efter type** (holdetid / stød, der river tingen løs): `CLIPS` 0,3 s / 40 N·s, `CABLE` 0,3 s / 35, `CASE` 0,5 s / 60, `BRACKET` 0,8 s / 90, `SCREWS` 1,0 s / 140.

**Et kast udløser altid tingens træk,** også når tingen er for let til at vælte nogen.

### De fem genstande i fase 0

`office_chair`, `potted_plant`, `metal_rod`, `fire_extinguisher` og `bookshelf`. Data står i bilag A, trækkene i bilag B. Stolen sparkes 6,5 m/s hen ad gulvet. Det, en ting går i stykker til, skal også kunne samles op: stolen bliver til hjulkryds og ryglæn, planten til skår og en stængel, reolen til to brædder. Rester tæller ikke med i de 125.

## 7. Kendte fælder

Punkt 1 til 6 er målt i Godot 4.8. Punkt 13 er læst i tilføjelsens kildekode. Resten er erfaringsregler.

1. **Mål stød som `mass * delta_v` pr. tick.** `get_contact_impulse()` på én kontakt viste 38 N·s for et stød på 84. Masse gange hastighedsændring viste 82,6.
2. **Skriv `physics/3d/physics_engine="Jolt Physics"` i `project.godot`.** I en håndskrevet projektfil står indstillingen ellers til `DEFAULT`.
3. **Kør tests som en scene, ikke med `--script`.** Med `--script` findes autoloads ikke i `_init`, først efter første frame.
4. **Headless giver ingen billeder.** `get_image()` returnerer null. Kontaktark kræver et rigtigt vindue.
5. **`Performance.TIME_PHYSICS_PROCESS` viste 0 i headless.** Mål med `Time.get_ticks_usec()`.
6. **De frie klip mangler spark, kast, stolesving og løsrivning.** Figuren har `Punch_Jab`, `Punch_Cross`, `Punch_Enter`, `Sword_Attack`, `Sword_Idle`, `PickUp_Table`, `Push_Loop`, `Roll`, `Hit_Chest`, `Hit_Head`, `Death01`, gang og løb. Resten laves som nøgleposer, se afsnit 8.
7. **`PropDef` må ikke pege på en `PackedScene`,** som selv peger på samme `PropDef`. Det giver en cirkulær ressource. Brug id og `PropRegistry`.
8. **Holdte ting rammer med sweep, ikke med fysisk kontakt.** Frys tingen (`freeze`), og kør formforespørgsler mellem forrige og nuværende position i svingets ticks. Ellers springer hurtige sving forbi.
9. **Kast bruger rigtig fysik** med `continuous_cd = true` og kontaktovervågning.
10. **Et træf holder ingen fast og rører ikke `Engine.time_scale`.** Den ramte har svingets fart fra kontakttikket og får impulsen på det næste. Angriberens klip går videre med 30 til 60 % af svingets fart i `hitstop` ticks og derfra jævnt op igen. Fuldt stop var hak (Frederiks spiltest).
11. **`CharacterBody3D` skubber ikke selv til `RigidBody3D`.** Giv et lille stød til ting, spilleren går ind i, med loft, så han ikke fejer rummet rent.
12. **Kald `reset_physics_interpolation()`,** når noget flyttes i ét hug, ellers glider det hen over skærmen.
13. **Tilføjelsen skal følges af spillet.** I `puppet`-tilstand skal modstanderen flytte sig efter `stumble_velocity()` og `drift()`, ellers folder kroppen sammen. Mønstret står i `demo/character.gd` i dens repo.

Nyttige kald i tilføjelsen:

```gdscript
ActiveRagdoll.create(skeleton, RagdollProfile.humanoid())   # 15 kroppe, 75 kg
puppet(on)
puppet_hit(bone, impulse, unpin := 0.95, balance := -1.0, hold := 0.0, world_point := Vector3.INF)
puppet_contact(bone, impulse)          # stød, som fysikken allerede har givet
knock(bone, impulse, how := "fall", v := Vector3.ZERO, world_point := Vector3.INF)
stumbling(), stumble_velocity(), drift(), wall_mask, lateral_steps
settled, balance_lost, recovered       # signaler
get_up_transform(character, clip_hips), get_up(duration)
```

## 8. Fase 0: Følelsen

Ét gråt rum på 14 × 10 m, én modstander, fem genstande. Vægge mod kameraet er 1 m høje, de øvrige 3 m. Byg i denne rækkefølge, og gå først videre, når porten er grøn.

### S0 Grundlag

- Find Godot 4.8 via `$env:GODOT`. Findes den ikke, så hent den officielle `Godot_v4.8-stable_win64.exe.zip` fra `github.com/godotengine/godot/releases/tag/4.8-stable` til `tools/godot/` (ignoreres i git). Brug `_console.exe` til kommandoer.
- Klon `github.com/DanilKhmyrov/godot-active-ragdoll` på tag `v0.6.0` (commit `09c62fd`) til en midlertidig mappe. Læs koden, før du kører den. Kopiér `addons/active_ragdoll/`, `demo/mannequin/` og `demo/getup_front.gd` ind i `game/`. Tag `.import`-filer og `mannequin_bonemap.tres` med, og ret stierne; de oversætter knoglerne til de navne, tilføjelsen kræver.
- Ligger der zip-filer i `_incoming/`, så lav `docs/CLIPS.md` med alle klip og deres længde. Et rigtigt klip erstatter en nøglepose, hvis det passer til bevægelsen.
- Udtræk af denne fil, ord for ord: bilag A til `game/data/objects.csv`, bilag C til `.claude/workflows/`, bilag D til `game/tests/god_nok.gd`. Lav `loop/config.json` ud fra de to tal øverst.
- Opsæt testkørsel, statisk typning som fejl, `.gitignore` og første commit.

**Port:** figuren står i rummet, vælter ved `knock(&"UpperChest", 150 N·s)`, rejser sig igen, og testen kan køres med én kommando.

### S1 Krop og kamera

- Gang 1,6 m/s, løb 4,2 m/s. Fuld fart på højst 8 ticks, stop på højst 6. Figuren vender mod sigtet.
- Undvig med `Roll`: 26 ticks, 3,2 m, urørlig i tick 3 til 14.
- Input-buffer på 8 ticks for alle handlinger.

| Handling | Controller | Mus og tastatur |
| --- | --- | --- |
| Gå | Venstre pind | WASD |
| Sigt | Højre pind, ellers gangretning | Markøren |
| Slå, hold for hårdt slag | X | Venstre klik |
| Spark | Y | Højre klik |
| Grib, hold for at rive løs, tryk igen for at kaste | B | E |
| Undvig | A | Mellemrum |
| Parér | LB | Shift |
| Genstart | Start | R |

Kameraet følger med et let forspring på 1,2 m mod sigtet og må aldrig dreje.

**Port:** T2 er grøn. Et kontaktark viser gang, løb, stop og rul uden glidende fødder.

### S2 Næver og træf

- `jab` → `cross` som kæde, `kick` og parade (rettidig inden for 8 ticks giver modstanderen `STUMBLE`).
- Blød sigtehjælp: vælg modstanderen inden for 35° af sigtet, og glid op til 0,5 m, så slaget rammer.
- Syv ting i træffets tick: tingen slæber, krop, genstand, lyd, rum, kamera, controller. Kameraet får et skub på 4 til 10 cm i slagets retning, som når ud over tre billeder og er væk efter 0,25 s. Ingen tilfældig rystelse.
- `game/tools/gen_audio.gd` laver lyd i to lag, materiale og krop, med 4 varianter hver og fast seed. Filer i `game/audio/recorded/<materiale>/` vinder automatisk over de genererede.
- `PoseClip.build(skeleton, idle, poses) -> Animation`: generalisér metoden i `getup_front.gd`, hvor en positur er hofteposition og retning pr. knogle. Lav `kick_front`.
- `game/tools/capture.tscn -- --scenario <navn> --ud <mappe>`: afspiller et fast forløb med fast seed i vindue og gemmer ét PNG-ark med 12 billeder fra spillets kamera og 12 fra siden. Panelet i loopet ser kun disse ark, så de skal vise det, en spiller ville lægge mærke til.

**Port:** T3 og T4 er grønne. Kontaktark for alle tre slag er gennemgået.

### S3 Grib, slå og kast

- Kontorstol, potteplante og metalstang.
- Grebet sker i fart. Fra tryk til tingen sidder i hånden går højst 15 ticks, også midt i et rul. Overkroppen blender; benene fortsætter.
- `TwoBoneIK3D` fører hænderne til `GripA` og `GripB`.
- En ting i hånden sænker farten med `mass_kg × 1,5 %`, højst 35 %.
- Nøgleposer: `wide_swing`, `wide_shove`, `long_swing`, `one_swing`, `throw_one`, `throw_two`. Sving går vandret og bredt, for lodrette slag forsvinder i kameravinklen.
- Ting tager skade af egne slag, revner synligt ét slag før de går i stykker, og bliver til deres dele.
- Spark til en løs ting sender den af sted i sigtets retning.

**Port:** T1, T5, T6 og T7 er grønne. Kast stolen, spark stolen og sving stolen er tre tydeligt forskellige oplevelser i kontaktarkene.

### S4 Riv løs og vælt

- Brandslukker på beslag, metalstang i clips, reol på vægbeslag.
- `ANCHORED → STRAINING`: tingen giver sig op til 3 cm, beslaget bøjer, puds drysser, og lyden stiger. Slippes knappen, falder den tilbage på 10 ticks.
- `STRAINING → HELD`: et ryk, spilleren træder et halvt skridt tilbage, og rykket giver 45 N·s til den, der står bag ham.
- Falder en krop ind i tingen med mere end `anchor_break_ns`, slipper den af sig selv.
- Pulversky: tydelig oppefra. Modstanderen mister spilleren af syne og slår i blinde.
- Reolen vælter i den retning, den skubbes.

**Port:** T8 er grøn. Kontaktark for løsrivning viser spænding, slip og efterslag.

### S5 Modstanderen

- Går tæt på, holder 1,1 til 1,6 m afstand, varsler et slag i mindst 18 ticks og slår. Rammer han, går spilleren i `Hit_Chest` eller `Hit_Head`.
- Snubler fysisk over alt på gulvet, der er over 15 cm højt, når han går baglæns eller skubbes.
- Viger et skridt, når spilleren løfter noget på over 8 kg.
- Slået ud: bliver liggende. En ny kommer ind ad døren efter 3 s.
- Spilleren tåler 220 N·s. Slået ud betyder `Death01` og nyt forsøg på højst 1 s, uden menu.

**Port:** T9 er grøn. En bot, der spiller tilfældigt, slår mindst 5 modstandere ud på 5 minutter.

### S6 Bot, måling og start på loopet

- Testbotten spiller i tre stilarter: tilfældig, kun næver, og en der altid vælger den hurtigste vej til at slå modstanderen ud.
- `loop/maaling.json`: andel træf fra inventar, antal forskellige ting brugt på 5 min, hvor meget den stærkeste ting dominerer, sekunder uden hændelser, tid pr. modstander, afbrudte greb og tick-tid.
- Optag alle scenarier til `loop/anker/` og `loop/bedst/`. Lav grenen `bedst` og `git worktree add --detach spilbar bedst`. Uden `--detach` låser git grenen, og runderne kan ikke flettes ind.
- Skriv README, `SPIL.bat` og `SPILTEST.md`.

**Port:** hele afsnit 4 er opfyldt. Gå direkte til afsnit 10.

## 9. Selvtjek

Efter hvert trin, i denne rækkefølge:

```powershell
& $env:GODOT --headless --path game --import
& $env:GODOT --headless --fixed-fps 60 --path game res://tests/run_all.tscn
& $env:GODOT --path game res://tools/capture.tscn -- --scenario alle --ud loop/kandidat
& $env:GODOT --headless --path game res://tests/god_nok.tscn
```

Åbn de nye PNG-ark, og se på dem. Fejler noget, så ret det og begynd forfra.

| Test | Beviser |
| --- | --- |
| T1 Data | Alle `PropDef` består `validate()`, alle id'er i `breaks_into` findes, scenerne har de markører, grebet kræver, ingen ting slår svagere end `cross`, og ingen to har samme greb og samme to træk |
| T2 Kontrol | Tal for acceleration, stop, rul og input-buffer fra S1 holder |
| T3 Timing | Træffet sker præcis på `windup + swing` for hvert angreb. Et miss slæber ikke |
| T4 Slæb | Efter 15 slag og kast og modstanderens to: det ramte sted står aldrig stille, er hurtigst i træffet og går med slaget; tingen er aldrig stille, slæber med 3 til 60 % af svingets fart og rykker ikke op igen; en rullende stol i samme rum fortsætter |
| T5 Greb | Højst 15 ticks fra tryk til `HELD`, stående, i løb og under rul. Hænderne er højst 3 cm fra grebspunkterne i 95 % af tiden |
| T6 Stød | Kast og spark giver impuls inden for ±10 % af `mass * delta_v`, og reaktionen følger tærsklerne |
| T7 Brud | Ting går i stykker på det rigtige slag. Højst 150 vågne kroppe. Småstykker forsvinder efter 20 s |
| T8 Fæste | Holdetid inden for ±2 ticks. Slip midtvejs nulstiller. En krop på 75 kg ved 1,5 m/s river brandslukkeren løs |
| T9 Fald | 200 stød fra 8 retninger, hvoraf 50 baglæns over stolen: ingen NaN, ingen kropsdel under gulvet eller gennem væggen, ingen fart over 20 m/s, og alle rejser sig eller bliver liggende roligt |
| T10 Udholdenhed | 5 seeds × 18.000 ticks med tilfældigt input: ingen fejl, ingen ophobning af noder, og gennemsnitlig tick under 4 ms |
| T11 Hver ting (fase 1) | En bot griber hver eneste genstand, slår let og hårdt, kaster den på en modstander og ser, at begge træk udløses, og at den går i stykker på det rigtige slag. Ting med grebet `PUSH` skubbes og væltes i stedet |

For hvert angreb måler `capture` også: fødder i gulvet glider højst 6 cm fra start til træf, mindst 70 % af tingens bevægelse i svinget er vandret, og ingen knogle springer over 60° mellem to ticks uden for svinget.

**Du kan måle, men ikke afgøre, om det er sjovt.** Skriv aldrig, at spillet føles godt. Skriv, hvad målingerne og panelet viser. Den sidste dom er Frederiks.

## 10. Loopet

Hver fase bygges først og forbedres derefter runde for runde, til den er god nok eller ikke kan blive bedre af sig selv.

```
byg fasen → optag anker og bedst → god_nok
  FORTSÆT       → runde: bedøm → ret → afprøv → blind A/B → behold eller rul tilbage → god_nok
  SPRING        → runde med ét problem og en helt anden løsning → god_nok
  NÆSTE_FASE    → byg næste fase
  FÆRDIG / STOP → rapport
```

### Sådan kører du en runde

1. Kør `god_nok`, og vis hele linjen i samtalen. `/goal` kan kun se det, du viser.
2. Følg svaret:

| Svar | Betyder | Gør |
| --- | --- | --- |
| `FORTSÆT` | Ikke god nok endnu, eller Frederik har åbne punkter | `/loesoere-runde {"fase": F, "runde": N, "spring": false}` |
| `SPRING` | Tre runder i træk uden fremgang | Samme med `"spring": true`: ét problem, en grundlæggende anden løsning |
| `NÆSTE_FASE` | To paneler i træk over grænsen, eller plateau med mindst 65 på alle akser | Tag bedst som `fase-F-ok`, hæv `fase` i `config.json`, byg fasen, lav nyt `anker/` |
| `FÆRDIG` | Sidste fase er over grænsen | Afsnit 15 |
| `STOP_PLATEAU` | To spring gav heller intet, og det er sidste fase, eller en akse er under 65 | Afsnit 15, og skriv ærligt, hvad der mangler |
| `STOP_LOFT` | `MAKS_RUNDER` er brugt | Afsnit 15 |

`N` er antallet af linjer i `scores.jsonl` plus én. Svarer workflowet `AFBRUDT`, så prøv samme runde igen, højst tre gange.

### Hvad "god nok" er

`loop/config.json`:

```json
{"fase": 0, "til_fase": 2, "maks_runder": 24, "min_runder": 4, "gulv": 80, "snit": 85, "noedgulv": 65, "plateau": 3, "maks_spring": 2}
```

Et panel på tre, som ikke har lavet spillet, giver point på seks akser: kontrol, vægt, animation, rummet, variation og læsbarhed. Medianen tæller. Fasen er god nok, når to paneler i træk giver mindst 80 på hver akse og 85 i snit, alle tests er grønne, og der ingen åbne punkter er i `FEEDBACK.md`. Panelet bedømmer efter det, fasen skal kunne: fem ting i et gråt rum kan godt få topkarakter i fase 0.

En svaghed, der når plateau tidligt, stopper ikke byggeriet. De samme seks akser gælder i alle faser, så den skal stadig over 80, før spillet er `FÆRDIG`.

### Regler, der holder loopet ærligt

- **`god_nok` afgør.** Ingen agent må selv erklære noget færdigt, og ingen må rette i `god_nok.gd`, `config.json` eller gamle linjer i `scores.jsonl`. `fase` hæves kun efter `NÆSTE_FASE`.
- **Den, der retter, bedømmer aldrig.** Paneldeltagere og dommere er nye agenter i hver runde.
- **Ankeret er 40 point.** Fasens første build ligger ved siden af, så karaktererne ikke bare stiger med tiden.
- **Blind A/B.** Tre dommere vælger mellem X og Y uden at vide, hvad der er nyt. Er der ikke flertal for det nye, rulles det tilbage.
- **Højst to problemer pr. runde,** så man kan se, hvad der virkede.
- **`PROEVET.md` husker fejlslag.** Det samme prøves ikke to gange.
- **Frederiks punkter står alene i en runde** og kan kun falde på røde tests.
- Er der ingen fremgang, er mere af det samme ikke svaret. Derfor `SPRING`, og derfor et stop.

Kør `/workflow-authoring` én gang, før du retter i et workflow. Sæt gerne en mindre model på dommerne og på agenten, der afslutter runden, men ikke på panelet eller dem, der retter.

### Frederiks egen prøve

`SPILTEST.md` er én side, han kan svare ja eller nej på, når han har lyst. Et nej skrives som et punkt i `FEEDBACK.md`:

1. Havde jeg lyst til at fortsætte efter ti minutter uden noget mål?
2. Greb jeg af mig selv ud efter tingene frem for at bruge næverne?
3. Føltes stolen tungere end potteplanten?
4. Kunne jeg hver gang forstå, hvorfor jeg ramte eller missede?
5. Var det tilfredsstillende at rive brandslukkeren af væggen?
6. Snublede og faldt modstanderen troværdigt over stolen?
7. Grinede jeg mindst én gang?

Ender fase 0 i `STOP_PLATEAU` på aksen animation, så anbefal at gentage fase 0 i Unreal Engine 5.9. Skift aldrig engine selv.

## 11. Fase 1: Legerummet og alle genstande

**Byg i denne rækkefølge:**

1. De sidste greb og angreb, og de 32 træk i bilag B, hver med sin egen test.
2. Importøren fra `objects.csv` til `.tres` og T11.
3. **Genstandene.** Kør `/loesoere-genstande {"ids": [de 120 manglende], "alle": [alle 125]}`. Den bygger fire ad gangen parallelt, tester dem og lader en ny agent gætte hver ting ud fra et billede fra spillets kamera. Kan den ikke genkendes, bygges den om. Kør den igen med det, den returnerer i `mangler`, til listen er tom eller to kørsler i træk ikke flytter noget.
4. Modstandere, gæld og Legerum.
5. Loopet i afsnit 10.

**Sådan bliver 125 ting til 125 oplevelser**

- Hver ting har to træk, og ingen to har samme greb og samme par. En test håndhæver det.
- Trækket skal kunne ses oppefra uden tekst. Kan panelet ikke se det, findes det ikke.
- Rigtige mål i meter, tydelig silhuet, enkle materialer. Brug primitiver eller CC0-modeller, fx fra Kenney og Quaternius.
- Hver ting har sin egen lyd: materiale og størrelse styrer tonen.
- En ting, der ligner en anden i brug, laves om. Panelet må foreslå højst fem udskiftninger pr. runde.

**Resten af fasen**

- **En modstander er også en ting.** Er han svækket, kan han gribes på 0,5 s og kastes ind i alt det andet, som han så river ned.
- **Stoffer:** vand, strøm, glas og pulver. Vand og strøm giver stød, glas på gulvet gør fald værre, pulver skjuler. Skriv dem som én tabel over par, ikke som særtilfælde.
- **Modstandere:** Vagten blokerer med brede ting. Lagermanden løfter og kaster det tunge. Den bange løber og ringer efter hjælp. Højst to angriber ad gangen. Vil en modstander have en ting, ser han på den i mindst 60 ticks, før han når den.
- **Gælden:** alt, der smadres, trækkes fra. Det tæller dobbelt, når en modstander rammes med tingen. Hver gentagelse af samme type er det halve værd. Beløbet beregnes: `gæld = 70 % af det, rummet højst kan give med afskrivning`, rundet til hele hundreder. En test skal bevise, at den kan indfries uden dobbeltværdi.
- **Legerummet:** et lagerrum med alle 125 ting på hylder, sorteret efter sted, knap til nye modstandere, slowmotion til at studere slag.
- **Måling:** `user://telemetry.jsonl` tæller angreb pr. type, lokalt og uden persondata.

**Definition of Done, før loopet:** alle tests fra fase 0 er stadig grønne. T11 er grøn for alle ting, der er med. Mindst 90 % af tingene blev genkendt i første eller anden omgang. Nye tests dækker de 32 træk, stofparrene, højst to angribere og gælden.

**Loopets ekstra krav i fase 1:** testbotten, der altid vælger den hurtigste vej, bruger mindst 25 forskellige ting på 10 minutter, og ingen ting står for mere end 10 % af træfferne. Ellers kan variation højst få 60 point.

## 12. Fase 2: Kontoret

**Byg:** én helt færdig bane med grafik, lyd og chef.

```
+-----------------+----------------------+----------------------------+
| Printerrum      | Møderum              | 4 Chefkontor               |
| 7,7 x 6,4 m     | 9,1 x 6,4 m       dør|  battet på væggen          |
|            dør  |====== glasvæg =======|                       dør  |
+-----------------+----------------------+--------+-------------------+
| 1 Reception     | 2 Åbent kontor                | 3 Tekøkken        |
| 7,7 x 8 m    dør| 13,1 x 8 m                 dør| 7,7 x 8 m         |
+------indgang----+-------------------------------+-------------------+
```

- Hovedvejen går 1 → 2 → 3 → 4. Genvejen går fra 2 gennem glasvæggen, når nogen kastes igennem den. Printerrummet nås fra receptionen.
- Banen bruger alle 53 ting fra kontor og tekøkken, mindst to af de fleste. De øvrige 72 er i Legerummet, til deres egne steder bliver bygget.
- Mindst tre brugbare ting inden for 3 m, uanset hvor man står. Gange er mindst 2 m brede. En test måler begge dele på et gitter med 0,5 m.
- Ting inden for rækkevidde får en svag kant. Vægge mellem kamera og figur bliver gennemsigtige. Rodet bliver liggende.
- **Kvitteringen** printes til sidst: `1 kontorstol, brugt mod Kim fra Salg: 1.895 kr.`
- **Sidste slag** vises i slowmotion fra en lavere vinkel og kan gemmes som video.
- **Muzakken** kommer fra loftshøjttalere i rummet, bliver skæv, når de rammes, og dør, når de falder ned.
- **Chefen** sender andre frem og går efter battet. Når spilleren det først, er kampen kortere.
- Grafik: ét byggesæt med rigtige mål, højst 12 materialer, ét fast lys pr. rum.

**Definition of Done, før loopet:** banen kan gennemføres ad begge ruter af testbotten, gælden kan indfries på begge, der er stabile 60 fps ved 1080p på Frederiks maskine, og en eksporteret Windows-udgave starter uden Godot installeret.

Fase 3 (byggemarked, supermarked, storkøkken, møbelhus) og fase 4 får deres egen plan, når fase 2 er bestået.

## 13. Selvstændighed

- Stop aldrig for at spørge. Tag det bedste valg inden for de låste beslutninger, skriv én linje i `DECISIONS.md` (valg og grund), og fortsæt.
- Fejler samme port fem gange, så vælg den enkleste løsning, der består testen, og skriv den i `DECISIONS.md`. Loopet får fat i den senere. S2 og S3 er kernen: dér prøver du tre grundlæggende forskellige løsninger, før du går videre.
- Svæk aldrig en test for at få den grøn. Er en grænse forkert, så begrund ændringen i `DECISIONS.md`.
- Kun én agent ad gangen skriver i fælles kode. Genstande bygges parallelt, fordi hver agent kun skriver i sin egen mappe.
- Kun én agent ad gangen kører Godot i vindue eller importerer.
- Er `game-dev-partner`, `less-code-first`, `code-loop-excellence` eller `game-audio-designer` installeret, så brug dem. Ved uenighed gælder denne fil.

## 14. Grænser

**Ikke med:** skydevåben, åben verden, online, co-op, evnetræ, dialogscener, tilfældigt genererede baner, bygninger der kan rives helt ned, menuer før fase 2.

**Rør ikke:** filer uden for projektmappen, hemmeligheder, betalte tjenester. Slet ikke noget i `_incoming/`. Push ikke til en fjern-repo.

**Licenser:** skriv kilde, version og licens for alt fremmed i `THIRD_PARTY.md`. Kun CC0, MIT eller tilsvarende frit.

## 15. Aflevering

Den bedste udgave starter med `SPIL.bat`. `docs/RAPPORT.md` er højst én side: point pr. akse fra første til sidste runde, hvad der flyttede mest, hvad der blev prøvet uden held, og det svageste sted. Slut med tre linjer i chatten: hvorfor loopet stoppede, det svageste sted, og hvad Frederik skal gøre nu.

---

## Bilag A: de 125 genstande

117 kan både slås og kastes med. De otte med grebet `PUSH` skubbes, køres eller væltes. Pas gerne tal til i loopet, men behold reglen om greb og træk.

```csv
id;navn;sted;kg;greb;faeste;slag;kast_ms;traek;pris_kr
office_chair;Kontorstol;kontor;12;WIDE;NONE;4;7.8;ROLL+SPIN;1895
potted_plant;Potteplante;kontor;4;ONE_HAND;NONE;1;10.8;SHATTER+BLIND;249
metal_rod;Metalstang;kontor;2.5;LONG;CLIPS;8;12;SWEEP+DISARM;399
fire_extinguisher;Brandslukker;kontor;9;LONG;BRACKET;6;8.6;CLOUD+SPRAY;749
bookshelf;Reol;kontor;38;PUSH;BRACKET;1;0;TOPPLE+PIN;1299
fire_axe;Brandøkse;kontor;3.5;LONG;CASE;8;11.2;STICK+DISARM;899
monitor;Skærm;kontor;6;WIDE;CABLE;2;9.8;TETHER+SHATTER;1499
keyboard;Tastatur;kontor;1;ONE_HAND;CABLE;3;13.8;FAST+SPILL;299
whiteboard;Whiteboard;kontor;14;SHIELD;SCREWS;5;7.3;SHIELD+PIN;1199
water_jug;Vanddunk;kontor;19;OVERHEAD;NONE;1;6.4;WET+SLAM;189
printer;Printer;kontor;28;OVERHEAD;NONE;1;5.5;PAPER+SLAM;6495
trash_bin;Papirkurv;kontor;3;OVERHEAD;NONE;3;11.6;HOOD+SPILL;349
desk_lamp;Skrivebordslampe;kontor;2;ONE_HAND;CABLE;3;12.5;SHOCK+SHATTER;449
stapler;Hæftemaskine;kontor;0.8;ONE_HAND;NONE;6;14;FAST+STICKY;129
hole_punch;Hullemaskine;kontor;1.5;ONE_HAND;NONE;5;13.1;BLIND+SPILL;179
ring_binder;Ringbind;kontor;1.5;ONE_HAND;NONE;3;13.1;PAPER+FAST;49
desk_phone;Bordtelefon;kontor;1;ONE_HAND;CABLE;5;13.8;TETHER+NOISE;699
laptop;Bærbar;kontor;2;ONE_HAND;NONE;2;12.5;SHOCK+SLIDE;8999
coat_stand;Stumtjener;kontor;8;LONG;NONE;5;9;SWEEP+WRAP;799
umbrella;Paraply;kontor;0.7;LONG;NONE;4;14;SHIELD+REFLECT;199
framed_picture;Billede;kontor;3;SHIELD;CLIPS;1;11.6;HOOD+SHATTER;1250
wall_clock;Vægur;kontor;1.5;ONE_HAND;CLIPS;2;13.1;NOISE+SHATTER;349
server_unit;Serverenhed;kontor;22;WIDE;SCREWS;2;6;SHOCK+SLAM;24995
paper_shredder;Makulator;kontor;9;WIDE;CABLE;3;8.6;PAPER+TETHER;1899
projector;Projektor;kontor;4;ONE_HAND;SCREWS;2;10.8;BLIND+SHOCK;5495
desk_drawer;Skuffe;kontor;5;WIDE;NONE;3;10.3;SPILL+SHIELD;399
filing_cabinet;Arkivskab;kontor;45;PUSH;NONE;1;0;TOPPLE+SPILL;2495
partition;Skillevæg;kontor;16;SHIELD;CLIPS;4;6.9;SHIELD+TOPPLE;1799
flipchart;Flipover;kontor;7;LONG;NONE;4;9.3;PAPER+DOUBLE;999
trophy;Pokal;kontor;3;ONE_HAND;NONE;8;11.6;STUN+BAIT;1450
baseball_bat;Baseballbat;kontor;1;LONG;BRACKET;10;13.8;REFLECT+FAST;1250
golf_club;Golfkølle;kontor;0.5;LONG;NONE;4;14;REFLECT+SWEEP;1695
exercise_ball;Siddebold;kontor;1.5;OVERHEAD;NONE;3;13.1;BOUNCE+RETURN;249
cable_reel;Kabeltromle;kontor;6;ONE_HAND;NONE;4;9.8;TETHER+ROLL;399
cash_box;Pengekasse;kontor;4;ONE_HAND;NONE;4;10.8;BAIT+SPILL;599
globe;Globus;kontor;2;ONE_HAND;NONE;2;12.5;ROLL+STUN;499
aquarium;Akvarium;kontor;24;OVERHEAD;NONE;1;5.7;WET+SHATTER;2995
radiator;Radiator;kontor;26;WIDE;SCREWS;4;5.5;HOT+WET;2195
ceiling_speaker;Loftshøjttaler;kontor;3;ONE_HAND;CLIPS;3;11.6;NOISE+STUN;899
coffee_pot;Kaffekande;tekøkken;1.5;ONE_HAND;NONE;1;13.1;HOT+SHATTER;199
kettle;Elkedel;tekøkken;1.5;ONE_HAND;NONE;4;13.1;HOT+WET;299
microwave;Mikroovn;tekøkken;13;OVERHEAD;CABLE;2;7.6;SHOCK+NOISE;899
toaster;Brødrister;tekøkken;1.5;ONE_HAND;CABLE;3;13.1;HOT+TETHER;349
plate_stack;Tallerkenstabel;tekøkken;5;ONE_HAND;NONE;6;10.3;STACK+SHATTER;399
mug_tray;Krusbakke;tekøkken;4;WIDE;NONE;2;10.8;STACK+SPILL;299
cutlery_tray;Bestikbakke;tekøkken;3;WIDE;NONE;2;11.6;SPILL+DISARM;249
fridge;Køleskab;tekøkken;55;PUSH;NONE;1;0;TOPPLE+BAIT;4995
fridge_door;Køleskabsdør;tekøkken;9;SHIELD;SCREWS;5;8.6;SHIELD+REFLECT;1295
dish_rack;Opvaskestativ;tekøkken;5;WIDE;NONE;2;10.3;SHATTER+SPILL;199
fruit_bowl;Frugtskål;tekøkken;4;ONE_HAND;NONE;5;10.8;STACK+SPILL;179
soda_crate;Sodavandskasse;tekøkken;14;OVERHEAD;NONE;3;7.3;SHATTER+SPILL;219
anniversary_cake;Jubilæumskage;tekøkken;3;ONE_HAND;NONE;1;11.6;BLIND+BAIT;649
soda_maker;Danskvandsmaskine;tekøkken;2;ONE_HAND;NONE;4;12.5;SPRAY+WET;799
ladder;Stige;byggemarked;11;LONG;NONE;5;8;SPIN+DOUBLE;799
step_ladder;Trappestige;byggemarked;6;WIDE;NONE;5;9.8;SHIELD+PIN;499
shovel;Skovl;byggemarked;2;LONG;NONE;8;12.5;STUN+REFLECT;249
broom;Kost;byggemarked;1;LONG;NONE;3;13.8;DOUBLE+FAST;129
sledgehammer;Forhammer;byggemarked;6;LONG;NONE;12;9.8;SLAM+STUN;449
wrench;Svensknøgle;byggemarked;1.5;ONE_HAND;NONE;12;13.1;DISARM+STUN;229
hammer;Hammer;byggemarked;0.8;ONE_HAND;NONE;12;14;FAST+DISARM;149
crowbar;Koben;byggemarked;2.5;LONG;NONE;12;12;DISARM+STUN;199
paint_bucket;Malerspand;byggemarked;6;ONE_HAND;NONE;3;9.8;WET+BLIND;599
nail_box;Sømkasse;byggemarked;3;ONE_HAND;NONE;2;11.6;SPILL+STICK;159
chain;Kæde;byggemarked;4;LONG;NONE;10;10.8;WRAP+DISARM;349
garden_hose;Haveslange;byggemarked;5;ONE_HAND;NONE;8;10.3;WRAP+SPRAY;399
air_cylinder;Trykluftflaske;byggemarked;14;WIDE;NONE;2;7.3;SPRAY+SLIDE;1295
car_tire;Bildæk;byggemarked;10;OVERHEAD;NONE;8;8.3;ROLL+HOOD;899
plank;Planke;byggemarked;7;LONG;NONE;3;9.3;SPIN+STUN;99
pallet;Palle;byggemarked;20;SHIELD;NONE;3;6.3;SHIELD+DOUBLE;129
hand_truck;Sækkevogn;byggemarked;12;PUSH;NONE;6;0;ROLL+PIN;599
wheelbarrow;Trillebør;byggemarked;14;PUSH;NONE;5;0;ROLL+SPILL;699
toolbox;Værktøjskasse;byggemarked;8;ONE_HAND;NONE;4;9;SPILL+STUN;799
cement_bag;Cementsæk;byggemarked;25;OVERHEAD;NONE;1;5.6;CLOUD+SLAM;69
duct_tape;Gaffatape;byggemarked;0.4;ONE_HAND;NONE;5;14;STICKY+WRAP;89
traffic_cone;Kegle;byggemarked;2;OVERHEAD;NONE;6;12.5;HOOD+NOISE;149
work_light;Arbejdslampe;byggemarked;5;LONG;CABLE;3;10.3;SHOCK+BLIND;549
leaf_blower;Løvblæser;byggemarked;4;LONG;NONE;6;10.8;SPRAY+PAPER;1199
shopping_cart;Indkøbsvogn;supermarked;18;PUSH;NONE;8;0;ROLL+SLAM;1495
shopping_basket;Indkøbskurv;supermarked;1;ONE_HAND;NONE;4;13.8;HOOD+SPILL;99
frozen_salmon;Frossen laks;supermarked;5;LONG;NONE;5;10.3;SLIDE+STUN;499
leg_of_lamb;Lammekølle;supermarked;3;ONE_HAND;NONE;8;11.6;STUN+FAST;349
baguette;Baguette;supermarked;0.3;LONG;NONE;2;14;FAST+BAIT;25
canned_food;Konservesdåse;supermarked;0.5;ONE_HAND;NONE;8;14;BOUNCE+ROLL;15
oil_bottle;Olieflaske;supermarked;1;ONE_HAND;NONE;1;13.8;WET+SHATTER;89
flour_bag;Melpose;supermarked;2;ONE_HAND;NONE;1;12.5;CLOUD+BLIND;19
wine_bottle;Vinflaske;supermarked;1.3;ONE_HAND;NONE;2;13.3;SHATTER+STUN;129
egg_tray;Æggebakke;supermarked;2;ONE_HAND;NONE;6;12.5;STACK+WET;59
watermelon;Vandmelon;supermarked;6;OVERHEAD;NONE;1;9.8;HOOD+WET;45
price_sign;Tilbudsskilt;supermarked;3;SHIELD;CLIPS;3;11.6;SHIELD+SPIN;299
cash_register;Kasseapparat;supermarked;11;WIDE;CABLE;3;8;BAIT+SPILL;7995
mannequin_doll;Mannequin;supermarked;9;LONG;NONE;4;8.6;BAIT+DOUBLE;1195
freezer_lid;Fryserlåg;supermarked;7;SHIELD;NONE;4;9.3;SLIDE+SHIELD;899
hand_scanner;Håndscanner;supermarked;0.4;ONE_HAND;CABLE;4;14;TETHER+BLIND;1295
frying_pan;Stegepande;storkøkken;2;ONE_HAND;NONE;12;12.5;STUN+REFLECT;399
stock_pot;Stor gryde;storkøkken;8;OVERHEAD;NONE;6;9;HOOD+STUN;799
pot_lid;Grydelåg;storkøkken;1.5;ONE_HAND;NONE;8;13.1;SHIELD+RETURN;149
rolling_pin;Kagerulle;storkøkken;1.5;ONE_HAND;NONE;8;13.1;ROLL+FAST;129
pizza_peel;Pizzaspade;storkøkken;2;LONG;NONE;5;12.5;REFLECT+SLIDE;299
soup_kettle;Suppekedel;storkøkken;16;WIDE;NONE;2;6.9;HOT+BLIND;1299
meat_mallet;Kødhammer;storkøkken;1;ONE_HAND;NONE;12;13.8;SLAM+FAST;199
serving_tray;Serveringsbakke;storkøkken;1;ONE_HAND;NONE;6;13.8;REFLECT+RETURN;99
oven_rack;Ovnrist;storkøkken;2;SHIELD;NONE;5;12.5;HOT+SHIELD;249
stand_mixer;Røremaskine;storkøkken;10;WIDE;CABLE;4;8.3;SPIN+TETHER;4995
cream_siphon;Flødesifon;storkøkken;1;ONE_HAND;NONE;5;13.8;SPRAY+BLIND;499
food_trolley;Rullebord;storkøkken;20;PUSH;NONE;5;0;ROLL+STACK;1899
dummy_tv;Pap-fjernsyn;møbelhus;1;WIDE;NONE;1;13.8;HOOD+BAIT;39
floor_lamp;Standerlampe;møbelhus;5;LONG;CABLE;3;10.3;SHOCK+SWEEP;699
bar_stool;Barstol;møbelhus;6;WIDE;NONE;5;9.8;SPIN+DISARM;599
beanbag;Sækkestol;møbelhus;5;OVERHEAD;NONE;2;10.3;PIN+SPILL;799
rug;Tæppe;møbelhus;7;WIDE;NONE;4;9.3;WRAP+SLIDE;1499
mattress;Madras;møbelhus;14;SHIELD;NONE;6;7.3;SHIELD+BOUNCE;2999
mirror;Spejl;møbelhus;8;SHIELD;CLIPS;1;9;BLIND+SHATTER;899
pillow;Pude;møbelhus;0.6;ONE_HAND;NONE;3;14;CLOUD+FAST;149
coffee_table;Sofabord;møbelhus;16;OVERHEAD;NONE;3;6.9;DOUBLE+SLAM;1299
floor_vase;Gulvvase;møbelhus;8;OVERHEAD;NONE;1;9;SHATTER+STUN;999
dumbbell;Håndvægt;fitnesscenter;8;ONE_HAND;NONE;15;9;SLAM+ROLL;299
barbell;Vægtstang;fitnesscenter;14;LONG;NONE;12;7.3;SPIN+SLAM;1199
weight_plate;Vægtskive;fitnesscenter;10;WIDE;NONE;15;8.3;ROLL+SLAM;399
kettlebell;Kettlebell;fitnesscenter;12;ONE_HAND;NONE;15;7.8;SPIN+SLAM;449
medicine_ball;Medicinbold;fitnesscenter;5;OVERHEAD;NONE;10;10.3;BOUNCE+STUN;349
jump_rope;Sjippetov;fitnesscenter;0.3;ONE_HAND;NONE;10;14;WRAP+TETHER;99
resistance_band;Træningselastik;fitnesscenter;0.3;ONE_HAND;NONE;8;14;RETURN+TETHER;79
yoga_mat;Yogamåtte;fitnesscenter;1;LONG;NONE;4;13.8;WRAP+BOUNCE;199
punching_bag;Boksesæk;fitnesscenter;30;PUSH;SCREWS;6;0;STUN+RETURN;1499
sports_bottle;Drikkedunk;fitnesscenter;1;ONE_HAND;NONE;3;13.8;SPRAY+SLIDE;99
```

## Bilag B: de 32 træk

Hvert træk er én fil og bruges af flere ting. Tallene er startværdier.

| Træk | Virkning |
| --- | --- |
| `ROLL` | Ruller videre hen ad gulvet. Rammer den under knæhøjde med over 50 N·s, falder man altid |
| `SPIN` | Hårdt slag drejer hele vejen rundt og rammer alle omkring |
| `SWEEP` | Slaget rammer alle i buen, ikke kun den første |
| `FAST` | Optræk og opfølgning × 0,7; tre slag kan kædes |
| `SLAM` | Trykbølge: alle inden for 1,5 m får `STUMBLE` |
| `STUN` | Offeret svimler i 1,5 s og kan ikke slå |
| `DISARM` | Offeret taber det, han holder |
| `PIN` | Offeret holdes nede i 1,5 s |
| `TOPPLE` | Vælter over alle på den side, den skubbes mod |
| `HOOD` | Sætter sig over hovedet; blind i 4 s, til han får den af |
| `BLIND` | Offeret slår i blinde i 2 s |
| `CLOUD` | Sky i 5 s, som ingen kan se igennem |
| `PAPER` | Papir i luften i 4 s; modstandere i løb snubler |
| `WET` | Pyt på 2 m; alle i løb glider, også spilleren; leder strøm |
| `SHOCK` | Stød: offeret taber alt og svimler i 1 s; rammer alle i samme pyt |
| `HOT` | Offeret slipper og hopper væk; pletten på gulvet holder folk på afstand i 3 s |
| `SHATTER` | Splintrer ved første hårde træf; skår giver 30 N·s ekstra ved fald |
| `SPILL` | Taber småting; alle, der løber i dem, snubler |
| `SPRAY` | Hold for at sprøjte i op til 3 s; skubber baglæns |
| `WRAP` | Vikler sig om benene; offeret kan ikke flytte sig i 2 s |
| `TETHER` | Snoren river det, den sidder fast i, med sig og bliver til snubletråd |
| `STICK` | Hugger sig fast i træ og gips; vrides den fri, er næste slag 50 % hårdere |
| `STICKY` | Klæber til offeret; farten halveres i 4 s |
| `REFLECT` | Et rettidigt slag sender kastede ting retur |
| `RETURN` | Et kast, der rammer, kommer tilbage til hånden |
| `BOUNCE` | Springer videre til op til tre mål |
| `SLIDE` | Glider op til 8 m hen ad gulvet og tager benene |
| `STACK` | Kastes ét stykke ad gangen, op til seks |
| `DOUBLE` | Knækker i to, én til hver hånd |
| `SHIELD` | Blokerer forfra og kan stormes med |
| `NOISE` | Alle ser derhen i 2 s; den bange flygter |
| `BAIT` | Modstandere går efter tingen i stedet for dig |

## Bilag C: workflows

Afprøvet med simulerede agenter, ikke i Claude Code. Kontrollér dem med `/workflow-authoring`, før første kørsel.

`.claude/workflows/loesoere-runde.js`

```javascript
export const meta = {
  name: 'loesoere-runde',
  description: 'Én forbedringsrunde: bedøm, ret, afprøv, blind A/B, behold eller rul tilbage',
}

const { fase, runde, spring = false } = args
const AKSER = ['kontrol', 'vaegt', 'animation', 'rummet', 'variation', 'laesbarhed']
const FAELLES = `Projektets regler står i LOESOERE-BUILD-PLAN.md. Læs afsnit 3 (låste beslutninger) og 10 (loopet). Fase ${fase}, runde ${runde}.`
const RAMME = [
  'Fase 0 er et gråt rum med én modstander og fem ting. Grafik og mængde tæller ikke. Variation betyder her: hvor forskelligt opfører de fem ting sig?',
  'Fase 1 er et lagerrum med over 100 ting. Grafik tæller lidt. Variation betyder: føles tingene forskellige i brug? Viser maaling.json færre end 25 ting brugt på 10 minutter, eller står én ting for over 10 % af træfferne, gives højst 60 på variation.',
  'Fase 2 er en færdig bane. Alt tæller.',
][fase]
const tal = { type: 'number', minimum: 0, maximum: 100 }
const KRITIK = {
  type: 'object',
  required: ['akser', 'problemer'],
  properties: {
    akser: { type: 'object', required: AKSER, properties: Object.fromEntries(AKSER.map(a => [a, tal])) },
    problemer: {
      type: 'array',
      maxItems: 4,
      items: {
        type: 'object',
        required: ['akse', 'alvor', 'bevis', 'problem'],
        properties: {
          akse: { type: 'string', enum: AKSER },
          alvor: { type: 'integer', minimum: 1, maximum: 5 },
          bevis: { type: 'string' },
          problem: { type: 'string' },
        },
      },
    },
  },
}

phase('Bedøm')
const linser = [
  { id: 'krop', blik: 'Du er animator på kampspil. Se på vægt, optræk, hofter, fødder og fald.' },
  { id: 'rum', blik: 'Du er banedesigner. Se på, om inventaret inviterer til at blive brugt, og om rummet svarer igen.' },
  { id: 'spiller', blik: 'Du er en utålmodig spiller, der har set alt før. Se på gentagelser, døde sekunder og uklare træf.' },
]
const panel = (await pipeline(linser, l =>
  agent(`${FAELLES} ${l.blik} Du har ikke lavet spillet og må ikke læse kode eller tidligere bedømmelser.
Åbn alle ark i loop/bedst/ og loop/maaling.json. loop/anker/ er fasens første build og er pr. definition 40 på alle akser.
${RAMME}
Giv point 0-100 på hver akse. 80 betyder "ville ikke skille sig negativt ud i et købt spil". Uden bevis i et bestemt ark eller tal gives højst 60.
Nævn højst fire problemer, de værste først, hver med filnavn og billednummer eller måltal som bevis.`,
  { label: `panel ${l.id}`, schema: KRITIK }))).filter(Boolean)
if (panel.length < 2) return { status: 'AFBRUDT', grund: 'panelet svarede ikke' }

const median = xs => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const akser = Object.fromEntries(AKSER.map(a => [a, median(panel.map(p => p.akser[a]))]))
const svagest = [...AKSER].sort((a, b) => akser[a] - akser[b])
const opgaver = panel.flatMap(p => p.problemer)
  .sort((a, b) => b.alvor - a.alvor || svagest.indexOf(a.akse) - svagest.indexOf(b.akse))
  .slice(0, spring ? 1 : 2)
log(`Panel: ${AKSER.map(a => `${a} ${akser[a]}`).join(', ')}`)

phase('Ret')
const fb = await agent(`${FAELLES} Opret grenen runde-${runde} fra bedst. Er der åbne punkter ("- [ ]") i loop/FEEDBACK.md, så løs dem: de er Frederiks og vejer tungere end alt andet. Sæt ikke kryds endnu. Kør testene, og commit. Returnér, hvor mange punkter du løste; 0, hvis der ingen var.`,
  { label: 'Frederiks feedback', schema: { type: 'object', required: ['loest'], properties: { loest: { type: 'integer' } } } })
const hansRunde = Boolean(fb && fb.loest > 0) // hans ønsker prøves alene og kan ikke stemmes ned
for (const [i, o] of (hansRunde ? [] : opgaver).entries()) {
  await agent(`${FAELLES} Arbejd på grenen runde-${runde}. Løs dette problem og kun dette:
[${o.akse}, alvor ${o.alvor}] ${o.problem}
Bevis: ${o.bevis}
${spring ? 'De seneste runder gav intet. Justér ikke tal. Vælg en grundlæggende anden løsning, og læs loop/PROEVET.md for det, der allerede har fejlet.' : 'Prøv tal i data/ før kode. Læs loop/PROEVET.md, og gentag ikke noget, der har fejlet.'}
Svæk ingen test. Kør testene, og commit med det mål, du forventer at flytte.`,
  { label: `ret ${i + 1}: ${o.akse}` })
}

phase('Afprøv')
const x = runde % 2 === 0 ? 'kandidat' : 'bedst'
const y = x === 'kandidat' ? 'bedst' : 'kandidat'
const proeve = await agent(`${FAELLES} Ret intet. På grenen runde-${runde}: kør alle tests og testbotten, skriv loop/maaling-kandidat.json, og optag alle scenarier til loop/kandidat/ med samme seeds som loop/bedst/.
Læg derefter blinde kopier: loop/ab/X/ = ${x}, loop/ab/Y/ = ${y}. Ens filnavne, ingen spor af, hvad der er hvad.`,
  { label: 'afprøv', schema: { type: 'object', required: ['tests', 'fejl'], properties: { tests: { type: 'boolean' }, fejl: { type: 'array', items: { type: 'string' } } } } })

let for_ = 0, imod = 0
if (proeve && proeve.tests) {
  phase('Blind A/B')
  const stemmer = (await pipeline([1, 2, 3], n =>
    agent(`Sammenlign to udgaver af det samme kampspil: loop/ab/X/ og loop/ab/Y/. Åbn kun de to mapper. Læs ikke git, kode eller andre filer.
Hvilken vil du helst spille? Se på vægt, klarhed og hvor levende rummet er. Vælg "ens", hvis du ikke kan pege på en forskel.`,
    { label: `dommer ${n}`, schema: { type: 'object', required: ['valg', 'grund'], properties: { valg: { type: 'string', enum: ['X', 'Y', 'ens'] }, grund: { type: 'string' } } } }))).filter(Boolean)
  const kandidat = x === 'kandidat' ? 'X' : 'Y'
  for_ = stemmer.filter(s => s.valg === kandidat).length
  imod = stemmer.filter(s => s.valg !== kandidat && s.valg !== 'ens').length
}
const beholdt = Boolean(proeve && proeve.tests) && (for_ >= 2 || hansRunde)

phase('Afgør')
const linje = JSON.stringify({ fase, runde, tests: true, beholdt, spring, ab: [for_, imod], akser })
await agent(`${FAELLES} Afgørelsen er truffet: ${beholdt ? 'BEHOLD' : 'RUL TILBAGE'}. Omgør den ikke.
${beholdt
    ? `Flet runde-${runde} ind i bedst. Flyt loop/kandidat/ til loop/bedst/ og loop/maaling-kandidat.json til loop/maaling.json. Sæt kryds ved løste punkter i loop/FEEDBACK.md. Opdatér Frederiks udgave: git -C spilbar checkout --detach bedst, og importér spilbar/game.`
    : `Slet grenen runde-${runde} og loop/kandidat/. Skriv i loop/PROEVET.md, hvad der blev prøvet, og hvorfor det tabte: ${JSON.stringify(proeve ? proeve.fejl : ['afprøvningen svarede ikke'])}. Lad feedbackpunkter stå åbne.`}
Føj præcis denne linje til loop/scores.jsonl: ${linje}`, { label: beholdt ? 'behold' : 'rul tilbage' })

return { status: beholdt ? 'BEHOLDT' : 'RULLET TILBAGE', runde, akser, ab: `${for_} for, ${imod} imod`, opgaver: hansRunde ? ['Frederiks feedback'] : opgaver.map(o => o.problem) }
```

`.claude/workflows/loesoere-genstande.js`

```javascript
export const meta = {
  name: 'loesoere-genstande',
  description: 'Bygger genstande parallelt og gentager, til hver enkelt kan bruges og genkendes',
}

const del = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))
let rest = args.ids
const grunde = {}
const godkendt = []

for (let omgang = 1; omgang <= 4 && rest.length; omgang++) {
  phase(`Byg, omgang ${omgang}`)
  await pipeline(del(rest, 4), ids =>
    agent(`Læs afsnit 6 og 11 i LOESOERE-BUILD-PLAN.md. Byg disse genstande: ${ids.join(', ')}.
Data står i data/objects.csv. Skriv kun i game/props/<id>/ og game/data/props/<id>.tres. Kør ikke Godot: andre arbejder samtidig.
Hver genstand skal have rigtige mål, tydelig silhuet oppefra, grebspunkter, knækket udgave og synligt slid før bruddet.
${ids.filter(i => grunde[i]).map(i => `${i} blev afvist: ${grunde[i]}`).join('\n')}`,
    { label: ids.join(', ') }))

  phase(`Kontrol, omgang ${omgang}`)
  const k = await agent(`Importér projektet, og kør T1 og T11 for: ${rest.join(', ')}. Ret intet.
Lav derefter ark med 12 af dem, der bestod, set fra spillets kamera og nummereret 1-12 i blandet rækkefølge, uden navne, i loop/genkend/.
Returnér fejl pr. id, og for hvert ark filnavn og id'er i nummerorden.`,
  { label: 'import og test', schema: {
    type: 'object', required: ['fejl', 'ark'], properties: {
      fejl: { type: 'array', items: { type: 'object', required: ['id', 'grund'], properties: { id: { type: 'string' }, grund: { type: 'string' } } } },
      ark: { type: 'array', items: { type: 'object', required: ['fil', 'ids'], properties: { fil: { type: 'string' }, ids: { type: 'array', items: { type: 'string' } } } } },
    } } })
  if (!k) continue
  for (const f of k.fejl) grunde[f.id] = f.grund

  phase(`Genkend, omgang ${omgang}`)
  const svar = await pipeline(k.ark, a =>
    agent(`Åbn ${a.fil}. Åbn intet andet. Skriv for hvert nummer, hvilken genstand det er. Vælg kun id'er fra denne liste: ${[...args.alle].sort().join(', ')}.`,
    { label: `genkend ${a.fil}`, schema: { type: 'object', required: ['gaet'], properties: { gaet: { type: 'array', items: { type: 'object', required: ['nr', 'id'], properties: { nr: { type: 'integer' }, id: { type: 'string' } } } } } } }))
  k.ark.forEach((a, i) => a.ids.forEach((id, j) => {
    const g = svar[i] && svar[i].gaet.find(v => v.nr === j + 1)
    if (g && g.id === id) { godkendt.push(id); delete grunde[id] }
    else grunde[id] = g ? `blev forvekslet med ${g.id}` : 'blev ikke genkendt'
  }))
  rest = rest.filter(id => !godkendt.includes(id))
  log(`Godkendt ${godkendt.length} af ${args.ids.length}. Mangler ${rest.length}.`)
}

return { godkendt: godkendt.length, mangler: rest.map(id => ({ id, grund: grunde[id] })) }
```

## Bilag D: `god_nok.gd`

Afprøvet i Godot 4.8. Lav selv `god_nok.tscn` med scriptet på roden.

```gdscript
extends Node
## Den eneste, der afgør, om loopet kører videre. Agenter må ikke vurdere det selv.
const AKSER: Array[String] = ["kontrol", "vaegt", "animation", "rummet", "variation", "laesbarhed"]

static func er_god(r: Dictionary, gulv: float, snit: float) -> bool:
	if not r.get("tests", false):
		return false
	var sum := 0.0
	for a in AKSER:
		var v := float((r.get("akser", {}) as Dictionary).get(a, 0.0))
		if v < gulv:
			return false
		sum += v
	return sum / AKSER.size() >= snit

static func afgoer(alle: Array, cfg: Dictionary, fase: int, aaben_feedback: int) -> Array:
	var f := alle.filter(func(r: Dictionary) -> bool: return int(r.fase) == fase)
	var sidste_fase := fase >= int(cfg.til_fase)
	if f.size() >= int(cfg.min_runder) and aaben_feedback == 0 \
			and er_god(f[-1], float(cfg.gulv), float(cfg.snit)) and er_god(f[-2], float(cfg.gulv), float(cfg.snit)):
		return ["FÆRDIG" if sidste_fase else "NÆSTE_FASE", "to paneler i træk over grænsen"]
	if alle.size() >= int(cfg.maks_runder):
		return ["STOP_LOFT", "%d runder brugt" % alle.size()]
	var uden := 0
	var spring := 0
	for i in range(f.size() - 1, -1, -1):
		if f[i].get("beholdt", false):
			break
		uden += 1
		spring += 1 if f[i].get("spring", false) else 0
	if spring >= int(cfg.maks_spring):
		if not sidste_fase and er_god(f[-1], float(cfg.noedgulv), float(cfg.noedgulv)):
			return ["NÆSTE_FASE", "plateau, men over nødgulvet; svagheden følger med"]
		return ["STOP_PLATEAU", "%d spring uden fremgang" % spring]
	if uden >= int(cfg.plateau):
		return ["SPRING", "%d runder i træk uden fremgang" % uden]
	return ["FORTSÆT", "åben feedback: %d" % aaben_feedback if aaben_feedback > 0 else "ikke god nok endnu"]

func _ready() -> void:
	var rod := ProjectSettings.globalize_path("res://").path_join("../loop").simplify_path()
	var cfg: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(rod.path_join("config.json")))
	var alle: Array = []
	for l in FileAccess.get_file_as_string(rod.path_join("scores.jsonl")).split("\n", false):
		alle.append(JSON.parse_string(l))
	var aaben := FileAccess.get_file_as_string(rod.path_join("FEEDBACK.md")).count("- [ ]")
	var svar := afgoer(alle, cfg, int(cfg.fase), aaben)
	if not alle.is_empty():
		print("SENESTE: ", JSON.stringify(alle[-1]))
	print("GOD_NOK: %s | fase %d | runde %d af %d | %s" % [svar[0], int(cfg.fase), alle.size(), int(cfg.maks_runder), svar[1]])
	get_tree().quit(0)
```
