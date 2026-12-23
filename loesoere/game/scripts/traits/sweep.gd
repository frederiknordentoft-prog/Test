extends PropTrait
## The blow hits everybody in the arc, not only the first.

func hits_all(_heavy: bool) -> bool:
	return true


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	# low and long: it takes the legs when it comes with weight behind it
	if thrown or e.impulse_ns > 60.0:
		victim.escalate(Defs.Reaction.STUMBLE)
	fired(e.point)
