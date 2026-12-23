class_name PropTrait
extends RefCounted
## What a thing can do. One file per trait in this folder, named after it; several things share each one.

var id: StringName
var prop: Prop
var on_light := true          ## false: only heavy blows and throws set it off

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
func on_taken(_by: Node3D) -> void: pass
func on_launched(_v: Vector3) -> void: pass
func on_rest() -> void: pass
## Somebody has fallen over it, with his legs against it.
func on_wedged() -> void: pass
func on_hit(_e: HitEvent, _victim: Actor, _thrown: bool) -> void: pass
func on_ground_hit(_point: Vector3, _impulse: float) -> void: pass
func on_break(_at: Vector3, _v: Vector3) -> void: pass
## True when the trait has dealt with the blow itself.
func on_struck(_e: HitEvent) -> bool: return false
## A body going `dir` has knocked it off the wall. `by`: who threw him.
func on_bumped(_dir: Vector3, _by: Node3D) -> void: pass
func hits_all(_heavy: bool) -> bool: return false
## Held between a blow and `by`: true when the blow stops at the thing.
func blocks(_e: HitEvent, _by: Actor) -> bool: return false
func strike_bonus() -> float: return 1.0
## Holding the attack button does something else than a heavy blow. True while it goes on.
func hold(_by: Actor, _delta: float) -> bool: return false
func can_hold() -> bool: return false


## The trait showed itself; tests and measurements count these.
func fired(at: Vector3) -> void:
	Events.trait_fired.emit(prop, id, at)


func room() -> Node3D:
	return prop.get_tree().get_first_node_in_group("room") as Node3D
