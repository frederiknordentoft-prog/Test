class_name PixelBlood
extends MultiMeshInstance3D
## What a robot has in him: small blue cubes that spurt out along the blow from where it struck, bounce once and lie on the floor as
## pixels in a grid until they shrink away. Plain ornament: nobody slips in it. All the cubes of a room are one mesh, so it costs one draw.

const MOST := 512                ## when there are no more, the oldest go first
const LIES_S := 18.0
const SHRINKS_S := 0.6
const CELL := 0.08               ## of the grid they settle in, m
const HIGH := Vector2(0.004, 0.0006)   ## a pixel lies this high, and the next one a little higher: two in the same cell never flicker
const TILES := 0.68              ## so many of them end flat, the rest stay cubes
const G := 9.8
const SPEED := Vector2(1.4, 3.8) ## m/s
const WIDE := 0.38              ## how far they part on the way
const DRIPS := 0.35              ## and so many only run off him
const FULL_NS := 110.0           ## a blow that hurts this much gives FULL of them
const FULL := 36.0
const HEAD := 2.0                ## and most of all out of his head
const BITS_NS := 60.0            ## from here on a nut or a piece of wire comes too
const SOFT_BITE := 0.35          ## what is no harder than this gets next to nothing out of him
const SOFT_MOST := 3
const LOOKS := 4                 ## each of them looks where it is going every so many pictures
const STOPS := Layers.WORLD | Layers.RACK | Layers.CASE      ## and does not go through these
const OVER_M := 0.03
const ON_TOP_S := 1.2            ## on a table it does not stay: the table can be gone under it
const BLUES: Array[Color] = [Color(0.05, 0.78, 1.0), Color(0.0, 0.5, 0.95), Color(0.0, 0.62, 1.0), Color(0.4, 0.92, 1.0), Color(0.08, 0.2, 0.6)]
const IRON := Color(0.13, 0.14, 0.17)
const WIRE := Color(0.85, 0.3, 0.1)

var left := PackedFloat32Array()          ## s until it is gone; 0: there is none
var at := PackedVector3Array()
var lies := PackedByteArray()
var _speed := PackedVector3Array()
var _size := PackedVector3Array()
var _axis := PackedVector3Array()
var _wall := PackedVector4Array()         ## the plane just before it: which way it faces and where; zero for none
var _next_to := PackedVector4Array()      ## and the one it would come to along that
var _bounced := PackedByteArray()
var _next := 0
var _looks := 0
var _ray := PhysicsRayQueryParameters3D.create(Vector3.ZERO, Vector3.ZERO, STOPS)
var _rng := RandomNumberGenerator.new()


func _init() -> void:
	name = "PixelBlood"
	left.resize(MOST)
	at.resize(MOST)
	lies.resize(MOST)
	_speed.resize(MOST)
	_size.resize(MOST)
	_axis.resize(MOST)
	_wall.resize(MOST)
	_next_to.resize(MOST)
	_bounced.resize(MOST)
	_rng.seed = 5
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF      # it is moved for every picture as it is
	var cube := BoxMesh.new()
	cube.size = Vector3.ONE
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.roughness = 0.5
	cube.material = m
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.mesh = cube
	multimesh.instance_count = MOST
	multimesh.custom_aabb = AABB(Vector3(-50, -1, -50), Vector3(100, 10, 100))
	clear()


static func of(room: Node) -> PixelBlood:
	return room.get_node_or_null("PixelBlood") as PixelBlood if room else null


## `amount` cubes out of somebody at `from`, on along `way`, and `bits` dark ones that are nuts and wire. For a blow, or for anything
## else that opens him: a limb that breaks.
static func burst(room: Node, from: Vector3, way: Vector3, amount: int, bits := 0) -> void:
	var b := of(room)
	if b:
		b._spurt(from, way, amount, bits)


## What a blow gets out of whoever it lands on, the way he goes from it.
static func struck(room: Node, e: HitEvent) -> void:
	burst(room, e.seen_at(), e.way(), amount_of(e), clampi(int(e.harm_ns() / BITS_NS), 0, 3) if not is_soft(e) else 0)


static func amount_of(e: HitEvent) -> int:
	var n := roundi(FULL * minf(e.harm_ns() / FULL_NS, 1.0) * (HEAD if e.bone == &"Head" or e.aimed_high else 1.0))
	return mini(n, SOFT_MOST) if is_soft(e) else n


static func is_soft(e: HitEvent) -> bool:
	return e.prop != null and (e.prop as Prop).def.bite <= SOFT_BITE


func clear() -> void:
	for i in MOST:
		_gone(i)
	set_process(false)


## How many there are of them just now.
func count() -> int:
	return MOST - left.count(0.0)


func _gone(i: int) -> void:
	left[i] = 0.0
	multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))


func _spurt(from: Vector3, way: Vector3, amount: int, bits: int) -> void:
	if amount + bits <= 0:
		return
	var on := way.slide(Vector3.UP).normalized()
	for k in amount + bits:
		var i := _next
		_next = (_next + 1) % MOST
		left[i] = LIES_S + _rng.randf_range(-1.5, 1.5)
		lies[i] = 0
		_bounced[i] = 0
		_axis[i] = _any() * _rng.randf_range(6.0, 18.0)
		if _rng.randf() < DRIPS:
			_speed[i] = on * _rng.randf_range(0.2, 0.9) + _any() * 0.4
		else:
			_speed[i] = (on + Vector3.UP * 0.45 + _any() * WIDE).normalized() * _rng.randf_range(SPEED.x, SPEED.y)
		var c := BLUES[_rng.randi() % BLUES.size()]
		_size[i] = Vector3.ONE * _rng.randf_range(0.045, 0.075)
		if k >= amount:
			c = IRON if k % 2 else WIRE
			_size[i] = Vector3(0.08, 0.035, 0.08) if k % 2 else Vector3(0.022, 0.022, 0.17)
		multimesh.set_instance_color(i, c)
		var out := from + _any() * 0.06
		_wall[i] = _before(from, out + _speed[i] * 0.1)
		_next_to[i] = Vector4.ZERO
		at[i] = _held(_wall[i], _size[i].x, out)
	set_process(true)


## The face of the first thing on the way from `a` to `b`, zero when there is none. It looks over the floor, not into it.
func _before(a: Vector3, b: Vector3) -> Vector4:
	_ray.from = a.max(Vector3(-INF, OVER_M, -INF))
	_ray.to = b.max(Vector3(-INF, OVER_M, -INF))
	var hit := get_world_3d().direct_space_state.intersect_ray(_ray)
	if hit.is_empty() or hit["normal"] == Vector3.ZERO:
		return Vector4.ZERO
	var n := hit["normal"] as Vector3
	return Vector4(n.x, n.y, n.z, n.dot(hit["position"]))


## `p`, or as near it as the face `w` lets something so big come.
static func _held(w: Vector4, big: float, p: Vector3) -> Vector3:
	var n := Vector3(w.x, w.y, w.z)
	return p + n * maxf(w.w + big * 0.5 - n.dot(p), 0.0) if n != Vector3.ZERO else p


func _any() -> Vector3:
	return Vector3(_rng.randf_range(-1.0, 1.0), _rng.randf_range(-1.0, 1.0), _rng.randf_range(-1.0, 1.0))


func _process(delta: float) -> void:
	var any := false
	_looks += 1
	for i in MOST:
		if left[i] <= 0.0:
			continue
		left[i] = maxf(left[i] - delta, 0.0)
		if left[i] == 0.0:
			_gone(i)
			continue
		any = true
		if lies[i] == 0:
			_fly(i, delta)
		elif left[i] < SHRINKS_S:
			_lie(i, left[i] / SHRINKS_S)
	set_process(any)


func _fly(i: int, delta: float) -> void:
	var v := _speed[i]
	v.y -= G * delta
	var p := at[i] + v * delta
	if (i + _looks) % LOOKS == 0:
		_wall[i] = _before(at[i], p + v * delta * LOOKS + v.normalized() * _size[i].x)
		_next_to[i] = Vector4.ZERO
		if _wall[i] != Vector4.ZERO:         # and what it would come to along that: the foot of it, or a corner
			var n := Vector3(_wall[i].x, _wall[i].y, _wall[i].z)
			var on := (v + Vector3.DOWN * G * delta * LOOKS).slide(n)
			var here := _held(_wall[i], _size[i].x, at[i])
			_next_to[i] = _before(here, here + on * delta * (LOOKS + 1) + on.normalized() * _size[i].x)
	var on_top := false
	for w: Vector4 in [_wall[i], _next_to[i]]:
		var out := _held(w, _size[i].x, p)
		if out != p:                      # against it, and down it
			var n := Vector3(w.x, w.y, w.z)
			p = out
			v -= n * minf(n.dot(v), 0.0)
			on_top = on_top or n.y > 0.7
	if on_top:
		at[i] = p
		lies[i] = 1
		left[i] = minf(left[i], ON_TOP_S)
		_lie(i, 1.0)
		return
	if p.y < _size[i].y * 0.5:
		p.y = _size[i].y * 0.5
		if _bounced[i] or v.y > -1.5:
			_settle(i, p)
			return
		_bounced[i] = 1
		v = Vector3(v.x * 0.45, -v.y * 0.28, v.z * 0.45)
	at[i] = p
	_speed[i] = v
	multimesh.set_instance_transform(i, Transform3D(Basis(_axis[i].normalized(), _axis[i].length() * left[i]).scaled_local(_size[i]), p))


## Blue ones into the grid, most of them flat; the bits lie as they fell.
func _settle(i: int, p: Vector3) -> void:
	lies[i] = 1
	if is_equal_approx(_size[i].x, _size[i].y) and is_equal_approx(_size[i].y, _size[i].z):
		_axis[i].x = 0.0
		p.x = (floorf(p.x / CELL) + 0.5) * CELL
		p.z = (floorf(p.z / CELL) + 0.5) * CELL
		var w := _before(at[i], Vector3(p.x, at[i].y, p.z))
		if w != Vector4.ZERO:             # the next one, on this side of it
			p += Vector3(w.x, 0.0, w.z).round() * CELL
		if _rng.randf() < TILES:
			_size[i] = Vector3(CELL * 0.94, HIGH.x * 2.0, CELL * 0.94)
			p.y = HIGH.x + HIGH.y * (i % 16)
	at[i] = p
	_lie(i, 1.0)


func _lie(i: int, big: float) -> void:
	multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, _axis[i].x).scaled_local(_size[i] * big), at[i]))
