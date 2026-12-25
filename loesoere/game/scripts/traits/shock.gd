extends PropTrait
## Current: whoever it hits lets go of everything and shakes for a second, and so does everybody in the same water. In
## flight it gives it to the water it comes down in.

func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if not once() and thrown:
		return
	Substances.shake(victim)
	Substances.power(room(), victim.body_at(), e.attacker, prop, victim)
	fired(e.point)


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	_to_earth()


## It may have slid into the water.
func on_rest() -> void:
	_to_earth()


func _to_earth() -> void:
	if not _once_done and Substances.power(room(), prop.global_position, prop.instigator, prop) > 0 and once():
		fired(prop.global_position)
