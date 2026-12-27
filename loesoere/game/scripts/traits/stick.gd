extends PropTrait
## Bites. Swung hard at nobody it goes into the wall or the wood in front of him, and he must wrench it out; thrown, it
## stays where it hit, to be torn loose. In a body it holds on and takes him along. Whatever it has bitten, the next blow
## that lands with it is half as hard again. The point is the end furthest from the hand, or a marker "Point", +Y the way
## it goes in.

const HARDER := 1.5
const WRENCH := 24.0              ## ticks with the button down; a tap is worth TAP of them
const TAP := 6.0
const IN_M := 0.09
const STEP_M := 0.9               ## he steps so far back, at most, for the point to meet the wall and not the shaft
const NEAR_M := 0.35              ## and this much too far off he still reaches it
const SHAKE := 0.05               ## radians
const LEAN := -34.0               ## he hangs back so far, degrees
const BACK_M := 0.2               ## and gets his weight so far behind him
const BITE_S := 0.7               ## thrown, it sits in a body so long
const SETTLE := 4.0               ## ticks from hitting the wall to sitting in it
const DROOP := 0.45               ## the shaft hangs so far down from straight out, radians
const STEEP := 0.8                ## how far out of the upright a face has to look for it to go in; not floors, and not undersides
var _bonus := 1.0
var _next := 1.0
var _by: Player                   ## stands and wrenches
var _done := 0.0
var _in := Transform3D.IDENTITY
var _reach := 0.0                 ## how far ahead of him the front of it gets in this swing, m
var _bite := Vector3.ZERO         ## where it went in
var _t := 0
var _sits := false                ## in the wall by itself
var _host: Prop                   ## or in this
var _rel := Transform3D.IDENTITY
var _from := Transform3D.IDENTITY


func _init() -> void:
	on_light = false


func strike_bonus() -> float:
	return _bonus


func on_taken(_by_him: Node3D) -> void:
	if _sits:
		_bonus = HARDER
	_leave()


# --- in a body -------------------------------------------------------------------------------------------------------

func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	fired(e.point)
	if thrown:
		_bonus = HARDER
		var at := Transform3D(_along(e.direction, Vector3.UP), e.point + e.direction * IN_M) * _point().affine_inverse()
		Attached.on(prop, victim, e.bone, victim.bone_now(e.bone).affine_inverse() * at, BITE_S, _off)
	else:
		_next = HARDER
		# it does not let go of him: he goes the way it is swung and in towards the one who swings it, not away
		var swung := e.swing.slide(Vector3.UP).slide(e.direction)
		e.direction = (swung.normalized() - e.direction * 0.7).normalized()


func _off() -> void:
	if prop.hp <= 0:
		PropBreaker.shatter(prop, Vector3.ZERO, prop.instigator)


# --- in the wall, with him at the other end --------------------------------------------------------------------------

## Nobody there but a wall: he places himself so the point gets to it, and again when he has held the blow back and walked.
func on_swing(by: Actor, heavy: bool) -> void:
	var p := by as Player
	var r := by.runner
	if p == null or not heavy or not r.tick in [maxi(r.def.windup - EARLY, 0) + 1, r.def.windup + 1]:
		return
	_reach = prop.front(ClipLibrary.get_clip(String(r.def.clip), by.main_left).prop(r.def.clip_contact_s), by.main_left)
	if p.target:
		return
	var far := _reach - IN_M
	var wall := _wall(by, 1.0, far + NEAR_M)
	if wall < INF:
		r.glide = by.facing() * maxf(wall - far, -STEP_M)
		r._from = r.tick


func on_contact(by: Actor, hits: int, heavy: bool) -> void:
	if hits > 0:
		_bonus = _next
		_next = 1.0
	elif heavy and by is Player:
		_bite = prop.global_transform * _point().origin
		var wall := _wall(by, _bite.y, _reach + 0.05)
		if wall < INF:
			_bite += by.facing() * (wall - (_bite - by.global_position).dot(by.facing()))
		if wall < INF or _in_wood(by):
			_by = by
			_done = 0.0
			_t = 0
			_in = prop.global_transform
			ImpactFx.chips(room(), _bite, -by.facing(), Defs.Mat.WOOD, 14)
			Events.prop_bumped.emit(prop, _bite, 60.0)
			fired(_bite)


## How far ahead of him there is a wall, m.
func _wall(by: Actor, up: float, far: float) -> float:
	var from := by.global_position + Vector3.UP * maxf(up, 0.2)
	var hit := by.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + by.facing() * far, Layers.WORLD))
	return INF if hit.is_empty() else from.distance_to(hit["position"])


## Wood it went through does not fly off: it hangs on the point.
func _in_wood(by: Actor) -> bool:
	for who: Variant in by.sweep.found:
		var p := who as Prop if is_instance_valid(who) else null
		if p and p.def.material == Defs.Mat.WOOD and p.state != Defs.PropState.BROKEN and not p.owns_hits:
			p.linear_velocity = Vector3.ZERO
			p.angular_velocity = Vector3.ZERO
			return true
	return false


func tick(_delta: float) -> void:
	if _by:
		_wrench()
	elif _sits:
		_sit()


## The hit stop goes on until he has it out: he hangs back in his arms, and the thing gives a little each way.
func _wrench() -> void:
	if not is_instance_valid(_by) or _by.held != prop or _by._pending or not _by.runner.active():
		_let_go()
		return
	_t += 1
	var b := _by.buffer
	var pulls := b.held("attack") or b.held("grab") or _by.intent.move.length() > 0.2
	if b.take("attack"):
		_done += TAP
	if pulls:
		_done += 1.0
		if _done < WRENCH * 0.5:
			_by.move_and_collide(_by.facing() * -BACK_M / (WRENCH * 0.5))
	var k := _done / WRENCH
	if k >= 1.0:
		_next = 1.0
		_bonus = HARDER
		ImpactFx.chips(room(), _bite, -_by.facing(), Defs.Mat.WOOD, 10)
		ImpactFx.dust(room(), _bite, 0.7, 8)
		var by := _by
		_let_go()
		by._end_attack()
		return
	_by.freeze_ticks = 2
	_by._recoil = true
	var body := _by.body
	var shake := Basis(Vector3.UP, sin(_t * 0.9) * SHAKE * (1.0 if pulls else 0.0)) * Basis(_by.facing().cross(Vector3.UP), sin(_t * 0.55) * SHAKE * k)
	body.pick_from = Transform3D(shake, _bite - shake * _bite) * _in
	body.pick = 0.0
	body.grasp = 0.0
	body.reach = 1.0
	body.lean = body.lean.lerp(Vector2(LEAN if pulls else 0.0, 0.0), 0.2)
	body.crouch = move_toward(body.crouch, 0.1 if pulls else 0.0, 0.015)


func _let_go() -> void:
	if is_instance_valid(_by):
		_by.body.pick = 1.0
		_by.body.grasp = 1.0
		_by.body.lean = Vector2.ZERO
		_by.body.crouch = 0.0
		_by.body.transition(8)
	_by = null


# --- in the wall, alone ----------------------------------------------------------------------------------------------

func on_ground_hit(point: Vector3, _impulse: float) -> void:
	if prop.state != Defs.PropState.THROWN:
		return
	var q := PhysicsShapeQueryParameters3D.new()
	var ball := SphereShape3D.new()
	ball.radius = 0.1
	q.shape = ball
	q.transform.origin = point
	q.collision_mask = Layers.WORLD | Layers.PROPS
	q.exclude = [prop.get_rid()]
	var hit := prop.get_world_3d().direct_space_state.get_rest_info(q)
	var out := (hit.get("normal", Vector3.ZERO) as Vector3).slide(Vector3.UP)
	if out.length() < STEEP:
		return
	out = out.normalized()
	var into := instance_from_id(hit["collider_id"]) as Prop
	if into and (into.def.material != Defs.Mat.WOOD or into.state == Defs.PropState.BROKEN):
		return
	_host = into
	_from = prop.global_transform
	prop.freeze_ticks = 0
	prop.freeze = true
	prop.anchor = PropAnchor.new(prop)
	prop.anchor.rest = Transform3D(_along(-out, Vector3.UP), (hit["point"] as Vector3) - out * IN_M) * _point().affine_inverse()
	prop.anchor.out = out
	prop.anchor.hold_ticks = int(WRENCH)
	prop.add_to_group("anchored")
	prop.set_state(Defs.PropState.ANCHORED)
	if _host:
		prop.add_collision_exception_with(_host)
		_rel = _host.global_transform.affine_inverse() * prop.anchor.rest
	_sits = true
	_t = 0
	ImpactFx.chips(room(), point, out, Defs.Mat.WOOD, 14)
	fired(point)


func _sit() -> void:
	if not prop.is_anchored():
		_leave()
		return
	if _host and (not is_instance_valid(_host) or _host.state in [Defs.PropState.BROKEN, Defs.PropState.HELD]):
		prop.come_loose()
		_leave()
		return
	if _host:
		prop.anchor.rest = _host.global_transform * _rel
	_t += 1
	if prop.anchor.ticks <= 0.0:
		prop.global_transform = _from.interpolate_with(prop.anchor.rest, minf(_t / SETTLE, 1.0))


func _leave() -> void:
	if _host and is_instance_valid(_host):
		prop.remove_collision_exception_with(_host)
	_host = null
	if _sits:
		prop.remove_from_group("anchored")
	_sits = false


# --- the point -------------------------------------------------------------------------------------------------------

## Where it is on the thing, +Y the way it goes in.
func _point() -> Transform3D:
	var m := prop.get_node_or_null("Point") as Node3D
	return m.transform.orthonormalized() if m else prop.grip_a(false) * Transform3D(Basis.IDENTITY, Vector3(0.0, prop.beyond_grip(false), 0.0))


## The point turned to go in along `way` (level), the hand's end hanging down from it.
func _along(way: Vector3, up: Vector3) -> Basis:
	var side := way.cross(up).normalized()
	var p := _point()
	var hand := (p.basis.inverse() * (prop._grip_a.position - p.origin)).slide(Vector3.UP)
	var y := way
	if hand.length() < 0.05:
		y = way.rotated(side, DROOP)      # a straight one: the shaft droops
		hand = Vector3.FORWARD
	var down := (-up).slide(y).normalized()
	var z := down.rotated(y, hand.signed_angle_to(Vector3.BACK, Vector3.UP))
	return Basis(y.cross(z), y, z)
