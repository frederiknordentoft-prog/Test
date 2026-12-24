extends PropTrait
## Hold to spray for up to three seconds: the first of it hits like a slap, and then the jet blinds, drives him
## backwards, and pushes the one holding it back. Nothing comes before the horn is out, and nothing is hit before the
## powder is there. The thing needs a hose (PropKit.hose).

const MAX_S := 3.0
const RANGE_M := 3.2          ## from him to the other one
const PAST_M := 0.35          ## the powder goes this much further than to what it hits
const BLIND_S := 2.5
const BURST_NS := 55.0       ## to one who can still see; with two blows after it he is out
var left := MAX_S
var _puff := 0
var _t := 0.0                 ## how long it has come


func can_hold() -> bool:
	return left > 0.0 and prop.hose != null


func hold(by: Actor, delta: float) -> bool:
	if left <= 0.0:
		return false
	if not prop.hose.is_out():
		_t = 0.0
		_puff = 0
		return true
	left -= delta
	_t += delta
	var dir := by.facing()
	var mouth := prop.hose.mouth()
	by.push_back(-dir * 1.1)
	if _puff % 9 == 0:
		Cloud.jet(room(), mouth.origin, mouth.basis.y, RANGE_M)
		fired(mouth.origin)
	_puff += 1
	var ahead := (mouth.origin - by.global_position).dot(dir)
	var before_him: Array[Actor] = []
	var near := RANGE_M
	for n in by.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a != by and not a.is_down() and _before(by, dir, a):
			before_him.append(a)
			near = minf(near, _off(by, a))
	var reach := maxf(near - ahead, 0.1) + PAST_M
	var there := ahead + Hose.front(_t, reach)
	prop.hose.blow(reach)
	for a in before_him:
		if _off(by, a) > there:
			continue
		if a.blind_s <= 0.0:
			_burst(by, a, dir)
		a.blind_for(BLIND_S)
		a.shove(dir * 95.0 * delta)
	for n in by.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p != prop and not p.freeze and _before(by, dir, p) and _off(by, p) < there:
			p.apply_central_impulse(dir * 40.0 * delta)
	return true


func _off(by: Actor, what: Node3D) -> float:
	return (what.global_position - by.global_position).slide(Vector3.UP).length()


func _before(by: Actor, dir: Vector3, what: Node3D) -> bool:
	return _off(by, what) < RANGE_M and dir.dot((what.global_position - by.global_position).slide(Vector3.UP).normalized()) > 0.85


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
