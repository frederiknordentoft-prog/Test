extends PropTrait
## Goes to pieces on the first hard hit. The shards stay on the floor, and falling on them hurts. A quick blow with it
## leaves him on his feet; a heavy one or a throw puts him down in them.

const SHARD_NS := 30.0
const ALL_AT_ONCE := 1.5         ## harder than a thing of its weight that holds together


func _init() -> void:
	on_light = false


func strike_bonus() -> float:
	return ALL_AT_ONCE


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if not once() and thrown:
		return
	_give()
	victim.escalate(Defs.Reaction.KNOCKDOWN)       # one use, so it counts: he goes down, into the shards
	fired(e.point)


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	_give()
	if prop.hp <= 1:
		prop.break_after(1)


## It bears nothing more: the blow that is landing is its last. Of a stack only one piece goes.
func _give() -> void:
	if not prop.has_trait(&"STACK"):
		prop.hp = mini(prop.hp, 1)


func on_break(at: Vector3, _v: Vector3) -> void:
	FloorPatch.lay(room(), FloorPatch.Kind.SHARDS, at, 0.9, {"life": DebrisBudget.LIFE_S, "fall_ns": SHARD_NS, "by": prop.instigator, "prop_id": prop.def.id})
	if once():
		fired(at)
