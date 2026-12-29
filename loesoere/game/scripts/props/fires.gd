class_name Fires
extends Node3D
## All that burns in the room: a robot, a thing, a rack or a pile of boxes. What burns is blackened and used up, sets fire to what is next to
## it, and goes out by itself: never more than MOST of them at a time, and what was lit by what was lit by the torch lights nothing more after
## GENERATIONS. Water and powder put it out. It is here only for as long as something burns.

const MOST := 16
const GENERATIONS := 3
const LASTS_S := {"robot": 4.5, "thing": 6.0, "place": 4.5}
const EVERY := 12                  ## ticks between two bites; not all of them on the same one
const HIM_NS := 9.0                ## out of a robot, a bite
const THING_NS := 85.0
const HOLDS := 130                 ## ticks before a thing begins to go to pieces of it
const FIXED_NS := 120.0
const NEAR_M := 0.55               ## what is no further off than this can catch fire,
const CATCHES := 0.45              ## as often as this, a bite,
const AFTER := 45                  ## once it has burnt so many ticks
const LIGHTS_NS := 60.0            ## what a bottle of gas or a fuse feels of it
const GOODS := 3                   ## boxes a bite
const COAL := Color(0.09, 0.08, 0.08)
const BURNS: Array[Defs.Mat] = [Defs.Mat.PAPER, Defs.Mat.FABRIC, Defs.Mat.WOOD]

static var one: Fires
static var _coal := {}             ## material -> the same, burnt
static var _raw := {}              ## and back again


class Flame extends RefCounted:
	var on: Node3D                 ## what burns; null: a place
	var kind := "place"
	var at := Vector3.ZERO
	var by: Node3D
	var t := 0
	var left := 0
	var gen := 0
	var fx: CPUParticles3D

var all: Array[Flame] = []
var _rng := RandomNumberGenerator.new()
var _near := PhysicsShapeQueryParameters3D.new()
var _sound: AudioStreamPlayer3D


static func of(room: Node3D) -> Fires:
	if not is_instance_valid(one) or one.is_queued_for_deletion():
		one = Fires.new()
		one.add_to_group("fires")
		room.add_child(one)
	return one


static func clear() -> void:
	_coal.clear()
	_raw.clear()


static func can_burn(p: Prop) -> bool:
	return (p.def.material in BURNS or p is LooseLimb) and p.state != Defs.PropState.BROKEN


func _ready() -> void:
	_rng.seed = 9
	_near.shape = SphereShape3D.new()
	(_near.shape as SphereShape3D).radius = NEAR_M
	_near.collision_mask = Layers.PROPS | Layers.RAGDOLL | Layers.WORLD
	_sound = AudioStreamPlayer3D.new()
	_sound.stream = load("res://audio/generated/burns.res")
	_sound.unit_size = 14.0
	add_child(_sound)
	_sound.play()


func _exit_tree() -> void:
	_sound.stop()
	if one == self:
		one = null


func burning(what: Node3D) -> Flame:
	for f in all:
		if f.on == what and what != null:
			return f
	return null


## It catches fire: `on` is a robot, a thing or the body of what stands there for good, or null for whatever is at `at`. What burns already
## goes on for as long as if it had just been lit. Null: there is fire enough.
func light(on: Node3D, at: Vector3, by: Node3D, gen := 0) -> Flame:
	if on is Opponent and (on as Opponent).dead or on is Player:
		return null
	var f := burning(on)
	if f == null and on == null:
		for o in all:
			if o.kind == "place" and o.at.distance_to(at) < NEAR_M * 0.8:
				f = o
	var kind := "robot" if on is Opponent else "thing" if on is Prop else "place"
	if f:
		if gen == 0:
			f.gen = 0
			f.left = roundi(LASTS_S[kind] * 60.0)
		return f
	if all.size() >= MOST:
		var old := all.filter(func(o: Flame) -> bool: return o.kind == "place")
		if kind == "place" or old.is_empty():
			return null
		_out(old[0])
	f = Flame.new()
	f.on = on
	f.kind = kind
	f.at = at
	f.by = by
	f.gen = gen
	f.left = roundi(LASTS_S[kind] * 60.0)
	f.t = all.size() * 5 % EVERY
	f.fx = ImpactFx.flames(self, at, 0.3 if kind != "thing" else 0.22)
	all.append(f)
	if on is Opponent:
		(on as Opponent).burn_for(LASTS_S[kind])
	return f


func _physics_process(_delta: float) -> void:
	for f: Flame in all.duplicate():
		f.t += 1
		f.left -= 1
		if f.left <= 0 or f.kind != "place" and not is_instance_valid(f.on):
			_out(f)
			continue
		if f.kind == "robot":
			f.at = (f.on as Opponent).bone_now(&"Spine").origin
		elif f.kind == "thing":
			f.at = f.on.global_transform * (f.on as Prop).center_of_mass
		if f.fx:
			f.fx.global_position = f.at
		if f.t % EVERY == 0:
			_burns(f)
	if all.is_empty():
		queue_free()
		return
	_sound.global_position = all[0].at
	_sound.volume_db = minf(-9.0 + all.size() * 1.2, 2.0)


func _burns(f: Flame) -> void:
	if _doused(f.at):
		if f.kind == "robot":
			(f.on as Opponent).burn_s = 0.0
		ImpactFx.dust(self, f.at, 0.5, 8, Color(0.75, 0.75, 0.75, 0.4))
		_out(f)
		return
	var spreads := f.gen < GENERATIONS and f.t > AFTER and _rng.randf() < CATCHES
	match f.kind:
		"robot": _on_him(f)
		"thing":
			chars(f.on, 0.85 if f.t > HOLDS else 0.5)
			if f.t > HOLDS:
				(f.on as Prop).struck(event(f.on, f.at, THING_NS, f.by))
			if is_instance_valid(f.on) and (f.on as Prop).state == Defs.PropState.BROKEN:
				f.left = mini(f.left, 40)
		"place":
			if is_instance_valid(f.on):
				Events.fixed_struck.emit(event(f.on, f.at, FIXED_NS, f.by))
	if Goods.one:
		Goods.one.burn(f.at, NEAR_M, GOODS)
	_near.transform.origin = f.at
	for hit in get_world_3d().direct_space_state.intersect_shape(_near, 16):
		var it := hit["collider"] as Node3D
		var who := it.get_meta(&"actor") as Node3D if it.has_meta(&"actor") else null
		if it is Prop and ((it as Prop).has_trait(&"ROCKET") or (it as Prop).has_trait(&"SALVO")):
			(it as Prop).struck(event(it, f.at, LIGHTS_NS, f.by))
		if not spreads:
			continue
		if who is Opponent and who != f.on:
			light(who, f.at, f.by, f.gen + 1)
			spreads = false
		elif it is Prop and it != f.on and can_burn(it) and burning(it) == null:
			light(it, f.at, f.by, f.gen + 1)
			spreads = false
		elif it != f.on and it.has_meta(&"whole") and (it.get_meta(&"stuff") as Array)[0] in BURNS and burning(it) == null:
			light(it, _side(it, f.at), f.by, f.gen + 1)
			spreads = false
	if spreads and Goods.one:
		var next := Goods.one.paper_near(f.at + Vector3(_rng.randf_range(-0.6, 0.6), 0.1, 0.0), NEAR_M)
		if next.is_finite():
			light(null, next, f.by, f.gen + 1)


func _on_him(f: Flame) -> void:
	var o := f.on as Opponent
	o.charred = o.charred or f.t > AFTER
	if o.dead or o.burn_s <= 0.0:
		f.left = mini(f.left, 50)
		return
	var e := event(o, f.at, HIM_NS, f.by)
	e.bone = &"UpperChest"
	e.direction = o.facing()
	Events.hit_landed.emit(e)


## There, on the side of it that is towards `from`.
static func _side(body: Node3D, from: Vector3) -> Vector3:
	return Goods.nearest(body, from) if body.get_child_count() > 0 and (body.get_child(0) as CollisionShape3D).shape is BoxShape3D else from


static func event(victim: Node3D, at: Vector3, ns: float, by: Variant) -> HitEvent:
	var e := HitEvent.new()
	e.attacker = by if is_instance_valid(by) else null
	e.victim = victim
	e.grinds = true
	e.burns = true
	e.point = at
	e.direction = Vector3(0.3, 0.95, 0.0).normalized()
	e.impulse_ns = ns
	return e


## Powder in the air or water on the floor there.
func _doused(at: Vector3) -> bool:
	for n in get_tree().get_nodes_in_group("clouds"):
		var c := n as Cloud
		if c.global_position.distance_to(at) < c.radius:
			return true
	for n in get_tree().get_nodes_in_group("patches"):
		var p := n as FloorPatch
		if p.kind == FloorPatch.Kind.WATER and p.life > 0.0 and at.y < 1.6 and p.near(at):
			return true
	return false


func _out(f: Flame) -> void:
	all.erase(f)
	if f.fx:
		f.fx.emitting = false
		f.fx.finished.connect(f.fx.queue_free)
		f.fx.one_shot = true


## Blackened, `k` of the way: every colour there is on it.
static func chars(what: Node3D, k: float) -> void:
	if float(what.get_meta(&"burnt", 0.0)) >= k:
		return
	what.set_meta(&"burnt", k)
	for n in what.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		if mi.mesh == null or mi.name.begins_with("Scar"):
			continue
		for i in mi.mesh.get_surface_count():
			var on := AimMark.plain(mi.get_active_material(i))
			var m := _raw.get(on, on) as StandardMaterial3D
			if m == null:
				continue
			var key := [m, k]
			if not _coal.has(key):
				_coal[key] = m.duplicate()
				(_coal[key] as StandardMaterial3D).albedo_color = Color(m.albedo_color.lerp(COAL, k), m.albedo_color.a)
				_raw[_coal[key]] = m
			mi.set_surface_override_material(i, _coal[key])
