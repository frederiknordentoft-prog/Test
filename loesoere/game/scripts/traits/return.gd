extends PropTrait
## A throw that hits somebody comes back in a bow to whoever threw it, and into his hand if that is free. What is too
## big to throw is pushed: it goes over, away from him, and rocks back to where it stood.

const SPEED := 9.0                  ## on the way back, m/s
const LEAST_S := 0.4
const BOW := 32.0                   ## as if it weighed so much on the way, m/s²: high enough to be seen from above
const TURNS := 14.0                 ## rad/s
const HAND := Vector3(0.0, 1.15, 0.0)
const CAUGHT_M := 0.35
const PULLS := 5.0                  ## how hard it wants back where it stood, 1/s²
const EASES := 0.5                  ## and how much slower it comes than it went, 1/s
const LEANS := 0.4                  ## radians it leans for each metre it is off
const CLEAR_M := 0.02               ## so far off the floor meanwhile, or that holds it back
const LONGEST_S := 4.0
const BESIDE_M := 0.6                ## whoever stands no further to the side than this when it comes back is pushed along
var _due: Actor                     ## who it goes back to when nothing holds it
var _left := 0.0                    ## s until it is there; 0: not on its way
var _trail: Trail
var _home: Transform3D
var _rocks := 0.0                   ## s left of it at most
var _turned := false


func on_taken(_by: Node3D) -> void:
	_due = null
	_rocks = 0.0
	if _left > 0.0:
		_stop()


func on_launched(_v: Vector3) -> void:
	on_taken(null)
	if prop.def.grip == Defs.Grip.PUSH:
		if _home == Transform3D():
			_home = Transform3D(Basis(Vector3.UP, prop.global_rotation.y), prop.global_position)
		_rocks = LONGEST_S
		_turned = false


func on_hit(_e: HitEvent, victim: Actor, thrown: bool) -> void:
	if thrown and prop.def.grip != Defs.Grip.PUSH and victim != prop.instigator:
		_due = prop.instigator as Actor


func tick(delta: float) -> void:
	if prop.freeze_ticks > 0:
		return
	if _rocks > 0.0:
		_rock(delta)
	elif _left > 0.0:
		_come(delta)
	elif _due != null and prop.holder == null and not _goes_on():
		_turn_back()


## One that bounces has the others to see to first.
func _goes_on() -> bool:
	var t := prop.get_trait(&"BOUNCE")
	return t != null and t.call("goes_on")


func _turn_back() -> void:
	if not is_instance_valid(_due) or _due.dead:
		_due = null
		return
	_left = maxf((_due.global_position + HAND).distance_to(prop.global_position) / SPEED, LEAST_S)
	prop.sleeping = false
	prop.owns_hits = true               # over their heads, not through them
	prop.collision_layer = 0
	prop.collision_mask = 0
	prop.set_state(Defs.PropState.THROWN)
	prop.angular_velocity = Vector3.UP * TURNS
	_trail = Trail.behind(prop, room(), 0.16)
	fired(prop.global_position)


func _come(delta: float) -> void:
	if prop.holder != null or not is_instance_valid(_due) or _due.dead:
		_stop()
		return
	var to := _due.global_position + HAND - prop.global_position
	if _left > delta and to.length() > CAUGHT_M:
		prop.linear_velocity = to / _left + Vector3.UP * BOW * 0.5 * _left
		_left -= delta
		return
	var by := _due as Player
	_stop()
	if by == null or not by.catches(prop):
		prop.linear_velocity = Vector3.ZERO      # his hands are full: down at his feet
		prop.angular_velocity = Vector3.ZERO     # and it does not roll off from there
		prop.set_state(Defs.PropState.LOOSE)


func _stop() -> void:
	_left = 0.0
	_due = null
	prop.owns_hits = false
	if prop.holder == null:
		prop._solid(true)
	if is_instance_valid(_trail):
		_trail.done()


func _rock(delta: float) -> void:
	_rocks -= delta
	var off := (prop.global_position - _home.origin).slide(Vector3.UP)
	var v := prop.linear_velocity.slide(Vector3.UP)
	v -= (off * PULLS + v * EASES) * delta
	if not _turned and v.dot(off) < 0.0:
		_turned = true
		prop.set_state(Defs.PropState.THROWN)      # it stood still for a moment: whoever is behind it is hit all the same
		fired(prop.global_position)
	if _turned:
		_push_back(v * delta)
	if _turned and (v.dot(off) >= 0.0 or off.length() < 0.03):
		v = Vector3.ZERO
		if prop.global_basis.y.angle_to(Vector3.UP) < 0.02:
			_rocks = 0.0
	if _rocks <= 0.0:
		_home = Transform3D()
	# over its edge, the top ahead of the foot
	var over := off.length() * LEANS
	var up := _home.origin.y + CLEAR_M + sin(over) * 0.15 - (1.0 - cos(over)) * prop.height * 0.5 if _rocks > 0.0 else prop.global_position.y
	prop.linear_velocity = v + Vector3.UP * (up - prop.global_position.y) * 12.0
	if _rocks > 0.0:
		var stands := Basis(Vector3.UP.cross(off).normalized(), over) * _home.basis if off.length() > 0.01 else _home.basis
		var turn := (stands * prop.global_basis.inverse()).get_rotation_quaternion()
		prop.angular_velocity = turn.get_axis() * wrapf(turn.get_angle(), -PI, PI) * 12.0 if turn.get_angle() > 0.001 else Vector3.ZERO


## Whoever pushed it went after it, and has to give way.
func _push_back(way: Vector3) -> void:
	var by := prop.instigator as Player
	if by == null or way == Vector3.ZERO:
		return
	var to := (by.global_position - prop.global_position).slide(Vector3.UP)
	var on := to.dot(way.normalized())
	var foot := prop.bounds().size.z * 0.5 + prop.global_basis.y.slide(Vector3.UP).length() * prop.height * 0.5
	if on > 0.0 and on < foot + 0.3 and to.slide(way.normalized()).length() < BESIDE_M:
		by.move_and_collide(way)
