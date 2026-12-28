class_name Ledger
extends Node
## What he owes the firm. Everything that goes to pieces is taken off, twice over when it does so on somebody, and half
## as much each time another of the same kind goes. One in every room; it finds the prices in the definitions.

const SHARE := 0.7                 ## of what the room can give at most, without counting anything twice
const ROUND_TO := 100
const ON_HIM := 30                 ## ticks after the blow it still counts as gone to pieces on him

signal paid(what: PropDef, who: Actor, kr: int, twice: bool)
signal settled                     ## nothing left to pay

var owed := 0
var left := 0
var _gone := {}                    ## id -> how many of them have gone to pieces
var _hit := {}                     ## instance id of a thing -> whom it struck last, and when


func _ready() -> void:
	add_to_group("ledger")
	Events.prop_broken.connect(_on_broken)
	Events.hit_landed.connect(_on_hit)


## `ids`: everything that stands in the room, one entry each.
func open(ids: Array) -> void:
	owed = debt_for(ids)
	left = owed
	_gone.clear()
	_hit.clear()


## Everything stands there again, but what he has paid is paid: the next one of each kind is the first.
func again() -> void:
	_gone.clear()
	_hit.clear()


## What the next one of its kind is worth when `gone` of them have gone already.
static func worth(price: int, gone: int, twice: bool) -> int:
	return roundi(price * pow(0.5, gone)) * (2 if twice else 1)


## All of it smashed, nobody hit.
static func most(ids: Array) -> int:
	var seen := {}
	var sum := 0
	for id: StringName in ids:
		sum += worth(PropRegistry.get_def(id).price_kr, int(seen.get(id, 0)), false)
		seen[id] = int(seen.get(id, 0)) + 1
	return sum


## Rounded down to a whole hundred, so it can always be paid.
static func debt_for(ids: Array) -> int:
	return int(most(ids) * SHARE / ROUND_TO) * ROUND_TO


func _on_hit(e: HitEvent) -> void:
	if e.prop and e.victim is Opponent and not (e.victim as Opponent).kind.dummy and not e.jet:
		_hit[e.prop.get_instance_id()] = [e.victim, Engine.get_physics_frames()]


## Part of the shop itself has gone: that is what he is there for, too. `what`: its name and price, and an id of its own, so it pays
## half as much when it has been put up again and goes once more.
func fell(what: PropDef) -> void:
	_pays(what, null, false)


func _on_broken(p: Node3D, _by: Node3D) -> void:
	var last: Array = _hit.get(p.get_instance_id(), [null, -1000])
	var who: Variant = last[0]
	_hit.erase(p.get_instance_id())
	_pays((p as Prop).def, who as Actor if is_instance_valid(who) else null, Engine.get_physics_frames() - int(last[1]) <= ON_HIM)


func _pays(d: PropDef, who: Actor, twice: bool) -> void:
	var kr := worth(d.price_kr, int(_gone.get(d.id, 0)), twice)
	_gone[d.id] = int(_gone.get(d.id, 0)) + 1
	var had := left
	left = maxi(left - kr, 0)
	paid.emit(d, who, kr, twice)
	if had > 0 and left == 0:
		settled.emit()
