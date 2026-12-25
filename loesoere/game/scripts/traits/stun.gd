extends PropTrait
## Dizzy for a second and a half, and cannot strike. Seen by the stars round his head.

func on_hit(e: HitEvent, victim: Actor, _thrown: bool) -> void:
	victim.stun_for(1.5)
	Dizzy.on(victim)
	fired(e.point)
