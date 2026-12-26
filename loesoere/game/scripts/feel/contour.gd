class_name Contour
extends Node
## A dark line round whoever is in the fight and what he has in his hands, also where he stands in front of somebody else:
## in a crowd it says where the one ends and the next begins. One who is out has none, and sinks into the floor.

const INK := Color(0.06, 0.06, 0.09)
const HIS := Color(0.95, 0.72, 0.15)      ## the player's own colour
const WIDE_M := 0.02
const HIS_M := 0.028             ## the player's
const THING_M := 0.012           ## and a thing's: it has hard edges, and there a wide one comes apart
const VEIL := 0.4                ## so much of him is still seen over the thing that is chosen behind him
const LIGHT := Color(1.0, 0.95, 0.82)
const LIGHT_M := 0.02            ## the player's own thing has a light one, and the dark one outside that: one sees it against his
								## yellow, against a black guard and against any floor, and so where it strikes
const BEHIND := 1.0001           ## and they are drawn some 4 cm further off, or they would lie over his fingers
const SWUNG := 2                 ## what the thing in his hands is in the stencil; AimMark has 1 and 3
static var _lines := {}
var who: Actor
var _has: Array[Prop] = []       ## what the line is round now, beside himself


func _init(a: Actor) -> void:
	who = a


static func clear() -> void:
	_lines.clear()


func _ready() -> void:
	_round(who.body, _line(HIS_M if who is Player else WIDE_M))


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
			_round(p, _double() if who is Player else _line(THING_M))
	_has = has


## None at all without a `line`.
func _round(what: Node, line: BaseMaterial3D = null) -> void:
	for n in what.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		mi.material_overlay = line if not _glass(mi) else null


## One can see into it, and there the line would be a black wall behind.
static func _glass(mi: MeshInstance3D) -> bool:
	return range(mi.mesh.get_surface_count() if mi.mesh else 0).any(func(i: int) -> bool:
		var m := mi.get_active_material(i) as BaseMaterial3D
		return m != null and m.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED)


static func _line(wide: float) -> BaseMaterial3D:
	if not _lines.has(wide):
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = INK
		m.cull_mode = BaseMaterial3D.CULL_FRONT
		m.grow = true
		m.grow_amount = wide
		if wide != THING_M:
			m.next_pass = AimMark.over_it(Color(HIS if wide == HIS_M else INK, VEIL))
		_lines[wide] = m
	return _lines[wide]


## The light one and the dark one outside it. They go round the whole of the thing and not round each of its parts, or a tray of
## forks is nothing but lines.
static func _double() -> BaseMaterial3D:
	if not _lines.has(SWUNG):
		var parts := AimMark.over(Color(LIGHT, 0.0), BaseMaterial3D.STENCIL_FLAG_WRITE, BaseMaterial3D.STENCIL_COMPARE_ALWAYS, SWUNG)
		var last := parts
		for l: Array in [[INK, LIGHT_M + THING_M], [LIGHT, LIGHT_M]]:
			var m := AimMark.over(l[0], BaseMaterial3D.STENCIL_FLAG_READ, BaseMaterial3D.STENCIL_COMPARE_NOT_EQUAL, SWUNG)
			m.cull_mode = BaseMaterial3D.CULL_DISABLED      # the inside alone leaves gaps at every edge of a box
			m.use_z_clip_scale = true
			m.z_clip_scale = BEHIND
			m.grow = true
			m.grow_amount = l[1]
			m.render_priority = last.render_priority + 1
			last.next_pass = m
			last = m
		_lines[SWUNG] = parts
	return _lines[SWUNG]
