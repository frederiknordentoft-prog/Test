extends RefCounted
const BITE := 0.04
const SHOVE := 0.5
const MAT := Defs.Mat.FABRIC
const PINK := Color(0.68, 0.1, 0.27)
const CREAM := Color(0.97, 0.92, 0.82)
const FLUFF := Color(1.0, 1.0, 1.0)
const HALF := 0.25
const FOLD := Color(0.46, 0.045, 0.17)
const THICK := 0.15                    ## from the seam to the top of the belly
const N := 32
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn

## A sofa cushion, lying: striped, stuffed fat, with a corded seam and a button pulled deep into the middle.
static func build(k: PropKit) -> void:
	for i in N:
		_stripe(k, i, CREAM if i / 2 in [3, 12] else PINK)
	for i in 16:
		for s: float in [1.0, -1.0]:
			var a := i / 8.0 - 1.0
			var b := a + 0.125
			k.rod(at(a, s, 0.0), at(b, s, 0.0), 0.013, CREAM, {"rough": 1.0})
			k.rod(at(s, a, 0.0), at(s, b, 0.0), 0.013, CREAM, {"rough": 1.0})
	for s: float in [1.0, -1.0]:
		k.ball(0.036, at(0, 0, s) + Vector3(0, 0.018 * s, 0), CREAM, {"squash": Vector3(1, 0.5, 1)})
		# the cover is drawn in towards the button, and puckers in the corners
		for i in 8:
			var way := Vector2.RIGHT.rotated(TAU * (i + 0.5) / 8.0)
			fold(k, way * 0.13, way * (0.42 if i % 2 else 0.34), s)
		for c: Vector2 in [Vector2(1, 1), Vector2(1, -1), Vector2(-1, 1), Vector2(-1, -1)]:
			fold(k, c * Vector2(0.9, 0.82), c * Vector2(0.76, 0.52), s)
			fold(k, c * Vector2(0.82, 0.9), c * Vector2(0.52, 0.76), s)
	k.wear()
	# a seam has gone, and the stuffing is on its way out
	for f: Array in [[0.3, 0.5, 0.045], [0.45, 0.38, 0.05], [0.58, 0.25, 0.04], [0.5, 0.52, 0.035], [0.32, 0.32, 0.03]]:
		k.ball(f[2], at(f[0], f[1], 1.0), FLUFF, {"squash": Vector3(1.1, 0.75, 1), "rough": 1.0})
	k.rod(at(0.12, 0.62, 1.0), at(0.72, 0.1, 1.0), 0.012, PINK.darkened(0.55))
	k.rod(at(-0.75, -0.2, 1.0), at(-0.35, -0.6, 1.0), 0.012, PINK.darkened(0.55))
	k.ball(0.03, at(-0.55, -0.4, 1.0), FLUFF, {"rough": 1.0})
	k.solid_box(Vector3(0.44, 0.22, 0.44))
	k.grip_a(at(-0.86, -0.86, 0.0), Vector3(1, 0, 1), Vector3(0, -1, 0))

## Where the cover is, u and v from seam to seam; side 1 the top, -1 the bottom, 0 the seam.
static func at(u: float, v: float, side: float) -> Vector3:
	var r := u * u + v * v
	var y := pow(maxf((1.0 - u * u) * (1.0 - v * v), 0.0), 0.45) - 0.62 * exp(-r * 26.0)
	y -= 0.09 * pow(absf(cos(atan2(v, u) * 4.0)), 6.0) * smoothstep(0.0, 0.03, r) * exp(-r * 7.0)
	var blunt := 0.05 * pow(u * v, 6.0)
	return Vector3(u * HALF * (0.95 + 0.05 * v * v - blunt), y * THICK * side, v * HALF * (0.95 + 0.05 * u * u - blunt))

## A crease in the cover, deep at `a` and gone at `b`.
static func fold(k: PropKit, a: Vector2, b: Vector2, side: float) -> void:
	for i in 4:
		var p := a.lerp(b, i / 4.0)
		var q := a.lerp(b, (i + 1) / 4.0)
		k.rod(at(p.x, p.y, side), at(q.x, q.y, side), 0.0075 - 0.0018 * i, FOLD, {"top": 0.0057 - 0.0018 * i, "rough": 1.0})

static func _stripe(k: PropKit, i: int, color: Color, torn: Array = []) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for side: float in [1.0, -1.0]:
		for j in N:
			var c: Array[Vector2] = []
			for d: Vector2i in [Vector2i(0, 0), Vector2i(1, 0), Vector2i(1, 1), Vector2i(0, 0), Vector2i(1, 1), Vector2i(0, 1)]:
				var u := i + float(d.x) * (float(torn[j + d.y]) if torn else 1.0)       # a last strip that is ragged
				c.append(Vector2(u, j + d.y) * 2.0 / N - Vector2.ONE)
			if side < 0.0:
				c.reverse()
			for q in c:
				var e := q.clamp(Vector2.ONE * -0.97, Vector2.ONE * 0.97)
				var n := (at(e.x, e.y + 0.02, side) - at(e.x, e.y - 0.02, side)).cross(at(e.x + 0.02, e.y, side) - at(e.x - 0.02, e.y, side))
				st.set_normal(n.normalized() * side)
				st.add_vertex(at(q.x, q.y, side))
	st.index()
	k._put(st.commit(), Transform3D(Basis.from_scale(Vector3(1, 0.62, 1)) if torn else Basis.IDENTITY, Vector3.ZERO), color, {"rough": 1.0})

## Half of the cover, as far as strip `far` of 32, gone flat and with the stuffing welling out where it burst.
static func _half(k: PropKit, far: int, seed_no: int) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	var torn := range(N + 1).map(func(j: int) -> float: return 1.0 + 1.6 * absf(float(j % 6) - 3.0) / 3.0 * rng.randf_range(0.5, 1.0))
	for i in far:
		_stripe(k, i, CREAM if i / 2 in [3, 12] else PINK, range(N + 1).map(func(_j: int) -> float: return 1.0) if i < far - 1 else torn)
	var flat := Vector3(1, 0.62, 1)
	for i in 16:
		var a := i / 8.0 - 1.0
		var b := a + 0.125
		k.rod(at(-1, a, 0.0), at(-1, b, 0.0), 0.013, CREAM, {"rough": 1.0})
		if (b + 1.0) * 0.5 * N <= far:
			for s: float in [1.0, -1.0]:
				k.rod(at(a, s, 0.0), at(b, s, 0.0), 0.013, CREAM, {"rough": 1.0})
	var edge := far * 2.0 / N - 1.0
	for i in 5:
		var v := -0.72 + 0.36 * i
		Round.fluff(k, 0.05 + 0.012 * (i % 2), at(edge - 0.02 + 0.07 * (i % 2), v, 0.0) + Vector3.UP * (0.02 + 0.02 * (i % 2)), FLUFF, i + seed_no)
	for s: float in [0.75, -0.75]:
		k.rod(at(-0.9, s, 1.0) * flat, at(-0.62, s * 0.75, 1.0) * flat, 0.007, FOLD, {"top": 0.002, "rough": 1.0})

## Burst across the middle: the two ends of the cover, a rag of it, the button, and the stuffing all over.
static func build_broken(k: PropKit) -> void:
	for i in 2:
		Round.chunk(k, Vector3([0.22, 0.17][i], 0.12, 0.46), Vector3([-0.14, -0.165][i], 0, 0), [Vector3(-0.2, 0, 0.03), Vector3(0.21, 0, -0.03)][i], Vector3(0, [12, 165][i], 0), _half.bind([14, 11][i], i + 1))
	for i in 9:
		var a := i * 2.4
		Round.tuft(k, 0.032 + 0.011 * (i % 3), Vector3(sin(a) * (0.05 + 0.035 * i), 0.0 - 0.02 * (i % 2), cos(a) * (0.05 + 0.035 * i)), FLUFF, i)
	k.piece(Vector3(0.05, 0.02, 0.05), Vector3(0.02, 0.0, 0.24), CREAM, {"rot": Vector3(10, 20, 0), "rough": 1.0})
