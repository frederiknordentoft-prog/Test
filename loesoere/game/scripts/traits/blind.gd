extends PropTrait
## Soil, light or cream in the face: strikes blindly for two seconds.

func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if not once() and thrown:
		return
	victim.blind_for(2.0)
	ImpactFx.face_dirt(victim, prop.def.material)
	fired(e.point)
