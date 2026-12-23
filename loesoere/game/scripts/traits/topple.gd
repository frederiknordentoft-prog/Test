extends PropTrait
## Tall and heavy: pushed or struck hard enough it goes over, the way it was pushed, onto whoever stands there.

const PUSH_NS := 85.0
const LEANS := 0.45                 ## radians from upright: from here on it hits people
var _falling := false
var _dir := Vector3.ZERO
var _hit := {}


func on_struck(e: HitEvent) -> bool:
	if prop.is_anchored():
		return false
	if e.impulse_ns >= 45.0:
		push_over(e.direction, e.attacker)
	else:
		prop.apply_impulse(e.direction * e.impulse_ns * 0.6, Vector3.UP * prop.height * 0.4)
	return true


## It rocks back and comes down on the one who was thrown at it.
func on_bumped(dir: Vector3, by: Node3D) -> void:
	push_over(-dir, by)


func push_over(dir: Vector3, by: Node3D) -> void:
	if _falling:
		return
	if _tilt() > LEANS:
		_down()                         # it lies there already
		return
	_falling = true
	prop.owns_hits = true
	prop.collision_layer = 0            # the blow is dealt below; a body against its foot must not hold it up
	prop.collision_mask = Layers.WORLD | Layers.PROPS
	_hit.clear()
	# over its broad side; the narrow one stands firm
	var n := prop.global_basis.z.slide(Vector3.UP).normalized()
	_dir = n * (1.0 if n.dot(dir) >= 0.0 else -1.0)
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
	var tilt := _tilt()
	if tilt > LEANS:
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
		_down()


## Down it goes, and in two: boards to grab, and a new one later.
func _down() -> void:
	_stop()
	if prop.wear():
		prop.break_after(1)
	if room():
		ImpactFx.dust(room(), prop.global_position, 1.0, 10)


func on_rest() -> void:
	if _falling and _tilt() > LEANS:
		_down()                      # it leans on something
	elif _falling:
		_stop()


func _tilt() -> float:
	return prop.global_basis.y.angle_to(Vector3.UP)


func _stop() -> void:
	_falling = false
	prop.owns_hits = false
	if prop.holder == null and prop.state != Defs.PropState.BROKEN:
		prop._solid(true)
