extends PropTrait
## Hold to spray for up to three seconds: the first of it hits like a slap, and then the jet blinds, drives him
## backwards, and pushes the one holding it back.

const MAX_S := 3.0
const RANGE_M := 3.2
const BLIND_S := 2.5
const BURST_NS := 55.0       ## to one who can still see; with two blows after it he is out
const RISE := 0.2             ## from the hip to his face at two metres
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
		Cloud.jet(room(), at, (dir + Vector3.UP * RISE).normalized(), RANGE_M)
		fired(at)
	_puff += 1
	for n in by.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == by or a.is_down():
			continue
		var to := (a.global_position - by.global_position).slide(Vector3.UP)
		if to.length() < RANGE_M and dir.dot(to.normalized()) > 0.85:
			if a.blind_s <= 0.0:
				_burst(by, a, dir)
			a.blind_for(BLIND_S)
			a.shove(dir * 95.0 * delta)
	for n in by.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		var to := (p.global_position - by.global_position).slide(Vector3.UP)
		if p != prop and not p.freeze and to.length() < RANGE_M and dir.dot(to.normalized()) > 0.85:
			p.apply_central_impulse(dir * 40.0 * delta)
	return true


func _burst(by: Actor, a: Actor, dir: Vector3) -> void:
	var e := HitEvent.new()
	e.attacker = by
	e.victim = a
	e.prop = prop
	e.jet = true
	e.bone = &"UpperChest"
	e.point = a.global_position + Vector3.UP * 1.4 - dir * 0.15
	e.direction = dir
	e.impulse_ns = BURST_NS
	e.hitstop = 4
	Events.hit_landed.emit(e)
	ImpactFx.face_dirt(a, Defs.Mat.PAPER)
