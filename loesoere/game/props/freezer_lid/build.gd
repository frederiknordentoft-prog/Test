extends RefCounted
const BITE := 0.75
const SHOVE := 0.9
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"bent_plate"]
const Pot := preload("res://props/stock_pot/build.gd")
const WHITE := Color(0.86, 0.88, 0.9)
const GLASS := Color(0.3, 0.74, 0.88)
const FROST := Color(0.95, 0.99, 1.0)
const DARK := Color(0.13, 0.14, 0.16)
const BLUE := Color(0.04, 0.3, 0.78)
const RED := Color(0.82, 0.12, 0.1)
const W := 0.78
const R := 0.46                        ## it is bent round this, from the edge he lifts it by to the one at the back
const HALF := 44.0                     ## and so far to each side, degrees

## The lid of an ice cream chest, on its front edge with the outside to +Z: bent glass one can see through, in a thick white frame.
static func build(k: PropKit) -> void:
	k.stack(1)
	_side(k, -1.0, HALF)
	_bent(k, 0.0, 0.0, W - 0.02, 0.07, -HALF, -HALF + 13, 0.0, WHITE, {"rough": 0.4})
	k.stack(2)
	_side(k, 1.0, HALF)
	_bent(k, 0.0, 0.0, W - 0.02, 0.066, HALF - 9, HALF, 0.0, WHITE, {"rough": 0.4})
	_bent(k, 0.0, 0.0, W - 0.1, 0.014, -HALF + 10, HALF - 7, 0.0, GLASS, {"alpha": 0.3, "rough": 0.08})
	k.wear()
	_broken_glass(k)
	# and a corner of the frame gone: the dark filling sticks out of the ends
	_side(k, 1.0, 21.0)
	_bent(k, -0.075, -0.075, W - 0.17, 0.066, HALF - 9, HALF, 0.0, WHITE, {"rough": 0.4})
	_bent(k, 0.352, 0.352, 0.045, 0.045, 19.0, 26.0, 0.0, DARK, {"rough": 0.74})
	_bent(k, 0.245, 0.245, 0.05, 0.045, HALF - 7, HALF - 2, 0.0, DARK, {"rough": 0.74})
	k.main()
	# rime along the frame, thickest in the corners, and the lamps of the shop in the glass
	for s: float in [1.0, -1.0]:
		_bent(k, s * 0.3, s * 0.3, 0.045, 0.005, -HALF + 12, HALF - 8, 0.012, FROST, {"alpha": 0.55, "rough": 1.0})
		_bent(k, 0.0, 0.0, 0.555, 0.005, [31.0, -31.5][int(s < 0.0)], [36.0, -26.5][int(s < 0.0)], 0.012, FROST, {"alpha": 0.55, "rough": 1.0})
	for c: Array in [[-0.28, 31, 0.075], [-0.2, 34, 0.05], [-0.31, 21, 0.045], [0.28, -26, 0.075], [0.2, -29, 0.05], [0.31, -17, 0.045], [-0.29, -28, 0.055], [-0.22, -30, 0.04]]:
		k.ball(c[2], _at(c[0], c[1], 0.004), FROST, {"squash": Vector3(1, 0.8, 0.2), "rot": Vector3(-c[1], 0, 0), "rough": 1.0})
	k.stack(2)
	for c: Array in [[0.29, 32, 0.06], [0.22, 35, 0.04]]:
		k.ball(c[2], _at(c[0], c[1], 0.004), FROST, {"squash": Vector3(1, 0.8, 0.2), "rot": Vector3(-c[1], 0, 0), "rough": 1.0})
	for g: Array in [[-0.16, 0.055], [-0.07, 0.022]]:
		_bent(k, g[0], g[0] + 0.19, g[1], 0.004, -20, 25, 0.013, Color.WHITE, {"alpha": 0.7, "rough": 0.2})
	k.main()
	_snowflake(k, 0.18, 14, 0.085)
	# what one lifts it by
	for s: float in [1.0, -1.0]:
		k.rod(_at(s * 0.17, -37, 0.0), _at(s * 0.17, -37, 0.085), 0.017, DARK, {"rough": 0.6})
	k.rod(_at(-0.2, -37, 0.085), _at(0.2, -37, 0.085), 0.021, RED, {"rough": 0.4})
	k.solid_box(Vector3(W, 0.26, 0.075), _at(0, 0, -0.01))
	for s: float in [1.0, -1.0]:
		k.solid_box(Vector3(W, 0.24, 0.075), _at(0, s * 28, 0.0), Vector3(-s * 28, 0, 0))
	k.grip_a(_at(-W * 0.5 + 0.015, 0, 0.0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(_at(W * 0.5 - 0.015, 0, 0.0), Vector3(0, 1, 0), Vector3(-1, 0, 0))
	k.part(1, Vector3(-0.2, 0, 0))

static func _side(k: PropKit, s: float, high: float) -> void:
	_bent(k, s * (W * 0.5 - 0.035), s * (W * 0.5 - 0.035), 0.07, 0.07, -HALF, high, 0.0, WHITE, {"rough": 0.4})
	_bent(k, s * (W * 0.5 - 0.035), s * (W * 0.5 - 0.035), 0.035, 0.025, -HALF + 10, minf(high, HALF - 4), -0.045, DARK, {"rough": 0.74})

## A hole one could put an arm through, and thin white cracks from its corners out to the frame.
static func _broken_glass(k: PropKit) -> void:
	var mid := Vector2(-0.09, 0.01)
	var hole := PackedVector2Array()
	for i in 11:
		hole.append(mid + Vector2.from_angle(TAU * i / 11.0) * (0.105 if i % 2 else 0.06) * (0.8 + 0.5 * Pot.any(i)))
	var on := func(p: Vector3) -> Vector3: return _at(p.x, rad_to_deg(p.y / R), p.z)
	for s: float in [1.0, -1.0]:                                # in two halves, so that the hole is an edge of each
		var half := PackedVector2Array([Vector2(mid.x, -0.275), Vector2(s * 0.34, -0.275), Vector2(s * 0.34, 0.298), Vector2(mid.x, 0.298)])
		for part in Geometry2D.clip_polygons(half, hole):
			Pot.plate(k, part, 0.012, GLASS, {"alpha": 0.3, "rough": 0.08}, on, 0.04)
	for i in 11:
		var a := hole[i]
		var b := hole[(i + 1) % 11]
		k.rod(_at(a.x, rad_to_deg(a.y / R), 0.0), _at(b.x, rad_to_deg(b.y / R), 0.0), 0.0042, FROST, {"rough": 0.3})
		if i % 2 == 0:
			continue
		var way := (a - mid).normalized()
		for j in 4:
			var c := a + way.rotated((Pot.any(i * 5 + j) - 0.5) * 0.9) * 0.062
			if absf(c.x) > 0.33 or absf(c.y) > 0.27:
				break
			k.rod(_at(a.x, rad_to_deg(a.y / R), 0.008), _at(c.x, rad_to_deg(c.y / R), 0.008), 0.0026 - 0.0004 * j, FROST, {"rough": 0.3})
			a = c

## On the bend: so far to the side, so many degrees up, so far out from the glass.
static func _at(x: float, up: float, out: float) -> Vector3:
	var a := deg_to_rad(up)
	return Vector3(x, sin(a) * (R + out), cos(a) * (R + out) - R * 0.87)

static func _snowflake(k: PropKit, x: float, up: float, r: float) -> void:
	var lies := Basis(Vector3.RIGHT, -deg_to_rad(up))
	for i in 6:
		for part: Array in [[0.0, 0.5, 1.0, 0.0], [0.16, 0.72, 0.42, -48.0], [-0.16, 0.72, 0.42, 48.0]]:
			var turn := lies * Basis(Vector3.BACK, TAU * i / 6.0)
			var way := turn * Basis(Vector3.BACK, deg_to_rad(part[3]))
			k.box(Vector3(0.017, r * part[2], 0.012), _at(x, up, 0.012) + turn * Vector3(part[0] * r, part[1] * r, 0), BLUE, {"rot": way.get_euler() * 180.0 / PI, "bevel": 0.002, "rough": 0.6})

## A strip that follows the bend from `low` to `high` degrees and from `x0` to `x1`, `wide` along X and `thick` through.
static func _bent(k: PropKit, x0: float, x1: float, wide: float, thick: float, low: float, high: float, out: float, color: Color, o: Dictionary) -> void:
	var n := maxi(2, ceili(absf(high - low) / 5.0))
	var b := minf(wide, thick) * 0.22
	var edge: Array[Vector2] = []           # across it, chamfered, x and out
	for q: Array in [[1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1], [-1, -1, 1, 0]]:
		var corner := Vector2(q[0] * wide, q[1] * thick) * 0.5
		var before := Vector2(-q[0], 0) * b if q[2] == 0 else Vector2(0, -q[1]) * b
		edge.append(corner + before)
		edge.append(corner + (Vector2(0, -q[1]) * b if q[2] == 0 else Vector2(-q[0], 0) * b))
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var ring := func(i: int, e: Vector2) -> Vector3:
		return _at(lerpf(x0, x1, float(i) / n) + e.x, lerpf(low, high, float(i) / n), out + e.y)
	var turn := func(i: int, v: Vector3) -> Vector3:
		return v.rotated(Vector3.RIGHT, -deg_to_rad(lerpf(low, high, float(i) / n)))
	var up := signf(high - low)
	for j in 8:
		var p := edge[j]
		var q := edge[(j + 1) % 8]
		var side := Vector3(q.y - p.y, 0, p.x - q.x).normalized()
		for i in n:
			for t: Array in [[[i, p], [i + 1, p], [i + 1, q]], [[i, p], [i + 1, q], [i, q]]]:
				_face(st, t.map(func(v: Array) -> Vector3: return ring.call(v[0], v[1])), t.map(func(v: Array) -> Vector3: return turn.call(v[0], side)))
		for i: int in [0, n]:
			var ahead: Vector3 = turn.call(i, Vector3.UP * up * (1.0 if i > 0 else -1.0))
			_face(st, [ring.call(i, Vector2.ZERO), ring.call(i, p), ring.call(i, q)], [ahead, ahead, ahead])
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

## One triangle, turned so that it is seen from where its normals point.
static func _face(st: SurfaceTool, at: Array, n: Array) -> void:
	var back := (at[1] - at[0] as Vector3).cross(at[2] - at[0]).dot(n[0]) > 0.0
	for v: int in ([0, 2, 1] if back else [0, 1, 2]):
		st.set_normal(n[v])
		st.add_vertex(at[v])

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.07, 0.42, 0.07), Vector3(s * 0.36, 0.03 * s, 0), WHITE, {"rot": Vector3(0, 0, 8 * s)})
		k.piece(Vector3(0.42, 0.075, 0.07), Vector3(s * 0.12, s * 0.27, 0), WHITE, {"rot": Vector3(0, 0, -7)})
	Pot.loose(k, Vector3(0.0, -0.18, 0.1), Vector3(0, 0, 10), func(p: PropKit) -> void:
		for s: float in [1.0, -1.0]:
			p.rod(Vector3(s * 0.17, 0, 0), Vector3(s * 0.17, 0, -0.085), 0.017, DARK, {"rough": 0.6})
		p.rod(Vector3(-0.2, 0, 0), Vector3(0.2, 0, 0), 0.021, RED, {"rough": 0.4}))
	for i in 9:
		var r := Vector2(0.11, 0.075) * (0.65 + 0.5 * Pot.any(i + 5.0))
		Pot.loose(k, Vector3(-0.22 + 0.11 * (i % 5), 0.1 - 0.09 * (i / 3), 0.012 * (i % 3)), Vector3(0, 0, 47 * i), func(p: PropKit) -> void:
			var shard := Pot.blot(r, 5, 0.45, i * 7.0)
			Pot.plate(p, shard, 0.012, GLASS if i % 4 else FROST, {"rough": 0.08, "alpha": 0.5})
			for j in shard.size():                              # the edges catch the light
				p.rod(Vector3(shard[j].x, shard[j].y, 0), Vector3(shard[(j + 1) % 5].x, shard[(j + 1) % 5].y, 0), 0.0035, FROST, {"rough": 0.2}))
