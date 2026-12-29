class_name PropDef
extends Resource
@export var id: StringName
@export var display_name := ""
@export var mass_kg := 1.0
@export var grip := Defs.Grip.ONE_HAND
@export var held_as := &""             ## carried in "carry_<held_as>" and thrown with "throw_<held_as>". Empty: as its grip says
@export var round_grip := false       ## the same all the way round: the hand takes the side it gets to
@export var winds := false            ## limp and long: with WRAP all of it is round the legs of whoever it hit, and out of the hands
@export var material := Defs.Mat.WOOD
@export var anchor := Defs.Anchor.NONE
@export var anchor_hold_s := 0.0     ## holdetid før den slipper; 0 når anchor er NONE
@export var anchor_break_ns := 0.0   ## stød, der river den løs uden holdetid
@export var durability_hits := 1
@export var bite := 1.0              ## how much worse it is to be hit with than its momentum says: hard and narrow above 1, soft and broad below
@export var tough := 0.0             ## how much of a beating it takes when that is not what its material does, see Harm.TAKES. 0: as its material
@export var tears := 1.0             ## how much more easily than its weight it takes a limb off
@export var shove := 0.0             ## how hard it moves him for its momentum when that is more than it hurts: 0 is as bite says
@export var traits: Array[StringName] = []  ## id'er fra bilag B
@export var light: AttackDef
@export var heavy: AttackDef
@export var throw_speed_ms := 8.0
@export var breaks_into: Array[StringName] = []  ## id'er i PropRegistry, aldrig PackedScene
@export var price_kr := 0

## The traits that do something else than a hard blow while the button is held down.
const HELD_DOWN: Array[StringName] = [&"SPRAY", &"SAW", &"SALVO", &"REAP", &"FIRE"]

func can_be_held_down() -> bool:
	return traits.any(func(t: StringName) -> bool: return t in HELD_DOWN)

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
