extends PropTrait
## The floor carries the blow on: whoever stands near where it came down staggers away from there. The wave moves people and
## hurts nobody. A ring of dust says it has somebody, and sweat or pixels fly off each of them when it is there: down beside
## everybody it only knocks up the dust any heavy thing does, and swung past them through the air it does nothing.

const WAVE_M := 1.5
const HIS_M := 0.25                ## and it has him when it is at his feet, not only at the middle of him
const OUT_TICKS := 14             ## until the ring is all the way out
const NS := 50.0                  ## what it moves them with
const THUD_NS := 160.0            ## the room hears and feels it as a heavy thing coming down
const LOW_M := 0.6                ## in flight it is the floor that counts, not a wall on the way there
const FLOOR_M := 0.35            ## swung at nobody it struck the floor when it is no higher than this over it
const SHOOK := 0.5                ## how much sweat it knocks off the player, 0..1,
const SHOOK_OUT := 12             ## and how many pixels out of a robot
const PUFFS := 64
const PUFF_M := 0.17
const FROM_M := 0.25
var _struck: Array[Actor] = []    ## by the thing itself in this blow
var _at := Vector3.ZERO
var _spent := false               ## one wave to a flight
var _drops := false               ## thrown it comes down somewhere, also when it does so softly, off a wall


func _init() -> void:
	on_light = false


func on_taken(_by: Node3D) -> void:
	_spent = false
	_drops = true
	_struck.clear()


func on_launched(_v: Vector3) -> void:
	_spent = false
	_drops = false


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if thrown and _spent:
		return
	victim.escalate(Defs.Reaction.STUMBLE)
	if _struck.is_empty():
		_at = e.seen_at()
	_struck.append(victim)
	if thrown and prop.hp > 1:
		_wave(_at, prop.instigator)


## What goes to pieces against him sends the ring out when it does.
func on_break(_where: Vector3, _v: Vector3) -> void:
	if not _struck.is_empty() and not _spent:
		_wave(_at, prop.instigator)


func on_contact(by: Actor, hits: int, heavy: bool) -> void:
	if not heavy or by.runner.stopped:       # it never got to the floor
		return
	if hits == 0:
		if _low(by.body.prop_world) > FLOOR_M:
			return
		var long := prop.def.grip in [Defs.Grip.ONE_HAND, Defs.Grip.LONG]
		_at = prop.global_transform * prop.grip_a(by.main_left) * Vector3(0.0, prop.beyond_grip(by.main_left), 0.0) if long else prop.global_position
	_wave(_at, by)


## How high over the floor the lowest of it is when it is at `at`, m.
func _low(at: Transform3D) -> float:
	return prop.shapes.map(func(c: CollisionShape3D) -> float: return (at * c.transform * c.shape.get_debug_mesh().get_aabb()).position.y).min()


func on_ground_hit(point: Vector3, _impulse: float) -> void:
	if prop.state == Defs.PropState.THROWN and not _spent and point.y < LOW_M:
		_wave(point, prop.instigator)


func tick(_delta: float) -> void:
	if _drops and prop.state == Defs.PropState.THROWN and prop.global_position.y < LOW_M \
			and prop.get_colliding_bodies().any(func(b: Node3D) -> bool: return b is StaticBody3D):
		_wave(prop.global_position, prop.instigator)


func on_rest() -> void:
	if _drops:
		_wave(prop.global_position, prop.instigator)


func _wave(at: Vector3, by: Node3D) -> void:
	_spent = true
	_drops = false
	at = at.slide(Vector3.UP)
	var has := not _struck.is_empty()
	for a in around(at, WAVE_M + HIS_M, _struck + [by]):
		if a.is_down() or not a.can_be_hit():
			continue
		var out := (a.body_at() - at).slide(Vector3.UP)
		var e := HitEvent.new()
		e.attacker = by
		e.victim = a
		e.prop = prop
		e.jet = true
		e.bone = &"Hips"
		e.point = a.body_at() + Vector3.UP * 0.9
		e.direction = out.normalized() if out.length() > 0.05 else Vector3.RIGHT
		e.impulse_ns = NS
		e.hurt = 0.0
		e.hitstop = maxi(roundi(OUT_TICKS * out.length() / WAVE_M), 2)      # he gives way when the ring is there
		Events.hit_landed.emit(e)
		if a._pending == e:
			a.escalate(Defs.Reaction.STUMBLE)
		has = true
		var here := room()                   # the thing itself may be in pieces by then
		var shows := a.create_tween().set_process_mode(Tween.TWEEN_PROCESS_PHYSICS)
		shows.tween_callback(func() -> void:
			if a is Player:
				ImpactFx.sweat(here, a.head().origin, e.direction, SHOOK)
			else:
				PixelBlood.burst(here, a.head().origin, e.direction, SHOOK_OUT)).set_delay(e.hitstop / 60.0)
	_struck.clear()
	if has:
		_ring(at)
	Events.prop_bumped.emit(prop, at, THUD_NS)
	fired(at)


## Every puff starts at the middle, is braked, and lies still just inside the edge.
func _ring(at: Vector3) -> void:
	if ImpactFx._blind or room() == null:
		return
	var p := ImpactFx._soft_particles(ImpactFx.BEATEN, PUFF_M, PUFF_M * 2.0)
	var way := PackedVector3Array()
	var from := PackedVector3Array()
	for i in PUFFS:
		way.append(Vector3.RIGHT.rotated(Vector3.UP, TAU * i / PUFFS))
		from.append(way[i] * FROM_M)
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_DIRECTED_POINTS
	p.emission_points = from
	p.emission_normals = way
	p.amount = PUFFS * 2
	var s := OUT_TICKS / 60.0
	var v := 2.0 * (WAVE_M - PUFF_M - FROM_M) / s
	p.lifetime = s * 2.4
	p.explosiveness = 1.0
	p.direction = Vector3.BACK          # along each point's own normal
	p.spread = 0.0
	p.initial_velocity_min = v
	p.initial_velocity_max = v
	p.damping_min = v / s
	p.damping_max = v / s
	p.gravity = Vector3.ZERO
	ImpactFx._go(room(), p, at + Vector3.UP * 0.1)
