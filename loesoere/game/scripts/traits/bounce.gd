extends PropTrait
## A throw goes on from the first it hits to the next, in a bow from one to the other, three in all. With nobody left it
## hops back off him and lies still.

const MOST := 3
const REACH := 6.0
const SPEED := 8.0                  ## m/s
const LEAST_S := 0.34
const LATE_S := 0.2
const BOW := 32.0                   ## as if it weighed so much on the way, m/s²: high enough to be seen from above
const CHEST := Vector3(0.0, 1.2, 0.0)
const HOP := 3.4
const BACK := 1.5
const CLEAR_S := 0.25               ## off him first, whatever his arms do meanwhile
const ROLLS := 3.2
const STILL := 4.0                  ## it does not roll on after the hop
const HARMLESS := 90                ## ticks from the hop on it hits nobody
var _had: Array[Actor] = []         ## in this throw
var _next: Actor
var _flies := false                 ## on its way to him
var _took := 0.0                    ## s from the one to the next
var _left := 0.0                    ## s until it is there
var _clears := 0.0                  ## s until it can strike anybody again after the hop
var _due := false                   ## goes on when nothing holds it
var _over := false                  ## has hopped
var _told := false
var _off := Vector3.ZERO            ## the way a hop takes it
var _damp := 0.0
var _trail: Trail


func setup() -> void:
	_damp = prop.angular_damp


func on_taken(_by: Node3D) -> void:
	_stop()
	_had.clear()
	_due = false
	_over = false
	_told = false
	prop.angular_damp = _damp


func on_launched(_v: Vector3) -> void:
	on_taken(null)


func goes_on() -> bool:
	return _due or _flies


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if thrown and not _over:
		_stop()
		_had.append(victim)
		_due = true
		_off = -e.direction * BACK


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	if prop.state == Defs.PropState.THROWN and not _over and not _due:
		_stop()
		_hop(prop.linear_velocity.slide(Vector3.UP) * 0.4)


func tick(delta: float) -> void:
	if prop.freeze_ticks > 0 or prop.holder != null:
		return
	if _due:
		_due = false
		_next = _who()
		if _next == null:
			_hop(_off)
		else:
			_go()
	if _flies:
		_fly(delta)
	if _clears > 0.0:
		_clears -= delta
		if _clears <= 0.0:
			prop._solid(true)


func _who() -> Actor:
	if _had.size() < MOST:
		for a in around(prop.global_position, REACH, _had):
			if a != prop.instigator and (a.is_physical() or a is Player) and not a.is_down():
				return a
	return null


func _go() -> void:
	_took = maxf((_next.global_position + CHEST).distance_to(prop.global_position) / SPEED, LEAST_S)
	_left = _took
	_flies = true
	prop.sleeping = false
	prop.collision_layer = 0            # up and over the one it has just hit
	prop.collision_mask = Layers.WORLD
	prop.set_state(Defs.PropState.THROWN)
	prop.angular_velocity = Vector3.UP.cross(_next.global_position - prop.global_position).normalized() * 9.0
	_trail = Trail.behind(prop, room(), 0.16)
	_tell()


func _fly(delta: float) -> void:
	if not is_instance_valid(_next) or _next.is_down() or _left < -LATE_S:
		_stop()
		return
	_left -= delta
	if _left < _took * 0.5 and prop.collision_layer == 0:
		prop._solid(true)
	var left := maxf(_left, 0.05)
	prop.linear_velocity = (_next.global_position + CHEST - prop.global_position) / left + Vector3.UP * BOW * 0.5 * left


func _hop(along: Vector3) -> void:
	_over = true
	_tell()
	if not _had.is_empty() and prop.has_trait(&"RETURN"):
		return                          # it has somewhere to go
	prop.linear_velocity = along + Vector3.UP * HOP
	prop.collision_layer = 0
	prop.collision_mask = Layers.WORLD
	_clears = CLEAR_S
	if prop.has_trait(&"ROLL"):          # and off along the floor
		prop.linear_velocity = along.normalized() * ROLLS + Vector3.UP * HOP
	else:
		prop.angular_damp = STILL
	for a in prop.get_tree().get_nodes_in_group("actors"):
		prop._hits[a] = prop._tick + HARMLESS


func _tell() -> void:
	if not _told:
		_told = true
		fired(prop.global_position)


func _stop() -> void:
	if (_flies or _clears > 0.0) and prop.holder == null:
		prop._solid(true)
	_flies = false
	_clears = 0.0
	if is_instance_valid(_trail):
		_trail.done()
