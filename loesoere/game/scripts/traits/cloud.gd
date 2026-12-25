extends PropTrait
## A cloud for five seconds that nobody can see through.

func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if thrown and once():
		Cloud.puff(room(), e.point, 1.7, 5.0)
		victim.blind_for(2.0)
		ImpactFx.face_dirt(victim, Defs.Mat.PAPER)
		fired(e.point)


func on_ground_hit(point: Vector3, _impulse: float) -> void:
	if once():
		Cloud.puff(room(), point, 1.7, 5.0)
		fired(point)


func on_break(at: Vector3, _v: Vector3) -> void:
	if once():
		Cloud.puff(room(), at, 2.0, 5.0)
		fired(at)
