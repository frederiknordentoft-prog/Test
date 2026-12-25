extends PropTrait
## Ouch: whoever it hits lets go of everything and jumps away, and the floor there is too hot to stand on for three seconds.

const RADIUS := 0.8
const LIFE_S := 3.0
const BEFORE_HIM := 0.45       ## so far it comes out towards whoever struck him, who must not stand in it, m


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if not once() and thrown:
		return
	victim.hop_from(victim.body_at() - e.direction)
	# the rest of it lies on the far side of him, as far as there is floor
	var from := victim.body_at() + Vector3.UP * 0.3
	var way := e.direction * (RADIUS * 2.0 - BEFORE_HIM)
	var wall := prop.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + way, Layers.WORLD))
	var beyond := from.distance_to(wall["position"]) if not wall.is_empty() else way.length()
	var spot := _scald(victim.body_at() + e.direction * (beyond - BEFORE_HIM) * 0.5, (beyond + BEFORE_HIM) * 0.5, e.point)
	spot.spare(victim)             # he is on his way already, and through it


func on_ground_hit(point: Vector3, _impulse: float) -> void:
	if once():
		_scald(prop.global_position, RADIUS, point)


func _scald(at: Vector3, r: float, seen: Vector3) -> FloorPatch:
	fired(seen)
	return FloorPatch.lay(room(), FloorPatch.Kind.HOT, at, r, {"life": LIFE_S})
