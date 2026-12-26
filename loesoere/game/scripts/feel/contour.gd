class_name Contour
extends Node
## A dark line round whoever is in the fight and what he has in his hands, also where he stands in front of somebody else:
## in a crowd it says where the one ends and the next begins. One who is out has none, and sinks into the floor.

const INK := Color(0.06, 0.06, 0.09)
const WIDE_M := 0.02
const HIS_M := 0.028             ## the player's
const THING_M := 0.012           ## and a thing's: it has hard edges, and there a wide one comes apart
static var _lines := {}
var who: Actor
var _has: Array[Prop] = []       ## what the line is round now, beside himself


func _init(a: Actor) -> void:
	who = a


static func clear() -> void:
	_lines.clear()


func _ready() -> void:
	_round(who.body, HIS_M if who is Player else WIDE_M)


func _process(_delta: float) -> void:
	var has: Array[Prop] = []
	for p: Prop in [who.held, who.body.spare]:
		if is_instance_valid(p):
			has.append(p)
	if who is Opponent and who.dead:
		_round(who.body)
		has.clear()
		set_process(false)
	for p: Variant in _has:
		if is_instance_valid(p) and not p in has:
			_round(p)
	for p in has:
		if not p in _has:
			_round(p, THING_M)
	_has = has


## None at all if `wide` is 0.
func _round(what: Node, wide := 0.0) -> void:
	for n in what.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		mi.material_overlay = _line(wide) if wide > 0.0 and not _glass(mi) else null


## One can see into it, and there the line would be a black wall behind.
static func _glass(mi: MeshInstance3D) -> bool:
	return range(mi.mesh.get_surface_count() if mi.mesh else 0).any(func(i: int) -> bool:
		var m := mi.get_active_material(i) as BaseMaterial3D
		return m != null and m.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED)


static func _line(wide: float) -> StandardMaterial3D:
	if not _lines.has(wide):
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = INK
		m.cull_mode = BaseMaterial3D.CULL_FRONT
		m.grow = true
		m.grow_amount = wide
		_lines[wide] = m
	return _lines[wide]
