extends PropTrait
## The victim drops what is in the hands, and the arm goes numb: the next blow is off.

func on_hit(e: HitEvent, victim: Actor, _thrown: bool) -> void:
	victim.drop_item()
	victim.interrupt()
	fired(e.point)
