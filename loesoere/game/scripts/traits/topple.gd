extends PropTrait
## Tall and heavy: pushed or struck hard enough it goes over, the way it was pushed, onto whoever stands there.

const PUSH_NS := 85.0
var _falling := false
var _dir := Vector3.ZERO
var _hit := {}


func on_struck(e: HitEvent) -> bool:
	if prop.is_anchored():
		return false
	if e.impulse_ns >= 55.0:
		push_over(e.direction, e.attacker)
	else:
		prop.apply_impulse(e.direction * e.impulse_ns * 0.6, Vector3.UP * prop.height * 0.4)
	return true


func push_over(dir: Vector3, by: Node3D) -> void:
	if _falling:
		return
	_falling = true
	prop.owns_hits = true
	_hit.clear()
	_dir = dir.slide(Vector3.UP).normalized()
	prop.instigator = by
	prop.sleeping = false
	prop.set_state(Defs.PropState.THROWN)
	# turned about its foot on the far side, slowly at first and then all at once
	prop.angular_velocity = Vector3.UP.cross(_dir) * 1.15
	prop.linear_velocity = _dir * 1.15 * prop.height * 0.5
	fired(prop.global_position)


func tick(_delta: float) -> void:
	if not _falling:
		return
	var tilt := prop.global_basis.y.angle_to(Vector3.UP)
	if tilt > 0.45:
		var top := prop.global_position + prop.global_basis.y * prop.height * 0.25
		for n in prop.get_tree().get_nodes_in_group("actors"):
			var a := n as Actor
			if _hit.has(a) or a == prop.instigator and tilt < 0.6:
				continue
			var along := (a.global_position - (prop.global_position - prop.global_basis.y * prop.height * 0.5)).dot(_dir)
			var across := (a.global_position - prop.global_position).slide(Vector3.UP).slide(_dir).length()
			var edge := prop.height * sin(minf(tilt, 1.5))
			if along > -0.1 and along < edge + 0.25 and across < 0.75 and top.y < 1.5:
				_hit[a] = true
				var e := HitEvent.new()
				e.attacker = prop.instigator
				e.victim = a
				e.prop = prop
				e.bone = &"UpperChest"
				e.point = a.global_position + Vector3.UP * 1.3
				e.direction = _dir
				e.impulse_ns = 130.0
				e.hitstop = 6
				prop.hold_still(6)
				HitResolver.land_prop(e)
	if tilt > 1.35:
		_falling = false
		prop.owns_hits = false
		if room():
			ImpactFx.dust(room(), prop.global_position, 1.0, 10)


func on_rest() -> void:
	_falling = false
	prop.owns_hits = false
