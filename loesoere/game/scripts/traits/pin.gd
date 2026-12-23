extends PropTrait
## Holds the victim down for a second and a half.

func on_hit(e: HitEvent, victim: Actor, _thrown: bool) -> void:
	victim.escalate(Defs.Reaction.KNOCKDOWN)
	victim.pin_for(1.5)
	fired(e.point)
