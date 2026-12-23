extends PropTrait
## Hold to spray for up to three seconds: a jet that blinds and shoves, and pushes the one holding it back.

const MAX_S := 3.0
const RANGE_M := 3.2
var left := MAX_S
var _puff := 0


func can_hold() -> bool:
	return left > 0.0


func hold(by: Actor, delta: float) -> bool:
	if left <= 0.0:
		return false
	left -= delta
	var dir := by.facing()
	var at := prop.global_transform * prop.grip_a(by.main_left).origin + dir * 0.35
	by.push_back(-dir * 1.1)
	if _puff % 9 == 0:
		Cloud.jet(room(), at, dir, RANGE_M)
		fired(at)
	_puff += 1
	for n in by.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == by or a.is_down():
			continue
		var to := (a.global_position - by.global_position).slide(Vector3.UP)
		if to.length() < RANGE_M and dir.dot(to.normalized()) > 0.85:
			a.blind_for(1.5)
			a.shove(dir * 95.0 * delta)
	for n in by.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		var to := (p.global_position - by.global_position).slide(Vector3.UP)
		if p != prop and not p.freeze and to.length() < RANGE_M and dir.dot(to.normalized()) > 0.85:
			p.apply_central_impulse(dir * 40.0 * delta)
	return true
