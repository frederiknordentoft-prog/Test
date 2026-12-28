extends PropTrait
## Tall and heavy: pushed or struck hard enough it goes over, the way it was pushed, onto whoever stands there.

const PUSH_NS := 85.0
const TIPS_NS := 45.0               ## struck this hard it goes over; by less it rocks,
const ROCKS := Vector2(0.38, 0.6)  ## with so much of the speed that would tip it: from next to nothing to all but that,
const ROCKS_ON := 0.07              ## and nothing more when it leans this far already, radians
const OFF := 1.7                    ## how fast it starts, rad/s
const LEANS := 0.45                 ## radians from upright: from here on it hits people
const BEARS_DOWN := 0.95            ## from here on it lies against whoever it hit and takes him along to the floor
const WEIGHT := 4.0                 ## he does not hold it up: that much heavier than it is until it is down
const FLAT := 1.5
const BURST := 1.3                  ## how fast the pieces leave the floor, m/s
var _falling := false
var _fastest := 0.0                 ## rad/s
var _dir := Vector3.ZERO
var _hit := {}
var _spares: Node3D                 ## whoever pushed it: he stands behind it, or at the end of it


func on_struck(e: HitEvent) -> bool:
	if prop.is_anchored():
		return false
	if e.impulse_ns >= TIPS_NS:
		push_over(e.direction, e.attacker)
	else:
		_rock(e.direction.slide(Vector3.UP).normalized(), e.impulse_ns / TIPS_NS)
	return true


## Up on the edge away from the blow, and down again.
func _rock(way: Vector3, share: float) -> void:
	var box := prop.global_transform * prop.bounds()
	var mid := prop.global_transform * prop.center_of_mass
	var edge := Vector2((absf(way.x) * box.size.x + absf(way.z) * box.size.z) * 0.5, mid.y - box.position.y)      # from there to the middle of it
	var turns := sqrt(1.5 * 9.8 * (edge.length() - edge.y)) / edge.length() * lerpf(ROCKS.x, ROCKS.y, share) * maxf(1.0 - _tilt() / ROCKS_ON, 0.0)
	if turns <= 0.0:
		return
	prop.sleeping = false
	prop.linear_velocity = (way * edge.y + Vector3.UP * edge.x) * turns
	prop.angular_velocity = Vector3.UP.cross(way) * turns


## It rocks back and comes down on the one who staggered into it. One who was thrown at it knocks it over away from him, when
## there is no wall behind it.
func on_bumped(dir: Vector3, by: Node3D, thrown := false) -> void:
	var ray := PhysicsRayQueryParameters3D.create(prop.global_position, prop.global_position + dir * prop.height * 0.8, Layers.WORLD)
	push_over(dir if thrown and prop.get_world_3d().direct_space_state.intersect_ray(ray).is_empty() else -dir, by)
	_spares = null


func push_over(dir: Vector3, by: Node3D) -> void:
	if _falling:
		return
	if _tilt() > LEANS:
		_down()                         # it lies there already
		return
	_falling = true
	_spares = by
	prop.owns_hits = true
	prop.collision_layer = 0            # the blow is dealt below; a body against its foot must not hold it up
	prop.collision_mask = Layers.WORLD | Layers.PROPS
	_hit.clear()
	_fastest = 0.0
	# over its broad side; the narrow one stands firm
	var n := prop.global_basis.z.slide(Vector3.UP).normalized()
	_dir = n * (1.0 if n.dot(dir) >= 0.0 else -1.0)
	prop.instigator = by
	prop.sleeping = false
	prop.set_state(Defs.PropState.THROWN)
	# turned about its foot on the far side, slowly at first and then all at once
	prop.angular_velocity = Vector3.UP.cross(_dir) * OFF
	prop.linear_velocity = _dir * OFF * prop.height * 0.5
	fired(prop.global_position)


func tick(_delta: float) -> void:
	if not _falling:
		return
	var tilt := _tilt()
	if tilt > LEANS:
		var top := prop.global_position + prop.global_basis.y * prop.height * 0.25
		for n in prop.get_tree().get_nodes_in_group("actors"):
			var a := n as Actor
			if _hit.has(a) or a == _spares or a == prop.instigator and tilt < 0.6:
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
				HitResolver.land_prop(e)
	if prop.freeze:
		return
	var w := prop.angular_velocity.length()
	_fastest = maxf(_fastest, w)
	if tilt > BEARS_DOWN and not _hit.is_empty():
		prop.collision_layer = Layers.PROPS
		prop.collision_mask |= Layers.RAGDOLL
		prop.mass = prop.def.mass_kg * WEIGHT
	if tilt > FLAT or tilt > BEARS_DOWN and w < _fastest * 0.4:
		_down()


## All the way down, on the floor or on him, and only there it goes to pieces: boards to grab, books on top of him,
## and a new one later.
func _down() -> void:
	_stop()
	Events.prop_bumped.emit(prop, prop.global_position.slide(Vector3.UP), prop.mass * _fastest * prop.height)
	for side: float in [-0.55, 0.55]:       # beaten out from under it on both sides
		for along: float in [-0.4, 0.0, 0.4]:
			ImpactFx.dust(room(), (prop.global_transform * Vector3(side, along * prop.height, 0.0)).slide(Vector3.UP), 1.2, 8, ImpactFx.BEATEN)
	if prop.wear():
		PropBreaker.shatter(prop, Vector3.UP * BURST, prop.instigator)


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
	prop.mass = prop.def.mass_kg
	if prop.holder == null and prop.state != Defs.PropState.BROKEN:
		prop._solid(true)
