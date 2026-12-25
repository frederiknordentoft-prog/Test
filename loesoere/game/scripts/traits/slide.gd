extends PropTrait
## Thrown or kicked it goes down flat on the floor and slides, up to eight metres. Into the legs: down he goes.

const FAR_M := 8.0
const BRAKES := 2.0                 ## and no slower to stop than this, m/s²
const DOWN := 20.0                  ## how fast it comes down to the floor, 1/s
const FALL := 11.0                  ## but no faster than this, m/s
const DIVES := 0.35                 ## and it gets only so much of the way ahead while it is high up
const HIGH_M := 0.5
const LOW_M := 0.08
const OVER_FLOOR := 0.01
const TURNS := 7.0                  ## rad/s
const LEG_R := 0.24                 ## both legs and what is between them, m
const LEGS: Array[StringName] = [&"LeftLowerLeg", &"RightLowerLeg"]
var _on := false
var _dir := Vector3.ZERO
var _from := 0.0                    ## m/s it was sent off with
var _speed := 0.0
var _gone := 0.0                    ## m
var _went := 0.0                    ## m it should have come this tick
var _was := Vector3.INF
var _stuck := false                 ## it came nothing like that far: something is in the way. The floor is not
var _low := false
var _shown := false
var _box: AABB
var _up := Vector3.UP               ## the way it is thinnest, in its own space
var _trail: Trail


func setup() -> void:
	_box = prop.bounds()
	_up = Vector3.ZERO
	_up[_box.get_shortest_axis_index()] = 1.0


func launches(_by: Actor, v: Vector3, _w: Vector3) -> bool:
	on_launched(v)
	return false


func on_launched(v: Vector3) -> void:
	_stop()
	_dir = v.slide(Vector3.UP).normalized()
	_from = v.slide(Vector3.UP).length()
	_speed = _from
	_gone = 0.0
	_was = Vector3.INF
	_low = false
	_shown = false
	_on = _dir != Vector3.ZERO


func tick(delta: float) -> void:
	if not _on:
		return
	if prop.freeze_ticks > 0:
		_was = Vector3.INF
		return
	_stuck = _was != Vector3.INF and (prop.global_position - _was).dot(_dir) < _went * 0.4
	if prop.state != Defs.PropState.THROWN or prop.holder != null or _low and _stuck and prop._pending.is_empty():
		_stop()                         # somebody has it, or something is in the way
		return
	_speed = sqrt(maxf(_from * _from - 2.0 * maxf(_from * _from / (2.0 * FAR_M), BRAKES) * _gone, 0.0))
	if _speed < 0.5:
		prop.linear_velocity = Vector3.ZERO
		prop.angular_velocity = Vector3.ZERO
		_stop()
		return
	var low := INF
	for i in 8:
		low = minf(low, (prop.global_transform * _box.get_endpoint(i)).y)
	if low < LOW_M and not _low:
		_low = true
		prop._solid(true)
		_show()
		_trail = Trail.behind(prop, room(), clampf(_box.get_longest_axis_size() * 0.5, 0.1, 0.4), true)
	var on := _speed * lerpf(1.0, DIVES, clampf(low / HIGH_M, 0.0, 1.0))
	_was = prop.global_position
	_went = on * delta
	_gone += _went
	prop.linear_velocity = _dir * on + Vector3.UP * clampf((OVER_FLOOR - low) * DOWN, -FALL, 2.0)
	var n := prop.global_basis * _up
	prop.angular_velocity = (n if n.y >= 0.0 else -n).cross(Vector3.UP) * 14.0 + Vector3.UP * TURNS
	if not _low:
		prop.collision_layer = 0        # past his chest on the way down
		prop.collision_mask = Layers.WORLD | Layers.PROPS
	_into_legs()


## It must not slip through between his feet.
func _into_legs() -> void:
	for a in around(prop.global_position, _box.size.length() * 0.5 + LEG_R, [prop.instigator]):
		if not (a.is_physical() or a is Player) or a.is_down():
			continue
		var at := a.global_position + Vector3.UP * clampf(prop.global_position.y, 0.12, 0.5)
		var near := prop.global_transform * (prop.global_transform.affine_inverse() * at).clamp(_box.position, _box.end)
		if (near - at).slide(Vector3.UP).length() > LEG_R or (at - prop.global_position).dot(_dir) < -0.1:
			continue
		var leg := LEGS[0] if a.bone_now(LEGS[0]).origin.distance_to(near) < a.bone_now(LEGS[1]).origin.distance_to(near) else LEGS[1]
		prop._collided({"actor": a, "bone": leg, "point": at - _dir * 0.1, "impulse": INF, "dir": _dir, "v": _dir * _speed})
		return


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if thrown and _on:
		_stop()
		victim.escalate(Defs.Reaction.KNOCKDOWN)
		if not _shown:
			_show()


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	if _on and _stuck:
		_stop()
		if not _shown:
			_show()


func _show() -> void:
	_shown = true
	fired(prop.global_position)


func _stop() -> void:
	if _on and prop.holder == null:
		prop._solid(true)
	_on = false
	if is_instance_valid(_trail):
		_trail.done()
