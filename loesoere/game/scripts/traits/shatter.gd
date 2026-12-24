extends PropTrait
## Goes to pieces on the first hard hit. The shards stay on the floor, and falling on them hurts. A quick blow with it
## leaves him on his feet; a heavy one or a throw puts him down in them.

const SHARD_NS := 30.0
const ALL_AT_ONCE := 1.5         ## harder than a thing of its weight that holds together


func _init() -> void:
	on_light = false


func strike_bonus() -> float:
	return ALL_AT_ONCE


func on_hit(e: HitEvent, victim: Actor, _thrown: bool) -> void:
	victim.escalate(Defs.Reaction.KNOCKDOWN)       # one use, so it counts: he goes down, into the shards
	fired(e.point)


func on_break(at: Vector3, _v: Vector3) -> void:
	var r := room()
	if r:
		var s := FloorPatch.new()
		s.kind = FloorPatch.Kind.SHARDS
		s.radius = 0.9
		s.life = DebrisBudget.LIFE_S
		s.fall_ns = SHARD_NS
		r.add_child(s)
		s.global_position = Vector3(at.x, 0.0, at.z)
