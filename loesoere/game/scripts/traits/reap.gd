extends PropTrait
## Hold it down and he swings it from his hips, from side to side just over the floor: whatever is low within the length of the pole is cut
## each time it comes by, all of them and not one at a time. A robot loses his legs under him. Four seconds more than ten in the tank.

const LASTS_S := 14.0
const READY := 0.6
const EVERY := 3                   ## ticks between two bites
const SIDE_DEG := 58.0             ## so far to each side
const TICKS := 50.0                ## there and back
const POINTS := Vector2(8.0, -4.3)      ## ahead and up, m: on past where the blade then is, just over the floor
const HEAD_M := 0.36               ## what is no further from the middle of the blade than this it cuts
const HIGH_M := 0.5                ## and no higher up than this
const NS := 46.0                   ## out of a leg, a bite
const PUSH := 0.35
const THING_NS := 105.0
const MOST := 3                    ## things a bite
const LEGS: Array[StringName] = [&"LeftLowerLeg", &"RightLowerLeg", &"LeftFoot", &"RightFoot", &"LeftUpperLeg", &"RightUpperLeg"]

var left := LASTS_S
var motor: Motor
var _t := 0
var _idle := 9
var _aside := 0.0
var _cut := {}                     ## robot -> the bites he has had
var _way := Vector3.ZERO
var _ball := PhysicsShapeQueryParameters3D.new()


func setup() -> void:
	motor = Motor.on_prop(prop)
	_ball.shape = CylinderShape3D.new()
	(_ball.shape as CylinderShape3D).radius = HEAD_M
	(_ball.shape as CylinderShape3D).height = HIGH_M
	_ball.collision_mask = Layers.WORLD | Layers.PROPS | Layers.RAGDOLL | Layers.GOODS


func runs_s() -> float: return maxf(left, 0.0)
func can_hold() -> bool: return left > 0.0 and motor != null
func stoops() -> bool: return false
func turned() -> float: return _aside


func on_taken(by: Node3D) -> void:
	super(by)
	if left > 0.0 and motor:
		motor.start()


func aims_at() -> Vector3:
	var by := prop.holder as Actor
	return by.global_position + by.facing() * POINTS.x + Vector3.UP * POINTS.y if by else Vector3.INF


func tick(_delta: float) -> void:
	_idle += 1
	if _idle > 2 and _t > 0:           # let go of: the next time it begins from the middle
		_t = 0
		_aside = 0.0
		_cut.clear()


func hold(by: Actor, delta: float) -> bool:
	if left <= 0.0:
		return false
	_idle = 0
	left -= delta
	motor.start()
	motor.races = true
	if left <= 0.0:
		motor.dry = true
		ImpactFx.dust(room(), prop.global_position, 0.6, 8, Color(0.3, 0.3, 0.3, 0.5))
	if motor.on < READY:
		return true
	_t += 1
	var a := TAU * _t / TICKS
	_aside = deg_to_rad(SIDE_DEG) * sin(a)
	_way = by.facing().cross(Vector3.UP) * -signf(cos(a))
	if _t % EVERY == 0:
		_reaps(by)
	return true


## All that is low, there where the blade is now.
func _reaps(by: Actor) -> void:
	var at := prop.nozzle.global_position
	at.y = by.global_position.y + HIGH_M * 0.5 + 0.04
	_ball.transform.origin = at
	_ball.exclude = [prop.get_rid()]
	var legs := {}
	var things: Array[Prop] = []
	var rows: Array[Vector3] = []
	var stands: Node3D = null
	for hit in prop.get_world_3d().direct_space_state.intersect_shape(_ball, 40):
		var it := hit["collider"] as Node3D
		if it is Prop:
			if (it as Prop).can_grab() and things.size() < MOST and not it in things:
				things.append(it)
		elif it.has_meta(&"actor"):
			var o := it.get_meta(&"actor") as Opponent
			if o and o.can_be_hit() and not o.dead and (not legs.has(o) or _nearer(it, legs[o], at)):
				legs[o] = it
		elif (it as CollisionObject3D).collision_layer == Layers.GOODS:
			if rows.size() < MOST:
				rows.append(Goods.nearest(it, at))
		elif it.has_meta(&"whole") and stands == null:
			stands = it
	for o: Opponent in legs:
		_legs(by, o, legs[o])
	for p in things:
		var e := _event(by, p, p.nearest(at), THING_NS)
		Events.hit_landed.emit(e)
		p.struck(e)
	if not rows.is_empty():
		Events.goods_struck.emit(_event(by, null, rows[0], THING_NS), rows)
	if stands:
		var e := _event(by, stands, at, THING_NS)
		Events.fixed_struck.emit(e)
	motor.bites = not (legs.is_empty() and things.is_empty() and rows.is_empty() and stands == null)
	if motor.bites:
		fired(at)


## A leg before anything else of him, and of those the nearest.
static func _nearer(a: Node3D, b: Node3D, at: Vector3) -> bool:
	var leg_a := StringName(a.get("bone_name")) in LEGS
	return leg_a if leg_a != (StringName(b.get("bone_name")) in LEGS) else a.global_position.distance_squared_to(at) < b.global_position.distance_squared_to(at)


func _event(by: Actor, victim: Node3D, at: Vector3, ns: float) -> HitEvent:
	var e := HitEvent.new()
	e.attacker = by
	e.victim = victim
	e.prop = prop
	e.grinds = true
	e.point = at
	e.direction = _way
	e.swing = _way * 6.0
	e.impulse_ns = ns / prop.def.bite if not victim is Opponent else ns
	e.tears = prop.def.tears
	return e


func _legs(by: Actor, o: Opponent, bone: Node3D) -> void:
	var e := _event(by, o, bone.global_position, NS * PUSH)
	e.bone = StringName(bone.get("bone_name"))
	e.touch = e.point
	e.hurt = 1.0 / PUSH
	Events.hit_landed.emit(e)
	_cut[o] = int(_cut.get(o, 0)) + 1
	if _cut[o] == 2 and not o.is_down():
		o.escalate(Defs.Reaction.KNOCKDOWN)

