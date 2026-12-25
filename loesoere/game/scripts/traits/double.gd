extends PropTrait
## Breaks in two: worn out in his hands he has one in each, thrown it does it on whatever it strikes first.

var _thrown := false


func splits() -> bool:
	return true


func on_taken(_by: Node3D) -> void:
	_thrown = false


func launches(_by: Actor, _v: Vector3, _w: Vector3) -> bool:
	_thrown = true
	return false


func on_hit(e: HitEvent, _victim: Actor, thrown: bool) -> void:
	if thrown and _thrown:
		prop.break_after(e.hitstop)


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	if _thrown:
		prop.break_after(1)


func on_break(at: Vector3, _v: Vector3) -> void:
	fired(at)
