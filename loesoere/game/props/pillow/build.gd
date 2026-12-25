extends RefCounted
const BITE := 0.5
const MAT := Defs.Mat.FABRIC
const PINK := Color(0.68, 0.1, 0.27)
const CREAM := Color(0.97, 0.92, 0.82)
const FLUFF := Color(1.0, 1.0, 1.0)
const HALF := 0.25
const FOLD := Color(0.46, 0.045, 0.17)
const THICK := 0.15                    ## from the seam to the top of the belly
const N := 32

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

static func _stripe(k: PropKit, i: int, color: Color) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for side: float in [1.0, -1.0]:
		for j in N:
			var c: Array[Vector2] = []
			for d: Vector2i in [Vector2i(0, 0), Vector2i(1, 0), Vector2i(1, 1), Vector2i(0, 0), Vector2i(1, 1), Vector2i(0, 1)]:
				c.append(Vector2(i + d.x, j + d.y) * 2.0 / N - Vector2.ONE)
			if side < 0.0:
				c.reverse()
			for q in c:
				var e := q.clamp(Vector2.ONE * -0.97, Vector2.ONE * 0.97)
				var n := (at(e.x, e.y + 0.02, side) - at(e.x, e.y - 0.02, side)).cross(at(e.x + 0.02, e.y, side) - at(e.x - 0.02, e.y, side))
				st.set_normal(n.normalized() * side)
				st.add_vertex(at(q.x, q.y, side))
	st.index()
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 1.0})

static func build_broken(k: PropKit) -> void:
	for i in 8:
		k.piece(Vector3(0.15, 0.014, 0.12 + 0.03 * (i % 2)), Vector3(0.17 * (i % 3 - 1), 0.01 * i, 0.17 * (i / 3 - 1)), CREAM if i % 4 == 2 else PINK, {"rot": Vector3(9 * (i % 3) - 9, 31 * i, 0), "rough": 1.0})
	for i in 8:
		k.piece(Vector3(0.08 + 0.03 * (i % 3), 0.035, 0.05 + 0.03 * (i % 2)), Vector3(0.12 * (i % 3 - 1), 0.08 + 0.02 * (i % 2), 0.11 * (i / 3 - 1)), FLUFF, {"rot": Vector3(0, 43 * i, 15), "rough": 1.0})
