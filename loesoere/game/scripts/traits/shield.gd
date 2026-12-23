extends PropTrait
## Held up it stops what comes from the front, and wears out instead of the one behind it.

const FRONT := 0.35


func blocks(e: HitEvent, by: Actor) -> bool:
	if by.runner.active() or by.facing().dot(-e.direction) < FRONT:
		return false
	fired(e.point)
	return true
