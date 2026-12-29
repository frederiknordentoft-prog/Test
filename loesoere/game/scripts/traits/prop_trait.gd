class_name PropTrait
extends RefCounted
## What a thing can do. One file per trait in this folder, named after it; several things share each one.

const EARLY := 6               ## ticks before the swing begins that on_swing is called from
const BLOW := 30               ## within so many ticks of a blow the thing has gone to pieces from it, if it does

var id: StringName
var prop: Prop
var on_light := true          ## false: only heavy blows and throws set it off
var zone := 0                 ## where on him it works, and so where he goes with it: 1 the head, -1 the legs, 0 wherever he points
var _once_done := false       ## it has shown itself in this flight
var _once_at := -BLOW

static var _scripts := {}


static func clear() -> void:
	_scripts.clear()


static func make(trait_id: StringName) -> PropTrait:
	if not _scripts.has(trait_id):
		var path := "res://scripts/traits/%s.gd" % String(trait_id).to_lower()
		_scripts[trait_id] = load(path) if ResourceLoader.exists(path) else null
	if _scripts[trait_id] == null:
		return null
	var t := (_scripts[trait_id] as GDScript).new() as PropTrait
	t.id = trait_id
	return t


func setup() -> void: pass
func tick(_delta: float) -> void: pass
func on_taken(_by: Node3D) -> void: _once_done = false
func on_launched(_v: Vector3) -> void: _once_done = false
## About to leave his hand with speed `v` and turning `w`. True when the trait throws something itself and he keeps this.
func launches(_by: Actor, _v: Vector3, _w: Vector3) -> bool:
	_once_at = -BLOW
	return false
## Every tick from a little before the swing until it lands, with the thing in his hands.
func on_swing(_by: Actor, _heavy: bool) -> void: _once_at = -BLOW
## The tick the blow lands, after everybody it hit has had it; `hits` 0: nobody was there.
func on_contact(_by: Actor, _hits: int, _heavy: bool) -> void: pass
## Worn out it does not go to pieces: its first part stays in the one hand, its second goes to the other.
func splits() -> bool: return false
func on_rest() -> void: pass
## Somebody has fallen over it, with his legs against it.
func on_wedged() -> void: pass
func on_hit(_e: HitEvent, _victim: Actor, _thrown: bool) -> void: pass
func on_ground_hit(_point: Vector3, _impulse: float) -> void: pass
func on_break(_at: Vector3, _v: Vector3) -> void: pass
## True when the trait has dealt with the blow itself.
func on_struck(_e: HitEvent) -> bool: return false
## A body going `dir` has knocked it off the wall. `by`: who threw him.
func on_bumped(_dir: Vector3, _by: Node3D, _thrown := false) -> void: pass
func hits_all(_heavy: bool) -> bool: return false
## Held between a blow and `by`: true when the blow stops at the thing.
func blocks(_e: HitEvent, _by: Actor) -> bool: return false
func strike_bonus() -> float: return 1.0
## Holding the attack button does something else than a heavy blow. True while it goes on.
func hold(_by: Actor, _delta: float) -> bool: return false
func can_hold() -> bool: return false
## And for how long yet, s; -1: it is not held down at all.
func runs_s() -> float: return -1.0
## It is loaded: he has it up and pointed for as long as he has it, and the button does not strike with it.
func points() -> bool: return false
## So many shots are left in it; -1: it does not shoot.
func shots() -> int: return -1
## Where he points it meanwhile (world). INF: straight ahead, as high as a face.
func aims_at() -> Vector3: return Vector3.INF
## And so far he has to bring it nearer to get there.
func brought() -> Vector3: return Vector3.ZERO
## So far round from where he aims he swings the whole of himself, radians,
func turned() -> float: return 0.0
## and whether he bends down to get to what is low.
func stoops() -> bool: return true


## True the first time in a flight or a blow, and not for what comes of it: the floor it falls to, going to pieces.
func once() -> bool:
	var now := Engine.get_physics_frames()
	if _once_done or now - _once_at < BLOW:
		return false
	_once_at = now
	_once_done = prop.holder == null
	return true


## The trait showed itself; tests and measurements count these.
func fired(at: Vector3) -> void:
	Events.trait_fired.emit(prop, id, at)


## Everybody within `r` of `at` on the floor, nearest first.
func around(at: Vector3, r: float, but: Array = []) -> Array[Actor]:
	var out: Array[Actor] = []
	for n in prop.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if not a in but and not a.dead and (a.body_at() - at).slide(Vector3.UP).length() < r:
			out.append(a)
	out.sort_custom(func(a: Actor, b: Actor) -> bool: return a.body_at().distance_squared_to(at) < b.body_at().distance_squared_to(at))
	return out


func room() -> Node3D:
	return prop.get_tree().get_first_node_in_group("room") as Node3D
