extends PropTrait
## Shoved off it starts, and for three and a half seconds it drives by itself and mows down whatever is in its way: legs, things, tables
## and racks. What it cannot get through it turns away from. Every run wears it.

const RUNS_S := 3.5
const MS := 4.8
const CHEWS_MS := 1.5              ## while it has something in it
const EVERY := 4                   ## ticks between two bites
const LEG_NS := 60.0               ## out of a robot, a bite: three of them are the end of a leg
const NS := 40.0                   ## and into the player
const PUSH := 0.3                  ## how much of that moves him
const HIM := 0.32                  ## and what it is to the player,
const HIM_EVERY := 24              ## who is only caught by it now and then
const HIS_M := 0.95
const HIS_OWN := 40                ## ticks before it can get whoever sent it off
const THING_NS := 170.0
const FRONT := Vector3(0.62, 0.42, 0.34)      ## what is so near before it is in it, m
const MOST := 3                    ## things in one bite
const GIVES_UP := 48               ## ticks in the same rack
const STANDS := 0.3                ## it gets nowhere when it has less of its speed left than this,
const STANDS_TICKS := 7            ## and for so long
const BRAKES_S := 1.0
const TURNS := 9.0
const RIGHTS := 12.0               ## how it is kept on its wheels
var motor: Motor
var way := Vector3.ZERO            ## it runs, and which way
var _left := 0.0
var _t := 0
var _stood := 0
var _chewed := 0                   ## ticks in what stands there for good
var _him := -100
var _met := {}


func setup() -> void:
	motor = Motor.on_prop(prop)


func on_launched(v: Vector3) -> void:
	super(v)
	if v.slide(Vector3.UP).length() < 1.0 or motor == null:
		return
	if way == Vector3.ZERO:
		fired(prop.global_position)
	way = v.slide(Vector3.UP).normalized()
	_left = RUNS_S
	_t = 0
	_stood = 0
	_met.clear()
	prop.owns_hits = true
	motor.start()


func tick(delta: float) -> void:
	if way == Vector3.ZERO:
		if _left > -BRAKES_S and _left < 0.0:          # the blade takes the way off it
			_left -= delta
			prop.linear_velocity *= 0.92
		return
	_left -= delta
	_t += 1
	if _left <= 0.0 or prop.holder:
		_ends()
		return
	motor.races = true
	var chews := _bites() if _t % EVERY == 0 else motor.on > 0.0 and _chewed > 0
	motor.bites = chews
	_him_too()
	var fast := prop.linear_velocity.dot(way)
	_stood = _stood + 1 if _t > 12 and fast < (CHEWS_MS if chews else MS) * STANDS else 0
	if _stood > STANDS_TICKS and not chews or _chewed > GIVES_UP:
		_turns()
	prop.sleeping = false
	var on := move_toward(fast, CHEWS_MS if chews else MS, 0.5)
	prop.linear_velocity = Vector3(way.x * on, minf(prop.linear_velocity.y, 0.3), way.z * on)
	var its := -prop.global_basis.z.slide(Vector3.UP).normalized()
	prop.angular_velocity = prop.global_basis.y.cross(Vector3.UP) * RIGHTS + Vector3.UP * its.signed_angle_to(way, Vector3.UP) * TURNS



func _ends() -> void:
	way = Vector3.ZERO
	prop.owns_hits = false
	if prop.wear():
		prop.break_after(20)


## Off to the side of what stopped it, back the way there is room.
func _turns() -> void:
	_stood = 0
	_chewed = 0
	var from := prop.global_position + Vector3.UP * 0.1
	var best := -way
	var far := 0.0
	for deg: float in [75.0, -75.0, 110.0, -110.0, 150.0, -150.0, 180.0]:
		var to := way.rotated(Vector3.UP, deg_to_rad(deg))
		var hit := prop.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + to * 5.0, Layers.WORLD | Layers.CASE))
		var free: float = 5.0 if hit.is_empty() else from.distance_to(hit["position"])
		if free > far + 0.5:
			far = free
			best = to
	way = best


## All that is in it now. True when something of it still stands.
func _bites() -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = BoxShape3D.new()
	(q.shape as BoxShape3D).size = FRONT
	var b := prop.bounds()
	q.transform = Transform3D(Basis.looking_at(way), prop.global_position + way * (b.size.x * 0.5 + 0.16))
	q.transform.origin.y = FRONT.y * 0.5 + 0.04
	q.collision_mask = Layers.WORLD | Layers.PROPS | Layers.RAGDOLL | Layers.GOODS
	q.exclude = [prop.get_rid()]
	var bones := {}
	var things: Array[Prop] = []
	var stands: Node3D = null
	var rows: Array[Vector3] = []
	for hit in prop.get_world_3d().direct_space_state.intersect_shape(q, 40):
		var it := hit["collider"] as Node3D
		if it is Prop:
			if not it in things and (it as Prop).can_grab() and things.size() < MOST:
				things.append(it)
		elif it.has_meta(&"actor"):
			var a := it.get_meta(&"actor") as Node3D
			if a is Opponent and (not bones.has(a) or it.global_position.y < (bones[a] as Node3D).global_position.y):
				bones[a] = it
		elif (it as CollisionObject3D).collision_layer == Layers.GOODS:
			if rows.is_empty():
				rows.append(Goods.nearest(it, q.transform.origin))
		elif it.has_meta(&"whole"):
			stands = it
	for a: Opponent in bones:
		if not a.dead and a.can_be_hit():
			_legs(a, bones[a])
	for p in things:
		var e := _event(p, p.nearest(q.transform.origin), THING_NS / prop.def.bite)
		Events.hit_landed.emit(e)
		p.struck(e)
	if not rows.is_empty():
		Events.goods_struck.emit(_event(null, rows[0], THING_NS * PUSH / prop.def.bite), rows)
	_chewed = _chewed + EVERY if stands else 0
	if stands:
		Events.fixed_struck.emit(_event(stands, q.transform.origin + Vector3.UP * 0.2, THING_NS / prop.def.bite))
	return stands != null or things.any(func(p: Prop) -> bool: return is_instance_valid(p) and p.state != Defs.PropState.BROKEN and p.mass > 4.0)


func _event(victim: Node3D, at: Vector3, ns: float) -> HitEvent:
	var e := HitEvent.new()
	e.attacker = prop.instigator
	e.victim = victim
	e.prop = prop
	e.grinds = true
	e.point = at
	e.direction = way
	e.impulse_ns = ns
	return e


## It takes them away under him, and goes over what lies there.
func _legs(a: Opponent, bone: Node3D) -> void:
	var e := _event(a, bone.global_position, LEG_NS * PUSH)
	e.bone = StringName(bone.get("bone_name"))
	e.touch = e.point
	e.hurt = 1.0 / PUSH
	Events.hit_landed.emit(e)
	if not _met.has(a):
		_met[a] = true
		a.escalate(Defs.Reaction.KNOCKDOWN)


## The player is no safer from it than others, but he saw it coming.
func _him_too() -> void:
	if _t - _him < HIM_EVERY:
		return
	for n in prop.get_tree().get_nodes_in_group("actors"):
		var p := n as Player
		if p == null or p.dead or not p.can_be_hit() or p == prop.instigator and _t < HIS_OWN:
			continue
		var to := (p.global_position - prop.global_position).slide(Vector3.UP)
		if to.length() < HIS_M and to.normalized().dot(way) > 0.5:
			_him = _t
			var e := _event(p, p.global_position + Vector3.UP * 0.3, NS)
			e.grinds = false
			e.bone = &"LeftLowerLeg"
			e.hurt = HIM
			e.moves = 1.0
			Events.hit_landed.emit(e)
			p.trip(way * 2.5)
