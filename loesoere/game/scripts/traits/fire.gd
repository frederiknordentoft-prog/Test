extends PropTrait
## A gas torch for weeds: held down it blows a flame two metres out. A robot in it burns and goes on burning, so do cardboard, paper, cloth and
## wood, and it is not long before the glass goes or a bottle of gas does. What burns is up to Fires. The bottle does not last for ever.

const LASTS_S := 12.0
const EVERY := 6
const READY := 0.5
const FAR_M := 2.1                 ## from the nozzle
const WIDE_M := 0.3
const HIM_NS := 11.0               ## out of a robot, a bite: the rest he does himself
const THING_NS := 70.0
const HIGH_M := 1.05
const LOW_M := 0.35
const CONE := 0.8
const MOST := 4                    ## things a bite

var left := LASTS_S
var motor: Motor
var _t := 0
var _idle := 9
var _at := Vector3.INF
var _jet: CPUParticles3D
var _q := PhysicsShapeQueryParameters3D.new()


func setup() -> void:
	motor = Motor.on_prop(prop)
	_q.shape = CapsuleShape3D.new()
	(_q.shape as CapsuleShape3D).radius = WIDE_M
	_q.collision_mask = Layers.PROPS | Layers.RAGDOLL | Layers.GOODS | Layers.WORLD


func runs_s() -> float: return maxf(left, 0.0)
func can_hold() -> bool: return left > 0.0 and motor != null
func aims_at() -> Vector3: return _at
func stoops() -> bool: return false


func on_taken(by: Node3D) -> void:
	super(by)
	if left > 0.0 and motor:
		motor.start()


func tick(_delta: float) -> void:
	_idle += 1
	if _jet and _idle > 1:
		_jet.emitting = false


func hold(by: Actor, delta: float) -> bool:
	if left <= 0.0:
		return false
	left -= delta
	_t += 1
	motor.start()
	motor.races = true
	if left <= 0.0:
		motor.dry = true
	_at = _points(by)
	if motor.on < READY:
		return true
	_idle = 0
	var mouth := prop.nozzle.global_transform
	var far := _reaches(mouth.origin, mouth.basis.y)
	_blow(mouth, far)
	if _t % EVERY == 0:
		_bites(by, mouth, far)
	return true


## At him he points at, or who is ahead, the thing or the shelf, what stands ahead when he points at nothing, or a little down before him. Far enough off that the nozzle never gets past it.
func _points(by: Actor) -> Vector3:
	var i := (by as Player).intent if by is Player else null
	var to := by.global_position + by.facing() * 3.0 + Vector3.UP * 0.7
	var him: Actor = i.who if i and is_instance_valid(i.who) and not i.who.dead else null
	for a in around(by.global_position, FAR_M + 1.4, [by]) if him == null else []:
		if (a.body_at() - by.global_position).slide(Vector3.UP).normalized().dot(by.facing()) > CONE:
			him = a
			break
	if him:
		to = him.body_at() + Vector3.UP * (LOW_M if him.is_down() else HIGH_M)
	elif i and is_instance_valid(i.on):
		to = i.on.global_position
	elif i and is_instance_valid(i.stands):
		to = i.at
	else:
		var stood := HitResolver.fixed_ahead(by, FAR_M, by.facing())
		if not stood.is_empty():
			to = stood["position"]
	var from := by.global_position + Vector3.UP * 1.0
	return from + (to - from).normalized() * 8.0


## As far as the first wall, shelf or table.
func _reaches(from: Vector3, way: Vector3) -> float:
	var hit := prop.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + way * FAR_M, Layers.WORLD))
	return FAR_M if hit.is_empty() else maxf(from.distance_to(hit["position"]) + 0.1, 0.3)


func _bites(by: Actor, mouth: Transform3D, far: float) -> void:
	var shape := _q.shape as CapsuleShape3D
	shape.height = maxf(far, WIDE_M * 2.0)
	var way := mouth.basis.y.normalized()
	_q.transform = Transform3D(mouth.basis.orthonormalized(), mouth.origin + way * far * 0.5)
	_q.exclude = [prop.get_rid()]
	var fires := Fires.of(room())
	var had: Array[Node3D] = []
	var rows: Array[Vector3] = []
	var end := mouth.origin + way * far
	for hit in prop.get_world_3d().direct_space_state.intersect_shape(_q, 32):
		var it := hit["collider"] as Node3D
		var who := it.get_meta(&"actor") as Node3D if it.has_meta(&"actor") else it
		if who in had or had.size() >= MOST:
			continue
		had.append(who)
		if who is Opponent:
			var o := who as Opponent
			if o.dead or not o.can_be_hit():
				continue
			var e := _event(by, o, o.bone_now(&"UpperChest").origin, HIM_NS, way)
			e.bone = &"UpperChest"
			Events.hit_landed.emit(e)
			fires.light(o, e.point, by)
		elif it is Prop:
			var p := it as Prop
			if not p.can_grab():
				continue
			if Fires.can_burn(p):
				fires.light(p, p.global_position, by)
			else:
				var e := _event(by, p, p.nearest(mouth.origin), THING_NS, way)
				Events.hit_landed.emit(e)
				p.struck(e)
		elif (it as CollisionObject3D).collision_layer == Layers.GOODS:
			rows.append(Goods.nearest(it, end))
		elif it.has_meta(&"whole"):
			var at := Fires._side(it, mouth.origin)
			if (it.get_meta(&"stuff") as Array)[0] in Fires.BURNS:
				fires.light(it, at, by)
			else:
				Events.fixed_struck.emit(_event(by, it, at, THING_NS, way))
	if not rows.is_empty():
		var lit := Goods.one.paper_near(rows[0], Fires.NEAR_M)
		if lit.is_finite():
			fires.light(null, lit, by)
		else:
			Events.goods_struck.emit(_event(by, null, rows[0], THING_NS, way), [rows[0]] as Array[Vector3])
	motor.bites = not had.is_empty()
	fired(end)


func _event(by: Actor, victim: Node3D, at: Vector3, ns: float, way: Vector3) -> HitEvent:
	var e := Fires.event(victim, at, ns, by)
	e.direction = way.slide(Vector3.UP).normalized()
	return e


func _blow(mouth: Transform3D, far: float) -> void:
	if _jet == null:
		_jet = ImpactFx.torch(prop)
		if _jet == null:
			return
		_jet.top_level = true
		_jet.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_jet.global_transform = Transform3D(mouth.basis.orthonormalized(), mouth.origin)
	_jet.lifetime = clampf(far / 6.0, 0.08, 0.36)
	_jet.emitting = true
