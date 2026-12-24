extends PropTrait
## A cloud for five seconds that nobody can see through.

func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if thrown:
		Cloud.puff(room(), e.point, 1.7, 5.0)
		victim.blind_for(2.0)
		ImpactFx.face_dirt(victim, Defs.Mat.PAPER)
		fired(e.point)


func on_ground_hit(point: Vector3, impulse: float) -> void:
	if prop.state == Defs.PropState.THROWN and impulse > prop.mass * 3.5 and not _spent:
		_spent = true
		Cloud.puff(room(), point, 1.7, 5.0)
		fired(point)

var _spent := false


func on_taken(_by: Node3D) -> void:
	_spent = false


func on_break(at: Vector3, _v: Vector3) -> void:
	Cloud.puff(room(), at, 2.0, 5.0)
	fired(at)
