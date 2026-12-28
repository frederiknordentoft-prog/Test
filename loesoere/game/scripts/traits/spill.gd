extends PropTrait
## Small things all over the floor, in its own colour: whoever runs into them trips. Twice, and it is empty.

const RADIUS := 0.9
const LIFE_S := 20.0
const FLOOR := Color(0.52, 0.53, 0.54)
var _left := 2


func _init() -> void:
	on_light = false


func on_hit(_e: HitEvent, victim: Actor, _thrown: bool) -> void:
	_spill(victim.body_at())


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	_spill(prop.global_position)


func on_break(at: Vector3, _v: Vector3) -> void:
	_spill(at)


func _spill(at: Vector3) -> void:
	if _left <= 0 or not once():
		return
	_left -= 1
	var patch := FloorPatch.lay(room(), FloorPatch.Kind.LITTER, at, RADIUS, {"life": LIFE_S, "color": _color(), "prop_id": prop.def.id})
	if patch and prop.instigator is Actor:
		patch.spare(prop.instigator as Actor)      # he sees what he does, and gets after the one he struck without tripping in it at once
	fired(at)


## The one of its colours that is seen best on the floor. Red or brown and dark it is not: small dark red spots are blood.
func _color() -> Color:
	var best := ImpactFx.COLOR[prop.def.material] as Color
	var most := 0.0
	for n in prop.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		for i in mi.mesh.get_surface_count() if mi.mesh and mi.is_visible_in_tree() else 0:
			var m := mi.get_active_material(i) as StandardMaterial3D
			if m and like_blood(m.albedo_color):
				continue
			var off := Vector3(m.albedo_color.r - FLOOR.r, m.albedo_color.g - FLOOR.g, m.albedo_color.b - FLOOR.b).length() + m.albedo_color.s * 0.5 if m else 0.0
			if off > most:
				most = off
				best = m.albedo_color
	return best


static func like_blood(c: Color) -> bool:
	return c.s > 0.3 and c.v < 0.85 and (c.h * 360.0 < 26.0 or c.h * 360.0 > 330.0)
