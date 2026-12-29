class_name TimidBrain
extends Brain
## Keeps away, runs from noise and from whoever falls beside him, and calls for help. With his back to the wall he flails.

const KEEPS_M := 3.6
const ALARM_M := 2.6
const CALLS_M := 2.4             ## no closer than this dares he stand still
const CALL_TICKS := 180
const CALL_AGAIN := 150
const SCARED_TICKS := 90
const FALLS_M := 3.2
const CORNERED_M := 1.7
const STUCK_MS := 1.2
const ENOUGH := 40               ## ticks with somebody on his heels; standing still they count three times
const TURNS_EVERY := 30          ## ticks he pushes against something before he goes the other way
const RUNS := 3.7                ## m/s
const ROUND_M := 0.45            ## so much room he needs round him to stand there with a telephone
const STEPS_OUT := [0.5, 0.9, 1.3, 1.8, 2.4]     ## and so far off he looks for it, m
const STEPS := 1.7               ## m/s

var called := 0                  ## ticks he has stood there with it; 0: he does not
var _scared := 0
var _from := Vector3.ZERO
var _wait := 60
var _out := Vector3.ZERO
var _stuck := 0
var _t := 0
var _spot := Vector3.INF         ## where he goes to call


func _want() -> Vector3:
	_t += 1
	_wait -= 1
	_scared -= 1
	var to := (o.enemy.global_position - o.global_position).slide(Vector3.UP)
	var d := to.length()
	if _scared <= 0:
		_from = o.enemy.global_position
	if called > 0:
		if d < CALLS_M:
			let_be()
		else:
			return _call(to)
	if d >= CORNERED_M:
		_stuck = maxi(_stuck - 1, 0)
	else:
		_stuck += 3 if o.get_real_velocity().length() < STUCK_MS else 1
	if _stuck > ENOUGH and d < CORNERED_M:
		_scared = 0
		return o.fight()
	if _scared > 0 or d < ALARM_M:
		return _run()
	if _wait <= 0 and d > CALLS_M + 0.4 and o.sees_enemy() and o.limbs.whole(Limbs.ARM_R) and o.room_can_send():
		if _room_at(o.global_position):
			return _call(to)
		if _t % 20 == 0 or _spot == Vector3.INF:
			_spot = _where_there_is_room()
		if _spot != Vector3.INF:
			var way := (_spot - o.global_position).slide(Vector3.UP)
			o.face(way, 0.2)
			return way.normalized() * STEPS
	o.face(to, 0.12)
	if _t % TURNS_EVERY == 0 and o.get_real_velocity().slide(Vector3.UP).length() < 0.15:
		o._strafe = -o._strafe       # there is a wall that way
	return _run() * 0.5 if d < KEEPS_M else to.normalized().cross(Vector3.UP) * o._strafe * 0.5


func ring() -> Vector2:
	return Vector2(0.7, 1.4)


## Off to where there is the most room and the least of what he runs from. Only when he is off he looks where he goes.
func _run() -> Vector3:
	if _t % 6 == 0 or _out == Vector3.ZERO:
		var best := -INF
		var at := o.global_position + Vector3.UP * 0.4
		var away := (o.global_position - _from).slide(Vector3.UP).normalized()
		for i in 12:
			var dir := Vector3.BACK.rotated(Vector3.UP, TAU * i / 12.0)
			var hit := o.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(at, at + dir * 2.6, Layers.WORLD | Layers.PROPS | Layers.RACK))
			var room := 2.6 if hit.is_empty() else at.distance_to(hit["position"])
			var score := room * 0.9 + away.dot(dir) * 1.2 + _out.dot(dir) * 0.5
			if score > best:
				best = score
				_out = dir
	o.face(_out, 0.2)
	return _out * RUNS


## Nothing from the knees up that he would stand in.
func _room_at(at: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	var round := CylinderShape3D.new()
	round.radius = ROUND_M
	round.height = 1.3
	q.shape = round
	q.transform.origin = at + Vector3.UP * 0.95
	q.collision_mask = Layers.WORLD | Layers.PROPS | Layers.RACK
	return o.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()


## The nearest such place he can walk straight to, not too close to the other one.
func _where_there_is_room() -> Vector3:
	var from := o.global_position + Vector3.UP * 0.6
	for m: float in STEPS_OUT:
		for i in 12:
			var on := Vector3.BACK.rotated(Vector3.UP, TAU * i / 12.0) * m
			if (o.global_position + on).distance_to(o.enemy.global_position) > CALLS_M + 0.6 and _room_at(o.global_position + on) \
					and o.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + on, Layers.WORLD | Layers.RACK)).is_empty():
				return o.global_position + on
	return Vector3.INF


func _call(to: Vector3) -> Vector3:
	called += 1
	o.face(Vector3.RIGHT, 0.12)    # side on, with the ear he has it at to the camera
	if called >= CALL_TICKS:
		let_be()
		o.send_for_help()
	return Vector3.ZERO


func let_be() -> void:
	super()
	if called > 0:
		called = 0
		_wait = CALL_AGAIN


func calling() -> bool:
	return called > 0


func hears(at: Vector3) -> bool:
	_flee(at)
	return true


func sees_fall(who: Actor) -> void:
	if who != o and who is Opponent and who.global_position.distance_to(o.global_position) < FALLS_M:
		_flee(who.global_position)


func _flee(at: Vector3) -> void:
	let_be()
	_from = at
	_scared = SCARED_TICKS
	_out = Vector3.ZERO
