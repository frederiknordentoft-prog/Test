extends PropTrait
## Goes to pieces on the first hard hit. The shards stay on the floor, and falling on them hurts.

const SHARD_NS := 30.0


func on_hit(e: HitEvent, _victim: Actor, _thrown: bool) -> void:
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
