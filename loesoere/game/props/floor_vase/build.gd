extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"floor_vase_neck"]
const WHITE := Color(0.95, 0.96, 0.98)
const COBALT := Color(0.06, 0.16, 0.68)
const INSIDE := Color(0.07, 0.07, 0.09)
const CLAY := Color(0.74, 0.71, 0.68)     ## where it is broken, and on the inside of a shard
const PAINT := [WHITE, COBALT, INSIDE]
## radius, height, and the colour of the band up to the next
const BELLY := [[0.0, -0.39, 1], [0.115, -0.39, 1], [0.115, -0.36, 1], [0.098, -0.33, 0], [0.128, -0.24, 0], [0.165, -0.12, 0], [0.188, 0.0, 0], [0.19, 0.08, 0], [0.172, 0.15, 0], [0.135, 0.205, 1], [0.098, 0.24, 0], [0.075, 0.27, 0]]
const NECK := [[0.075, 0.27, 0], [0.062, 0.305, 1], [0.062, 0.325, 0], [0.066, 0.355, 0], [0.09, 0.385, 1], [0.118, 0.398, 1], [0.118, 0.408, 1], [0.1, 0.408, 2], [0.052, 0.35, 2], [0.0, 0.34, 2]]

static func build(k: PropKit) -> void:
	turn(k, BELLY, 0.0)
	turn(k, NECK, 0.0)
	# leaves hanging over the shoulder, flowers round the belly, blades up from the foot
	for i in 10:
		var a := TAU * i / 10.0
		petal(k, a, 0.163, 0.148, Vector3(0.028, 0.055, 0.012), -46.0)
		petal(k, a, 0.127, -0.265, Vector3(0.022, 0.075, 0.012), 18.0)
	for i in 6:
		var a := TAU * i / 6.0
		for j in 6:
			var b := TAU * j / 6.0
			petal(k, a + sin(b) * 0.046 / 0.184, 0.18, 0.0 + cos(b) * 0.046, Vector3(0.024, 0.024, 0.014), 0.0)
		petal(k, a, 0.182, 0.0, Vector3(0.018, 0.018, 0.018), 0.0, Color(0.9, 0.3, 0.2))
	k.solid_cyl(0.18, 0.34, Vector3(0, 0.02, 0))
	k.solid_cyl(0.12, 0.26, Vector3(0, -0.26, 0))
	k.solid_cyl(0.1, 0.21, Vector3(0, 0.3, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	# by the foot, and a little on his side of the middle: so his face shows under it
	k.grip_a(Vector3(-0.115, -0.37, 0.05), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.115, -0.37, 0.05), Vector3(0, 0, -1), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, 0.27, 0))

## Something flat on the side of it, `a` round and leaning `lean` degrees.
static func petal(k: PropKit, a: float, r: float, y: float, size: Vector3, lean: float, color := COBALT) -> void:
	k.ball(1.0, Vector3(sin(a) * r, y, cos(a) * r), color, {"rot": Vector3(lean, rad_to_deg(a), 0), "squash": size, "rough": 0.3})

## Turned on the wheel from a profile like the ones above.
static func turn(k: PropKit, line: Array, dy: float) -> void:
	for i in line.size() - 1:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for j in 28:
			for d: Vector2i in [Vector2i(0, 0), Vector2i(1, 1), Vector2i(1, 0), Vector2i(0, 0), Vector2i(0, 1), Vector2i(1, 1)]:
				var a := TAU * (j + d.x) / 28.0
				var n := _slope(line, i + d.y)
				st.set_normal(Vector3(sin(a) * n.x, n.y, cos(a) * n.x))
				st.add_vertex(Vector3(sin(a) * float(line[i + d.y][0]), float(line[i + d.y][1]) + dy, cos(a) * float(line[i + d.y][0])))
		st.index()
		k._put(st.commit(), Transform3D.IDENTITY, [WHITE, COBALT, INSIDE][line[i][2]], {"rough": 0.25})

static func _slope(line: Array, i: int) -> Vector2:
	var a: Array = line[maxi(i - 1, 0)]
	var b: Array = line[mini(i + 1, line.size() - 1)]
	return Vector2(float(b[1]) - float(a[1]), float(a[0]) - float(b[0])).normalized()

static func build_broken(k: PropKit) -> void:
	shard(k, BELLY.slice(0, 5), TAU, Vector3(-0.02, -0.3, 0.02), Vector3(0, 0, 6), PAINT, CLAY, 3, func(own: PropKit) -> void: _deck(own, 0.0, false))
	var lies := [      # which part of it, how wide, where, how it lies, and what is painted on it
		[5, 10, 1.7, Vector3(0.2, -0.34, 0.17), Vector3(-90, 25, 0)], [5, 9, 1.35, Vector3(-0.23, -0.34, 0.14), Vector3(-78, -35, 0)],
		[7, 12, 2.0, Vector3(0.05, -0.33, -0.2), Vector3(-60, 165, 0)], [8, 11, 1.5, Vector3(-0.2, -0.34, -0.12), Vector3(-80, 70, 0)],
		[3, 6, 1.4, Vector3(0.24, -0.34, -0.08), Vector3(-90, 110, 0)], [4, 8, 1.1, Vector3(0.0, -0.34, 0.27), Vector3(82, 40, 0)],
		[9, 12, 1.1, Vector3(-0.06, -0.35, 0.21), Vector3(-90, -80, 0)]]
	for i in lies.size():
		var s: Array = lies[i]
		shard(k, BELLY.slice(s[0], s[1]), s[2], s[3], s[4], PAINT, CLAY, i, _deck.bind(float(s[2]) * 0.5 - 0.45, s[0] == 5) if s[0] in [5, 7] else Callable())


## The painting on a shard, no further round than `wide` to either side.
static func _deck(k: PropKit, wide: float, flower: bool) -> void:
	for i in 10:
		var a := wrapf(TAU * i / 10.0, -PI, PI)
		if wide == 0.0 or not flower and absf(a) < wide:
			petal(k, a, 0.163, 0.148, Vector3(0.028, 0.055, 0.012), -46.0) if wide > 0.0 else petal(k, a, 0.127, -0.285, Vector3(0.02, 0.045, 0.012), 18.0)
	if flower:
		for j in 6:
			petal(k, sin(TAU * j / 6.0) * 0.25, 0.181, cos(TAU * j / 6.0) * 0.046, Vector3(0.024, 0.024, 0.014), 0.0)
		petal(k, 0.0, 0.183, 0.0, Vector3(0.018, 0.018, 0.018), 0.0, Color(0.9, 0.3, 0.2))


# --- what is round and broken or worn. Other things use it too. ----------------------------------------------------------

## A loose piece like PropKit.piece, but with the look `draw` builds; `mid` of that is the middle of the piece.
static func chunk(k: PropKit, size: Vector3, mid: Vector3, at: Vector3, rot: Vector3, draw: Callable) -> void:
	k.piece(size, at, Color.WHITE, {"rot": rot})
	var own := PropKit.new(Node3D.new())
	draw.call(own)
	own.bake()
	var from := (own.root.get_child(0) as MeshInstance3D).mesh
	var to := ArrayMesh.new()
	for i in from.get_surface_count():
		var st := SurfaceTool.new()
		st.append_from(from, i, Transform3D(Basis.IDENTITY, -mid))
		st.commit(to)
		to.surface_set_material(i, from.surface_get_material(i))
	(k.root.get_child(-1).get_child(0) as MeshInstance3D).mesh = to
	own.root.free()


## A loose piece of something turned: `wide` radians of the profile `line`, facing +Z, with a ragged edge; at TAU it goes all the way
## round and only the top is ragged. `more` draws what sits on it.
static func shard(k: PropKit, line: Array, wide: float, at: Vector3, rot: Vector3, colors: Array, inside: Color, seed_no: int, more := Callable(), o := {}) -> void:
	var r := 0.0
	for l: Array in line:
		r = maxf(r, l[0])
	var low: float = line[0][1]
	var high: float = line[-1][1]
	var deep := r * (1.0 - cos(wide * 0.5))
	chunk(k, Vector3(2.0 * r * sin(minf(wide, PI) * 0.5), high - low, deep + 0.012), Vector3(0, (low + high) * 0.5, r - deep * 0.5), at, rot, func(own: PropKit) -> void:
		skin(own, line, wide, colors, inside, seed_no, o)
		if more.is_valid():
			more.call(own))


static func skin(k: PropKit, line: Array, wide: float, colors: Array, inside: Color, seed_no: int, o := {}) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	var whole := wide > TAU - 0.01
	var thick: float = o.get("thick", 0.012)
	var look := {"rough": o.get("rough", 0.25)}
	var n := ceili(wide * 4.5)
	var out: Array[PackedVector3Array] = []
	var way: Array[PackedVector3Array] = []
	for i in line.size():
		var short := 0.45 if i == 0 or i == line.size() - 1 else 0.22
		var a := -wide * 0.5 * (1.0 if whole else 1.0 - rng.randf() * short)
		var b := wide * 0.5 * (1.0 if whole else 1.0 - rng.randf() * short)
		var ps := PackedVector3Array()
		var ns := PackedVector3Array()
		for j in n + 1:
			var g := lerpf(a, b, j / float(n))
			var r: float = line[i][0]
			var y: float = line[i][1]
			var to := 1 if i == 0 and not whole else -1 if i == line.size() - 1 else 0
			if to != 0:      # the ragged ends
				var in_ := rng.randf() * 0.7 if j < n or not whole else 0.0
				r = lerpf(r, line[i + to][0], in_)
				y = lerpf(y, line[i + to][1], in_)
			ps.append(Vector3(sin(g) * r, y, cos(g) * r))
			var s := _slope(line, i)
			ns.append(Vector3(sin(g) * s.x, s.y, cos(g) * s.x))
		if whole:
			ps[n] = ps[0]
		out.append(ps)
		way.append(ns)
	var in_st := SurfaceTool.new()
	in_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in line.size() - 1:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for j in n:
			for t: Array in [[[i, j], [i + 1, j + 1], [i + 1, j]], [[i, j], [i, j + 1], [i + 1, j + 1]]]:
				var p := t.map(func(c: Array) -> Vector3: return out[c[0]][c[1]])
				var q := t.map(func(c: Array) -> Vector3: return way[c[0]][c[1]])
				_smooth(st, p, q, 1.0)
				_smooth(in_st, [p[0] - q[0] * thick, p[1] - q[1] * thick, p[2] - q[2] * thick], q, -1.0)
		k._put(st.commit(), Transform3D.IDENTITY, colors[line[i][2]], look)
	var rim: Array = []
	for j in n:
		rim.append([0, j, 0, j + 1])
		rim.append([line.size() - 1, j, line.size() - 1, j + 1])
	if not whole:
		for i in line.size() - 1:
			rim.append([i, 0, i + 1, 0])
			rim.append([i, n, i + 1, n])
	for e: Array in rim:
		var p := out[e[0]][e[1]]
		var q := out[e[2]][e[3]]
		if p.distance_to(q) < 0.0001:
			continue
		var pi_ := p - way[e[0]][e[1]] * thick
		var qi := q - way[e[2]][e[3]] * thick
		for s: float in [1.0, -1.0]:
			PropKit._quad(in_st, [p, q, qi, pi_], (q - p).cross(pi_ - p).normalized() * s)
	k._put(in_st.commit(), Transform3D.IDENTITY, inside, {"rough": 0.9})


static func _smooth(st: SurfaceTool, p: Array, n: Array, s: float) -> void:
	var flip := ((p[1] - p[0]) as Vector3).cross(p[2] - p[0]).dot(n[0] + n[1] + n[2]) * s > 0.0
	for i: int in ([0, 2, 1] if flip else [0, 1, 2]):
		st.set_normal(n[i] * s)
		st.add_vertex(p[i])


## Where metres sideways and up are on the face of something: flat (r 0), round `xf`'s Y with radius r, or on a ball. +Z is out.
static func on(xf: Transform3D, r := 0.0, ball := false) -> Callable:
	return func(p: Vector2) -> Vector3:
		if r == 0.0:
			return xf * Vector3(p.x, p.y, 0)
		return xf * (Vector3(p.x, p.y, r).normalized() * r if ball else Vector3(sin(p.x / r) * r, p.y, cos(p.x / r) * r))


## A flat spot of another colour on a face (see `on`): paint gone, rust, a chip.
static func patch(k: PropKit, color: Color, line: Array, face: Callable, o := {}) -> void:
	var mid := Vector2.ZERO
	for p: Vector2 in line:
		mid += p / line.size()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in line.size():
		for s in 3:
			var c: Array = []
			for e: Array in [[i, s], [i, s + 1], [i + 1, s + 1], [i + 1, s]]:
				c.append(mid.lerp(line[int(e[0]) % line.size()], float(e[1]) / 3.0))
			for t: Array in [[0, 1, 2], [0, 2, 3]]:
				var p := t.map(func(j: int) -> Vector3: return face.call(c[j]))
				if ((p[1] - p[0]) as Vector3).cross(p[2] - p[0]).length() > 1e-9:
					_smooth(st, p, t.map(func(j: int) -> Vector3: return _way_out(face, c[j])), 1.0)
	k._put(st.commit(), Transform3D.IDENTITY, color, o)


static func _way_out(face: Callable, p: Vector2) -> Vector3:
	var at: Vector3 = face.call(p)
	return (face.call(p + Vector2(0.001, 0)) - at as Vector3).cross(face.call(p + Vector2(0, 0.001)) - at).normalized()


## A ragged outline for `patch`.
static func blot(at: Vector2, size: Vector2, seed_no: int, n := 9) -> Array:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	return range(n).map(func(i: int) -> Vector2: return at + size * 0.5 * Vector2.RIGHT.rotated(TAU * (i + rng.randf_range(-0.25, 0.25)) / n) * rng.randf_range(0.55, 1.0))


## A crack through these points of a face, `wide` in the middle and running out to nothing.
static func crack(k: PropKit, color: Color, line: Array, wide: float, face: Callable, o := {}) -> void:
	var side: Array[Vector2] = []
	for i in line.size():
		var w := wide * 0.5 * (0.1 if i == 0 or i == line.size() - 1 else 0.75 + 0.35 * (i % 2))
		side.append((line[mini(i + 1, line.size() - 1)] - line[maxi(i - 1, 0)] as Vector2).normalized().orthogonal() * w)
	for i in line.size() - 1:
		patch(k, color, [line[i] - side[i], line[i + 1] - side[i + 1], line[i + 1] + side[i + 1], line[i] + side[i]], face, o)


## Stuffing that has come out: a few soft lumps.
static func tuft(k: PropKit, size: float, at: Vector3, color: Color, seed_no: int) -> void:
	chunk(k, Vector3(2.0, 1.2, 2.0) * size, Vector3.ZERO, at, Vector3(0, 70 * seed_no, 0), func(own: PropKit) -> void: fluff(own, size, Vector3.ZERO, color, seed_no))


static func fluff(k: PropKit, size: float, at: Vector3, color: Color, seed_no: int) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	for i in 7:
		var out := Vector3(1, 0, 0).rotated(Vector3.UP, TAU * i / 6.0) * (size * 0.55 if i < 6 else 0.0)
		k.ball(size * rng.randf_range(0.38, 0.6), at + out + Vector3.UP * size * (0.25 if i == 6 else rng.randf_range(-0.15, 0.1)), color, {"squash": Vector3(1, 0.85, 1), "rough": 1.0})
