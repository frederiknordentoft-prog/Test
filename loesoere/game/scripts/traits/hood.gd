extends PropTrait
## Over his head and down on his shoulders: he sees nothing for four seconds, then it falls off, one blow the poorer.
## The hole is up when the thing stands (a bin, a pot), or the thing is flat and his head goes through it (a frame, a
## tyre). A marker "Hole", +Y out of it, says so when it is anywhere else (a cone).

const ON_S := 4.0
const CROWN_M := 0.27             ## top of the head, from its joint
const SHOULDERS_M := -0.1
const THROUGH_M := 0.25           ## thinner than this the head goes through it
const FLAT := 0.4                 ## its thinnest side against the next one


func _init() -> void:
	on_light = false


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if victim.is_down() or _has_one(victim):
		return
	if Attached.on(prop, victim, &"Head", _over_the_head(), ON_S, _off.bind(thrown)) == null:
		return
	victim.blind_for(ON_S)
	fired(e.point)


## A throw has cost it its blow already; out of the hand it left before that was counted.
func _off(thrown: bool) -> void:
	if not thrown:
		prop.wear()
	if prop.hp <= 0:
		PropBreaker.shatter(prop, Vector3.ZERO, prop.instigator)


func _has_one(a: Actor) -> bool:
	for n in prop.get_tree().get_nodes_in_group("props"):
		var s := n.get_node_or_null("Attached") as Attached
		if s and s.who == a and s.bone == &"Head":
			return true
	return false


func _over_the_head() -> Transform3D:
	var b := prop.bounds()
	var hole := prop.get_node_or_null("Hole") as Node3D
	var out := hole.basis.y if hole else Vector3.UP
	var thin := b.size.min_axis_index()
	if hole == null and b.size[thin] < FLAT * minf(b.size[(thin + 1) % 3], b.size[(thin + 2) % 3]):
		out = Vector3.ZERO
		out[thin] = 1.0
	var turn := Basis(Vector3.RIGHT, PI) if out.y > 0.99 else Basis(Quaternion(out, Vector3.DOWN))
	b = Transform3D(turn, Vector3.ZERO) * b
	var rim := maxf(CROWN_M - b.size.y, SHOULDERS_M) if b.size.y > THROUGH_M else SHOULDERS_M
	var mid := b.get_center()
	return Transform3D(turn, Vector3(-mid.x, rim - b.position.y, 0.03 - mid.z))
