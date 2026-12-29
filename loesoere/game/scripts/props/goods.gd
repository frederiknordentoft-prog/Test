class_name Goods
extends Node3D
## What the shop sells, by the row: tins, bottles, boxes, plates. As long as nobody touches it, it is a picture (one MultiMesh for
## each kind) and a still box for every dozen or so on a layer of its own, and costs nothing. A blow, a kick, a thing or a man in
## flight wakes what is round the place it struck: glass and china go to pieces there and then, the rest flies and rolls.

const MOST := 14                       ## no more than this goes at one blow; what stood on top of it comes down after
const REACH := Vector2(0.17, 0.5)     ## and so far round the first one it met, from the lightest blow to the hardest, m
const STRAY := 0.35                   ## the row he struck at may be so far in from the edge of the still box, m
const HARDEST_NS := 140.0
const OFF_MS := Vector2(1.6, 5.2)      ## how fast it goes off
const A_TICK := 3                      ## what falls down by itself does so one after the other, so many a tick
const AFTER := 3                       ## ticks from the one below is gone until it knows
const FLIES_MS := 2.5                  ## a thing slower than this knocks nothing over
const MAN_MS := 1.8
const MAN_M := 0.36
const MAN_NS := 110.0
const BURSTS_MS := 1.7                 ## glass that loses this much speed when it lands goes to pieces
const FELL_M := 0.2                    ## or any at all, from this far up
const FOLLOWED := 150                  ## ticks it is listened to
const SHARDS := 14                     ## pieces of glass that stay on the floor after one blow
const FIELD := 12                      ## so many to one still box, about
const TIN := Color(0.72, 0.74, 0.76)
const CREAM := Color(0.93, 0.9, 0.8)
## What it is called, what it is made of, kr., kg, how big it is, and the colours it comes in.
const KINDS := {
	&"daase": ["Dåser", Defs.Mat.METAL, 25, 0.45, Vector3(0.12, 0.14, 0.12), [Color(0.83, 0.16, 0.13), Color(0.93, 0.66, 0.1), Color(0.18, 0.5, 0.26)]],
	&"stor_daase": ["Dåser", Defs.Mat.METAL, 45, 0.9, Vector3(0.16, 0.17, 0.16), [Color(0.83, 0.16, 0.13), Color(0.94, 0.72, 0.12)]],
	&"flaske": ["Flasker", Defs.Mat.GLASS, 95, 0.9, Vector3(0.095, 0.32, 0.095), [Color(0.1, 0.32, 0.16), Color(0.36, 0.17, 0.07), Color(0.42, 0.06, 0.12)]],
	&"aeske": ["Æsker", Defs.Mat.PAPER, 45, 0.35, Vector3(0.19, 0.27, 0.08), [Color(0.13, 0.42, 0.72), Color(0.91, 0.48, 0.12), Color(0.78, 0.13, 0.3)]],
	&"tallerken": ["Tallerkener", Defs.Mat.CERAMIC, 75, 0.5, Vector3(0.25, 0.03, 0.25), [Color(0.93, 0.94, 0.95)]],
	&"glas": ["Glas", Defs.Mat.GLASS, 60, 0.25, Vector3(0.09, 0.13, 0.09), [Color(0.62, 0.83, 0.9)]],
	&"krus": ["Krus", Defs.Mat.CERAMIC, 65, 0.35, Vector3(0.105, 0.11, 0.105), [Color(0.95, 0.77, 0.2), Color(0.86, 0.3, 0.25), Color(0.24, 0.55, 0.62)]],
	&"ringbind": ["Ringbind", Defs.Mat.PAPER, 39, 0.4, Vector3(0.07, 0.31, 0.27), [Color(0.16, 0.3, 0.6), Color(0.72, 0.15, 0.17), Color(0.14, 0.45, 0.33)]],
	&"maling": ["Malerspande", Defs.Mat.METAL, 249, 2.5, Vector3(0.19, 0.2, 0.19), [Color(0.2, 0.55, 0.85), Color(0.95, 0.75, 0.15), Color(0.85, 0.25, 0.5)]],
	&"shaker": ["Shakere", Defs.Mat.PLASTIC, 99, 0.2, Vector3(0.1, 0.22, 0.1), [Color(0.1, 0.75, 0.65), Color(0.95, 0.35, 0.2)]],
	&"boette": ["Proteinbøtter", Defs.Mat.PLASTIC, 299, 1.0, Vector3(0.18, 0.21, 0.18), [Color(0.1, 0.1, 0.13), Color(0.85, 0.85, 0.88)]],
	&"legetoej": ["Legetøj", Defs.Mat.PAPER, 199, 0.6, Vector3(0.23, 0.2, 0.23), [Color(0.95, 0.4, 0.6), Color(0.25, 0.65, 0.9), Color(0.98, 0.8, 0.2), Color(0.5, 0.78, 0.35)]],
}

static var one: Goods                  ## the one of the room, null where nothing is sold

var ledger: Ledger
var worth := 0                         ## all of it together, kr.
var _what: Array[StringName] = []      ## by number: its kind, where it stands, its colour, whether it stands there
var _at: Array[Transform3D] = []
var _color: Array[Color] = []
var _up := PackedByteArray()
var _slot := PackedInt32Array()        ## its number among its own kind
var _bears := {}                       ## number -> the ones that stand on it
var _fields: Array[Dictionary] = []    ## {"body", "box", "ids", "left", "behind"}
var _in := {}                          ## number -> the one it is in
var _shown := {}                       ## kind -> MultiMeshInstance3D
var _shapes := {}
var _paint := {}
var _shard: BoxMesh
var _shard_shape := BoxShape3D.new()
var _falls: Array[Array] = []          ## [tick, number, how fast]
var _loose: Array[Array] = []          ## [body, kind, how fast it was, its colour, ticks left, how high it stood]
var _flying := {}                      ## thing -> how many it has taken with it
var _men := {}                         ## the same for who comes flying
var _query := PhysicsShapeQueryParameters3D.new()
var _ball := SphereShape3D.new()
var _rng := RandomNumberGenerator.new()
var _heard := -100


func _init() -> void:
	one = self
	_query.shape = _ball
	_query.collision_mask = Layers.GOODS
	_rng.seed = 3


func _ready() -> void:
	_shard = BoxMesh.new()
	_shard.size = Vector3(0.07, 0.012, 0.05)
	_shard_shape.size = _shard.size
	Events.goods_struck.connect(_on_struck)
	Events.prop_state_changed.connect(func(p: Node3D, _from: Defs.PropState, to: Defs.PropState) -> void:
		if to == Defs.PropState.THROWN:
			_flying[p] = 0
		else:
			_flying.erase(p))


func _exit_tree() -> void:
	if one == self:
		one = null


# --- setting it out --------------------------------------------------------------------------------------------------

## `across` x `high` x `deep` of them with the middle of the lowest front row at `at`, back along -Z. `behind`: glass that has to go
## before anything gets to them.
func rows(kind: StringName, at: Vector3, across: int, high: int, deep: int, behind: Node3D = null, gap := 0.012) -> void:
	var size: Vector3 = KINDS[kind][4]
	var ids: Array[int] = []
	for x in across:
		for z in deep:
			var below := -1
			for y in high:
				var to := at + Vector3((x - (across - 1) * 0.5) * (size.x + gap), y * size.y, -(z + 0.5) * (size.z + gap))
				below = put(kind, to, [below] if below >= 0 else [], _rng.randf_range(-0.05, 0.05))
				ids.append(below)
		if ids.size() >= FIELD or x == across - 1:
			_field(ids, behind)
			ids = []


## One of them, its foot at `at`. `on`: the numbers of those it stands on.
func put(kind: StringName, at: Vector3, on: Array = [], turn := 0.0) -> int:
	var i := _what.size()
	var colors: Array = KINDS[kind][5]
	_what.append(kind)
	_at.append(Transform3D(Basis(Vector3.UP, turn), at))
	_color.append(colors[_rng.randi() % colors.size()])
	_up.append(1)
	for b: int in on:
		(_bears.get_or_add(b, []) as Array).append(i)
	worth += int(KINDS[kind][2])
	return i


## The still box round some of them.
func _field(ids: Array[int], behind: Node3D = null) -> void:
	var box := AABB(_at[ids[0]].origin, Vector3.ZERO)
	for i in ids:
		var size: Vector3 = KINDS[_what[i]][4]
		box = box.merge(AABB(_at[i].origin - size * Vector3(0.5, 0.0, 0.5), size))
	box = box.grow(0.016)               # no blow slips in between two of them
	var b := StaticBody3D.new()
	b.collision_layer = Layers.GOODS
	b.collision_mask = 0
	b.position = box.get_center()
	var c := CollisionShape3D.new()
	c.shape = BoxShape3D.new()
	(c.shape as BoxShape3D).size = box.size
	b.add_child(c)
	add_child(b)
	_fields.append({"body": b, "box": box, "ids": ids.duplicate(), "left": ids.size(), "behind": behind})
	for i in ids:
		_in[i] = _fields[-1]


## Some that were put one by one, a still box for every dozen.
func stand_together(ids: Array[int]) -> void:
	for i in range(0, ids.size(), FIELD):
		_field(ids.slice(i, i + FIELD))


## When all of it has been put there: the picture of it.
func show_all() -> void:
	_slot.resize(_what.size())
	for kind: StringName in KINDS:
		var ids := range(_what.size()).filter(func(i: int) -> bool: return _what[i] == kind)
		if ids.is_empty():
			continue
		var many := MultiMesh.new()
		many.transform_format = MultiMesh.TRANSFORM_3D
		many.use_colors = true
		many.mesh = _mesh_of(kind)
		many.instance_count = ids.size()
		var on := MultiMeshInstance3D.new()
		on.multimesh = many
		on.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		add_child(on)
		_shown[kind] = on
		for n in ids.size():
			_slot[ids[n]] = n
			many.set_instance_transform(n, _at[ids[n]])
			many.set_instance_color(n, _color[ids[n]])


## All of it back where it was: a new shop.
func stand_again() -> void:
	_falls.clear()
	_loose.clear()
	_flying.clear()
	_men.clear()
	for i in _what.size():
		if not _up[i]:
			_up[i] = 1
			(_shown[_what[i]] as MultiMeshInstance3D).multimesh.set_instance_transform(_slot[i], _at[i])
	for f in _fields:
		f["left"] = (f["ids"] as Array).size()
		_solid(f, true)


func count() -> int:
	return _what.size()


func left() -> int:
	return _up.count(1)


## The place in the still box `body` nearest to `from`.
static func nearest(body: Node3D, from: Vector3) -> Vector3:
	var half := ((body.get_child(0) as CollisionShape3D).shape as BoxShape3D).size * 0.5
	return body.global_position + (from - body.global_position).clamp(-half, half)


static func _solid(f: Dictionary, on: bool) -> void:
	((f["body"] as Node).get_child(0) as CollisionShape3D).set_deferred("disabled", not on)


# --- what happens to it ----------------------------------------------------------------------------------------------

func _on_struck(e: HitEvent, at: Array[Vector3]) -> void:
	var way := (e.swing.normalized() * 0.7 + e.direction * 0.6).normalized() if e.swing != Vector3.ZERO else e.direction
	var ns := e.impulse_ns * Harm.hardness(e)
	var gone := 0
	for p in at:
		gone += strike(p, way, ns, MOST - gone)


## Something struck there, `ns` hard, going `way`: what is nearest goes first and fastest. Gives how many went.
func strike(at: Vector3, way: Vector3, ns: float, most := MOST) -> int:
	var hard := clampf(ns / HARDEST_NS, 0.0, 1.0)
	var far := lerpf(REACH.x, REACH.y, hard)
	var near: Array[Array] = []
	for f in _fields:
		if f["left"] == 0 or not (f["box"] as AABB).grow(far + STRAY).has_point(at) or f["behind"] and (f["behind"] as Node3D).visible:
			continue
		for i: int in f["ids"]:
			if _up[i]:
				var size: Vector3 = KINDS[_what[i]][4]
				var from := _at[i].origin + Vector3.UP * size.y * 0.5
				var d := maxf(from.distance_to(at) - size.x * 0.5, 0.0)
				if d < far + STRAY:
					near.append([d, i, from])
	near.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	if not near.is_empty():
		at = near[0][2]                 # from the first one it met
		for n in near:
			n[0] = (n[2] as Vector3).distance_to(at)
		near = near.filter(func(n: Array) -> bool: return n[0] < far)
		near.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	near.resize(mini(near.size(), most))
	var fast := lerpf(OFF_MS.x, OFF_MS.y, hard)
	var ids: Array[int] = []
	var speeds: Array[Vector3] = []
	for n in near:
		var aside := ((n[2] as Vector3) - at).slide(way).normalized()
		ids.append(n[1])
		speeds.append((way + aside * 0.35 + Vector3.UP * 0.35) * fast * (1.0 - 0.6 * float(n[0]) / far) * _rng.randf_range(0.8, 1.2))
	_go(ids, speeds, at, true)
	return ids.size()


## Where the nearest box of cardboard still stands, no more than `r` from `at`. INF: there is none.
func paper_near(at: Vector3, r: float) -> Vector3:
	var it := _paper(at, r)
	return INF * Vector3.ONE if it.is_empty() else _at[it[0][1]].origin + Vector3.UP * float((KINDS[_what[it[0][1]]][4] as Vector3).y) * 0.5


## [how far off, number] of each of them, nearest first.
func _paper(at: Vector3, r: float) -> Array[Array]:
	var out: Array[Array] = []
	for f in _fields:
		if f["left"] == 0 or not (f["box"] as AABB).grow(r).has_point(at) or f["behind"] and (f["behind"] as Node3D).visible:
			continue
		for i: int in f["ids"]:
			if _up[i] and KINDS[_what[i]][1] == Defs.Mat.PAPER and _at[i].origin.distance_to(at) < r:
				out.append([_at[i].origin.distance_to(at), i])
	out.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	return out


## Fire at `at`: `most` of the boxes round it are used up, and come off the debt. What stood on them comes down.
func burn(at: Vector3, r: float, most: int) -> int:
	var ids: Array[int] = []
	var speeds: Array[Vector3] = []
	for n: Array in _paper(at, r).slice(0, most):
		ids.append(n[1])
		speeds.append(Vector3.UP * 0.6)
	if not ids.is_empty():
		_go(ids, speeds, at, true, true)
	return ids.size()


## What held them up is gone, or shook: all in the box come down, or `most` of them, one after the other.
func let_fall(box: AABB, way := Vector3.ZERO, most := 1000) -> void:
	var now := Engine.get_physics_frames()
	var n := 0
	for f in _fields:
		if f["left"] == 0 or not box.intersects(f["box"]):
			continue
		for i: int in f["ids"]:
			if n < most and _up[i] and box.has_point(_at[i].origin + Vector3.UP * 0.01):
				_falls.append([now + 1 + n / A_TICK, i, way * _rng.randf_range(0.3, 0.8)])
				n += 1


## Off with them, paid for, and what stood on them is told. `struck`: by a blow, so glass is in pieces at once; `burnt`: what is left of them is black.
func _go(ids: Array[int], speeds: Array[Vector3], at: Vector3, struck: bool, burnt := false) -> void:
	var now := Engine.get_physics_frames()
	var many := {}
	var shards := 0
	for n in ids.size():
		var i := ids[n]
		if not _up[i]:
			continue
		_up[i] = 0
		_in[i]["left"] -= 1
		if _in[i]["left"] == 0:
			_solid(_in[i], false)
		var kind := _what[i]
		many[kind] = int(many.get(kind, 0)) + 1
		(_shown[kind] as MultiMeshInstance3D).multimesh.set_instance_transform(_slot[i], Transform3D(Basis.from_scale(Vector3.ZERO), _at[i].origin))
		for up: int in _bears.get(i, []):
			if _up[up]:
				_falls.append([now + AFTER, up, speeds[n] * 0.25])
		if burnt:
			_burst(kind, Fires.COAL, _at[i].origin, speeds[n], 1)
		elif struck and breaks(kind):
			var each := 2 if ids.size() < 8 else 1
			_burst(kind, _color[i], _at[i].origin, speeds[n], each if shards < SHARDS else 0)
			shards += each
		else:
			_set_off(i, speeds[n])
	for kind: StringName in many:
		if ledger:
			ledger.goods(KINDS[kind][0], many[kind], KINDS[kind][2], not struck)
		Events.goods_went.emit(KINDS[kind][1], at, many[kind], struck and breaks(kind))


static func breaks(kind: StringName) -> bool:
	return KINDS[kind][1] in [Defs.Mat.GLASS, Defs.Mat.CERAMIC]


## Loose, a thing of its own until it is swept up: nobody's, and in nobody's way.
func _set_off(i: int, v: Vector3) -> void:
	var kind := _what[i]
	var b := RigidBody3D.new()
	b.mass = KINDS[kind][3]
	b.collision_layer = Layers.DEBRIS
	b.collision_mask = Layers.WORLD | Layers.PROPS | Layers.ACTOR
	b.angular_damp = 0.9
	var mi := MeshInstance3D.new()
	mi.mesh = _mesh_of(kind)
	mi.set_surface_override_material(0, _painted(_color[i]))
	var size: Vector3 = KINDS[kind][4]
	mi.position.y = -size.y * 0.5
	var c := CollisionShape3D.new()
	c.shape = _shape_of(kind)
	b.add_child(mi)
	b.add_child(c)
	get_parent().add_child(b)
	b.global_transform = _at[i].translated(Vector3.UP * size.y * 0.5)
	b.reset_physics_interpolation()
	b.linear_velocity = v
	b.angular_velocity = Vector3.UP.cross(v) * 3.0 + Vector3(_rng.randf_range(-3.0, 3.0), _rng.randf_range(-3.0, 3.0), _rng.randf_range(-3.0, 3.0))
	DebrisBudget.add(b, true)
	_loose.append([b, kind, v, _color[i], FOLLOWED, b.global_position.y])


## In pieces: a handful in the air, and some that stay where they fall.
func _burst(kind: StringName, color: Color, at: Vector3, v: Vector3, stay: int) -> void:
	var size: Vector3 = KINDS[kind][4]
	var mid := at + Vector3.UP * size.y * 0.5
	ImpactFx.chips(get_parent() as Node3D, mid, v.normalized() + Vector3.UP * 0.4, KINDS[kind][1], 9, 2.0 + v.length() * 0.7, color.lightened(0.25), 1.3)
	for n in stay:
		shard(mid + Vector3(_rng.randf_range(-0.5, 0.5), _rng.randf_range(-0.4, 0.4), _rng.randf_range(-0.5, 0.5)) * size, v, color.lightened(0.15))


func shard(at: Vector3, v: Vector3, color: Color, big := 1.0) -> void:
	var b := RigidBody3D.new()
	b.mass = 0.1
	b.collision_layer = Layers.DEBRIS
	b.collision_mask = Layers.WORLD | Layers.PROPS
	var mi := MeshInstance3D.new()
	mi.mesh = _shard
	mi.scale = Vector3(big, 1.0, big)
	mi.material_override = _painted(color)
	var c := CollisionShape3D.new()
	c.shape = _shard_shape
	b.add_child(mi)
	b.add_child(c)
	get_parent().add_child(b)
	b.global_transform = Transform3D(Basis.from_euler(Vector3(_rng.randf(), _rng.randf(), _rng.randf()) * TAU), at)
	b.reset_physics_interpolation()
	b.linear_velocity = v * _rng.randf_range(0.3, 0.9) + Vector3(_rng.randf_range(-1.3, 1.3), _rng.randf_range(0.6, 2.2), _rng.randf_range(-1.3, 1.3))
	b.angular_velocity = Vector3(_rng.randf_range(-9.0, 9.0), _rng.randf_range(-9.0, 9.0), _rng.randf_range(-9.0, 9.0))
	DebrisBudget.add(b, true)


func _physics_process(_delta: float) -> void:
	if not _falls.is_empty():
		_step_falls()
	if not _loose.is_empty():
		_step_loose()
	for p: Variant in _flying.keys():
		if not is_instance_valid(p):
			_flying.erase(p)
			continue
		var t := p as Prop
		var v := t.linear_velocity
		if t.freeze or v.length() < FLIES_MS or _flying[p] >= MOST:
			continue
		var n := _through(t.global_transform * t.center_of_mass, clampf(t.bounds().size.length() * 0.3, 0.08, 0.3), v, t.mass * v.length() * maxf(t.def.bite, 0.3), MOST - int(_flying[p]))
		if n > 0:
			_flying[p] += n
			t.linear_velocity = v * t.mass / (t.mass + n * 0.15)


## A man down who is on the move takes along what he comes through.
func fell_in(man: Node3D, at: Vector3, v: Vector3) -> void:
	if v.length() > MAN_MS and int(_men.get(man, 0)) < MOST:
		var n := _through(at, MAN_M, v, MAN_NS, MOST - int(_men.get(man, 0)))
		if n > 0:
			_men[man] = int(_men.get(man, 0)) + n


func up_again(man: Node3D) -> void:
	_men.erase(man)


func _through(at: Vector3, wide: float, v: Vector3, ns: float, most: int) -> int:
	_ball.radius = wide
	_query.transform.origin = at
	var hit := get_world_3d().direct_space_state.intersect_shape(_query, 1)
	return 0 if hit.is_empty() else strike(at, v.normalized(), ns, most)


func _step_falls() -> void:
	var now := Engine.get_physics_frames()
	var ids: Array[int] = []
	var speeds: Array[Vector3] = []
	for f: Array in _falls.duplicate():
		if f[0] <= now and ids.size() < A_TICK:
			_falls.erase(f)
			if _up[f[1]]:
				ids.append(f[1])
				speeds.append(f[2])
	if not ids.is_empty():
		_go(ids, speeds, _at[ids[0]].origin, false)


## Where they land is heard, and glass breaks there.
func _step_loose() -> void:
	for l: Array in _loose.duplicate():
		l[4] -= 1
		if l[4] <= 0 or not is_instance_valid(l[0]) or (l[0] as RigidBody3D).sleeping:
			_loose.erase(l)
			continue
		var b := l[0] as RigidBody3D
		var lost := (b.linear_velocity - (l[2] as Vector3)).length()
		var lands := breaks(l[1]) and (l[5] as float) - b.global_position.y > FELL_M and b.linear_velocity.y > (l[2] as Vector3).y + 0.3
		l[2] = b.linear_velocity
		if lost < BURSTS_MS and not lands:
			continue
		if breaks(l[1]):
			_loose.erase(l)
			_burst(l[1], l[3], b.global_position - Vector3.UP * 0.05, l[2], 1)
			Events.goods_went.emit(KINDS[l[1]][1], b.global_position, 1, true)
			b.queue_free()
		elif Engine.get_physics_frames() - _heard > 2:
			_heard = Engine.get_physics_frames()
			Events.goods_landed.emit(KINDS[l[1]][1], b.global_position, lost)


# --- what it looks like ----------------------------------------------------------------------------------------------

func _painted(c: Color) -> StandardMaterial3D:
	if not _paint.has(c):
		var m := StandardMaterial3D.new()
		m.albedo_color = c
		m.roughness = 0.5
		_paint[c] = m
	return _paint[c]


func _shape_of(kind: StringName) -> Shape3D:
	if not _shapes.has(kind):
		var size: Vector3 = KINDS[kind][4]
		if kind in [&"aeske", &"ringbind", &"legetoej"]:
			_shapes[kind] = BoxShape3D.new()
			(_shapes[kind] as BoxShape3D).size = size
		else:
			_shapes[kind] = CylinderShape3D.new()
			(_shapes[kind] as CylinderShape3D).radius = size.x * 0.5
			(_shapes[kind] as CylinderShape3D).height = size.y
	return _shapes[kind]


var _meshes := {}

## Its foot is at 0. The first part of it has the colour of each one, the second always the same.
func _mesh_of(kind: StringName) -> ArrayMesh:
	if _meshes.has(kind):
		return _meshes[kind]
	var s: Vector3 = KINDS[kind][4]
	var r := s.x * 0.5
	var h := s.y
	var mesh := ArrayMesh.new()
	var own := SurfaceTool.new()
	var same := SurfaceTool.new()
	own.begin(Mesh.PRIMITIVE_TRIANGLES)
	same.begin(Mesh.PRIMITIVE_TRIANGLES)
	var also := CREAM
	match kind:
		&"daase", &"stor_daase":
			also = TIN
			_turned(own, [[r, h * 0.1], [r, h * 0.62]])
			_turned(same, [[0.0, 0.0], [r * 0.94, 0.0], [r * 0.94, h * 0.1], [r, h * 0.1]])
			_turned(same, [[r, h * 0.62], [r, h * 0.9], [r * 0.94, h], [r * 0.78, h * 0.97]])
			_turned(own, [[r * 0.78, h * 0.97], [0.0, h * 0.97]])
		&"flaske":
			_turned(own, [[0.0, 0.0], [r, 0.0], [r, h * 0.2]])
			_turned(own, [[r, h * 0.48], [r, h * 0.56], [r * 0.4, h * 0.74], [r * 0.4, h * 0.9]])
			_turned(same, [[r * 1.02, h * 0.2], [r * 1.02, h * 0.48]])
			_turned(same, [[r * 0.45, h * 0.9], [r * 0.45, h], [0.0, h]])
		&"tallerken":
			also = Color(0.24, 0.42, 0.72)
			_turned(own, [[0.0, 0.0], [r * 0.6, 0.0], [r, h * 0.8], [r * 0.92, h]])
			_turned(own, [[r * 0.8, h * 0.8], [r * 0.6, h * 0.55], [0.0, h * 0.55]])
			_turned(same, [[r * 0.92, h], [r * 0.8, h * 0.8]])
		&"glas":
			also = Color(0.36, 0.58, 0.68)
			_turned(own, [[0.0, 0.0], [r * 0.75, 0.0], [r, h], [r * 0.86, h]])
			_turned(same, [[r * 0.86, h], [r * 0.7, h * 0.3], [0.0, h * 0.3]])
		&"krus":
			also = Color(0.25, 0.18, 0.14)
			_turned(own, [[0.0, 0.0], [r * 0.9, 0.0], [r, h], [r * 0.82, h], [r * 0.82, h * 0.85]])
			_turned(same, [[r * 0.82, h * 0.85], [0.0, h * 0.85]])
			_box(own, AABB(Vector3(r * 0.9, h * 0.25, -r * 0.14), Vector3(r * 0.45, h * 0.5, r * 0.28)))
		&"maling":
			also = TIN
			_turned(same, [[0.0, 0.0], [r, 0.0], [r, h * 0.25]])
			_turned(own, [[r, h * 0.25], [r, h * 0.75]])
			_turned(same, [[r, h * 0.75], [r, h], [r * 0.85, h]])
			_turned(own, [[r * 0.85, h], [0.0, h]])
		&"shaker":
			also = Color(0.12, 0.12, 0.14)
			_turned(own, [[0.0, 0.0], [r * 0.8, 0.0], [r, h * 0.72]])
			_turned(same, [[r, h * 0.72], [r, h * 0.88], [r * 0.4, h * 0.92], [r * 0.4, h], [0.0, h]])
		&"boette":
			also = Color(0.95, 0.45, 0.1)
			_turned(own, [[0.0, 0.0], [r * 0.96, 0.0], [r * 0.96, h * 0.25]])
			_turned(same, [[r * 0.96, h * 0.25], [r * 0.96, h * 0.6]])
			_turned(own, [[r * 0.96, h * 0.6], [r * 0.96, h * 0.78], [r, h * 0.78], [r, h], [0.0, h]])
		_:
			var t := 0.002
			_box(own, AABB(Vector3(-s.x * 0.5, 0.0, -s.z * 0.5), s))
			if kind == &"ringbind":
				_box(same, AABB(Vector3(-s.x * 0.34, h * 0.45, s.z * 0.5 - t), Vector3(s.x * 0.68, h * 0.35, t * 2.0)))
				_box(same, AABB(Vector3(-s.x * 0.4, h - t, -s.z * 0.45), Vector3(s.x * 0.8, t * 2.0, s.z * 0.85)))
			else:
				_box(same, AABB(Vector3(-s.x * 0.5 - t, h * 0.3, -s.z * 0.5 - t), Vector3(s.x + t * 2.0, h * 0.28, s.z + t * 2.0)))
				if kind == &"legetoej":
					_box(same, AABB(Vector3(-s.x * 0.1, h - t, -s.z * 0.5), Vector3(s.x * 0.2, t * 2.0, s.z)))
	var tint := StandardMaterial3D.new()
	tint.vertex_color_use_as_albedo = true
	tint.vertex_color_is_srgb = true
	tint.roughness = 0.5
	for part: Array in [[own, tint], [same, _painted(also)]]:
		(part[0] as SurfaceTool).commit(mesh)
		mesh.surface_set_material(mesh.get_surface_count() - 1, part[1])
	_meshes[kind] = mesh
	return mesh


const SIDES := 10

## Turned round the upright: `line` is how far out and how high, from below.
static func _turned(to: SurfaceTool, line: Array) -> void:
	for k in line.size() - 1:
		var a := Vector2(line[k][0], line[k][1])
		var b := Vector2(line[k + 1][0], line[k + 1][1])
		var out := Vector2(b.y - a.y, a.x - b.x).normalized()
		for i in SIDES:
			var p := Vector3.RIGHT.rotated(Vector3.UP, TAU * i / SIDES)
			var q := Vector3.RIGHT.rotated(Vector3.UP, TAU * (i + 1) / SIDES)
			for v: Array in [[p, a], [p, b], [q, b], [p, a], [q, b], [q, a]]:
				to.set_color(Color.WHITE)
				to.set_normal((v[0] as Vector3) * out.x + Vector3.UP * out.y)
				to.add_vertex((v[0] as Vector3) * (v[1] as Vector2).x + Vector3.UP * (v[1] as Vector2).y)


static func _box(to: SurfaceTool, box: AABB) -> void:
	for axis in 3:
		for side: float in [0.0, 1.0]:
			var n := Vector3.ZERO
			n[axis] = side * 2.0 - 1.0
			var u := Vector3.ZERO
			u[(axis + 1) % 3] = box.size[(axis + 1) % 3]
			var w := Vector3.ZERO
			w[(axis + 2) % 3] = box.size[(axis + 2) % 3]
			var o := box.position
			o[axis] += box.size[axis] * side
			for v: Vector3 in ([o, o + u + w, o + u, o, o + w, o + u + w] if side > 0.0 else [o, o + u, o + u + w, o, o + u + w, o + w]):
				to.set_color(Color.WHITE)
				to.set_normal(n)
				to.add_vertex(v)
