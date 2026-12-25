extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"plank_half"]
const PINE := Color(0.88, 0.66, 0.36)
const GRAIN := Color(0.7, 0.45, 0.2)
const HEART := Color(0.83, 0.56, 0.27)
const KNOT := Color(0.36, 0.19, 0.09)
const RAW := Color(0.97, 0.87, 0.64)
const L := 2.1
const W := 0.2
const T := 0.045
const KNOTS: Array[Vector3] = [Vector3(-0.6, 0.035, 0.03), Vector3(0.44, -0.04, 0.034), Vector3(0.8, 0.05, 0.022), Vector3(-0.16, 0.05, 0.02)]   ## along, across, radius

## A rough board of two metres, broad to the sides.
static func build(k: PropKit) -> void:
	board(k, -L * 0.5, L * 0.5)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(T + 0.002, 0.02, W + 0.002), Vector3(0, s * (L * 0.5 - 0.008), 0), GRAIN.darkened(0.25), {"bevel": 0.004})
	# dried and split at the far end
	_grain(k, [Vector2(1.04, 0.0), Vector2(0.95, -0.004), Vector2(0.86, 0.002), Vector2(0.74, -0.004)], 0.016, KNOT, 0.004, W * 0.5, 0.001)
	k.wear()
	# cracked all the way across, long splinters standing up from it
	for c: Array in [[-0.078, 0.02, 40.0], [-0.034, 0.02, -36.0], [0.012, 0.022, 44.0], [0.058, 0.018, -40.0], [0.086, 0.02, 30.0]]:
		k.box(Vector3(T + 0.01, 0.022, 0.064), Vector3(0, 0.03 + float(c[1]) * signf(c[2]) * 0.4, c[0]), KNOT, {"rot": Vector3(c[2], 0, 0), "bevel": 0.002})
	for c: Array in [[-0.06, 0.02, 0.2, 5.0], [0.0, -0.17, 0.02, -4.0], [0.055, 0.03, 0.26, -6.0]]:
		for s: float in [1.0, -1.0]:
			k.rod(Vector3(s * T * 0.45, c[1], c[0]), Vector3(s * (T * 0.5 + 0.018), c[2], float(c[0]) + 0.004 * float(c[3])), 0.013, RAW, {"top": 0.003, "rough": 0.8})
	k.solid_box(Vector3(T, L, W))
	k.grip_a(Vector3(0, -0.42, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))
	k.grip_b(Vector3(0, -0.75, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, -0.5, 0))

## The board from y to y with its grain and knots, the same on both broad sides.
static func board(k: PropKit, from: float, to: float, width := W) -> void:
	k.box(Vector3(T, to - from, width), Vector3(0, (from + to) * 0.5, 0), PINE, {"bevel": 0.006, "rough": 0.85})
	var edge := width * 0.5 - 0.005
	# the year rings: long tongues inside each other round the darker heart of the tree, straight along the edges
	var size := width / W
	for tongue: Array in [[0.02, 0.06], [0.2, 0.045], [0.42, 0.03], [0.68, 0.015]]:
		var arms: Array[PackedVector2Array] = [PackedVector2Array(), PackedVector2Array()]
		var tip := lerpf(from, to, tongue[0])
		for i in 25:
			var t := pow(i / 24.0, 2.0)
			for j in 2:
				arms[j].append(Vector2(lerpf(tip, to - 0.017, t), (-0.012 + (j * 2 - 1) * float(tongue[1]) * pow(t, 0.4)) * size + 0.004 * sin(t * 9.0)))
		if tongue[0] == 0.2:
			_band(k, _pushed(arms[0]), _pushed(arms[1]), HEART, 0.001, edge)
		for arm in arms:
			_grain(k, arm, 0.0068, GRAIN, 0.002, edge)
	for z: float in [-0.088, 0.064, 0.079, 0.093]:
		_grain(k, _straight(z * size, from + 0.017, to - 0.017), 0.0068, GRAIN, 0.002, edge)
	for n: Vector3 in KNOTS:
		if n.x > from + 0.05 and n.x < to - 0.05 and absf(n.y) < edge:
			for ring: Array in [[1.0, GRAIN.darkened(0.25), 0.0025], [0.78, HEART.darkened(0.12), 0.003], [0.6, KNOT, 0.0035], [0.3, KNOT.lightened(0.18), 0.004]]:
				_spot(k, Vector2(n.x + n.z * 0.12 * (1.0 - float(ring[0])), n.y), n.z * float(ring[0]), ring[1], ring[2])
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.007, (to - from) * 0.96, width + 0.002), Vector3(0.006 * s - 0.004, (from + to) * 0.5, 0), GRAIN, {"bevel": 0.001})

static func _straight(z: float, from: float, to: float) -> PackedVector2Array:
	var out := PackedVector2Array()
	var n := ceili((to - from) / 0.03)
	for i in n + 1:
		var y := lerpf(from, to, float(i) / n)
		out.append(Vector2(y, z + 0.004 * sin(y * 5.0 + z * 20.0)))
	return out

## Where a line of the grain really runs: pushed aside by the knots it passes.
static func _round_knots(p: Vector2) -> Vector2:
	for n in KNOTS:
		var d := p.y - n.y
		var r := n.z * 1.3 * exp(-pow((p.x - n.x) / (n.z * 3.4), 2.0))
		p.y = n.y + (1.0 if d >= 0.0 else -1.0) * sqrt(d * d + r * r)
	return p

static func _pushed(line: PackedVector2Array) -> PackedVector2Array:
	var out := PackedVector2Array()
	for p in line:
		out.append(_round_knots(p))
	return out

## A line of the grain (along the board, across it), so wide at its start and `end_wide` at its end.
static func _grain(k: PropKit, line: PackedVector2Array, wide: float, color: Color, lift: float, edge: float, end_wide := -1.0) -> void:
	var a := PackedVector2Array()
	var b := PackedVector2Array()
	var way := _pushed(line)
	for i in way.size():
		var along := (way[mini(i + 1, way.size() - 1)] - way[maxi(i - 1, 0)]).normalized()
		var side := Vector2(-along.y, along.x) * 0.5 * (wide if end_wide < 0.0 else lerpf(wide, end_wide, float(i) / (way.size() - 1)))
		a.append(way[i] + side)
		b.append(way[i] - side)
	_band(k, a, b, color, lift, edge)

## What is between two lines, flat on both broad sides; what runs off the edge is left out.
static func _band(k: PropKit, a: PackedVector2Array, b: PackedVector2Array, color: Color, lift: float, edge: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var seen := false
	for i in a.size() - 1:
		if minf(absf(a[i].y), absf(b[i].y)) > edge or minf(absf(a[i + 1].y), absf(b[i + 1].y)) > edge:
			continue
		if absf(a[i].y - a[i + 1].y) > 0.02 + absf(a[i].x - a[i + 1].x):      # from one side of a knot to the other
			continue
		seen = true
		_face(st, [a[i], a[i + 1], b[i + 1]], lift, edge)
		_face(st, [a[i], b[i + 1], b[i]], lift, edge)
	if seen:
		k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.85})

static func _spot(k: PropKit, at: Vector2, r: float, color: Color, lift: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 14:
		var p: Array[Vector2] = [at]
		for j: int in [i, i + 1]:
			var turn := TAU * (j % 14) / 14.0
			p.append(at + Vector2(cos(turn) * 1.35, sin(turn)) * r * (1.0 + 0.09 * sin(turn * 3.0 + at.x * 9.0)))
		_face(st, p, lift, 1.0)
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.8})

static func _face(st: SurfaceTool, p: Array, lift: float, edge: float) -> void:
	for s: float in [1.0, -1.0]:
		var v := p.map(func(q: Vector2) -> Vector3: return Vector3(s * (T * 0.5 + lift), q.x, clampf(q.y, -edge, edge)))
		PropKit._tri(st, v[0], v[1], v[2], Vector3.RIGHT * s)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(T, 0.75, W), Vector3(0, 0.66, 0), PINE, {"rot": Vector3(0, 62, 6)})
	k.piece(Vector3(T, 0.5, W * 0.5), Vector3(-0.05, 0.12, 0), PINE, {"rot": Vector3(0, 70, -9)})
	k.piece(Vector3(T, 0.4, W * 0.42), Vector3(0.09, 0.06, 0.03), GRAIN, {"rot": Vector3(0, 55, 8)})
	k.piece(Vector3(T, 0.45, W), Vector3(0.02, -0.42, 0.05), PINE, {"rot": Vector3(0, 66, -7)})
	for i in 5:
		k.piece(Vector3(0.022, 0.15 + 0.05 * (i % 3), 0.034), Vector3(-0.12 + 0.06 * i, 0.27 - 0.42 * (i % 2), 0.05), RAW, {"rot": Vector3(0, 60, 22 * i - 44)})
