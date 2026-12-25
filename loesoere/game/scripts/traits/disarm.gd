extends PropTrait
## The victim drops what is in the hands, and the arm goes numb: the next blow is off.

var _done := false            ## once for each throw


func on_taken(_by: Node3D) -> void:
	_done = false


func on_launched(_v: Vector3) -> void:
	_done = false


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if _done:
		return
	_done = thrown
	victim.drop_item()
	victim.interrupt()
	fired(e.point)
