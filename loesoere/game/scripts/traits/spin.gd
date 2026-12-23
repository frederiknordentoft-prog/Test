extends PropTrait
## The heavy blow goes all the way round and hits everybody near.

func hits_all(heavy: bool) -> bool:
	return heavy


func on_hit(e: HitEvent, _victim: Actor, thrown: bool) -> void:
	if not thrown:
		fired(e.point)
