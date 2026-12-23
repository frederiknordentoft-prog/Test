extends PropTrait
## Windup and recovery take 0.7 of the time (AttackLib does the sums), so three blows can be chained.

func on_hit(e: HitEvent, _victim: Actor, thrown: bool) -> void:
	if not thrown:
		fired(e.point)
