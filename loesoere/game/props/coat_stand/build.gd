extends RefCounted
const BITE := 1.05
const SHOVE := 1.1
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"wood_stick"]
const SCARF := Color(0.72, 0.07, 0.08)      ## built first: this is what winds itself round their legs
const CREAM := Color(0.93, 0.88, 0.76)
const WOOD := Color(0.4, 0.19, 0.08)
const RAW := Color(0.85, 0.66, 0.42)
const BRASS := Color(0.85, 0.62, 0.2)
const HAT := Color(0.1, 0.2, 0.14)
const HOOK: Array[Vector2] = [Vector2(0.01, 0.5), Vector2(0.08, 0.515), Vector2(0.15, 0.56), Vector2(0.2, 0.63), Vector2(0.215, 0.71), Vector2(0.2, 0.77)]   ## out, up
const FOOT: Array[Vector2] = [Vector2(0.01, -0.56), Vector2(0.09, -0.585), Vector2(0.16, -0.65), Vector2(0.2, -0.74), Vector2(0.24, -0.82), Vector2(0.3, -0.845)]

## A bentwood stand: a crown of six curved hooks, four of them free, so it is seen what it is.
static func build(k: PropKit) -> void:
	scarf(k, out(1.0) * 0.185 + Vector3(0, 0.635, 0), out(1.0))
	k.cyl(0.027, 1.4, Vector3(0, 0.07, 0), WOOD, {"rough": 0.4})
	k.ball(0.05, Vector3(0, 0.8, 0), WOOD, {"rough": 0.4})
	for e: Array in [[0.74, 0.04], [0.5, 0.046], [0.42, 0.036], [-0.57, 0.046]]:
		k.cyl(e[1], 0.04, Vector3(0, e[0], 0), WOOD.lightened(0.15), {"rough": 0.4})
	for i in 6:
		bent(k, HOOK, out(i), 0.017)
		k.ball(0.03, out(i) * 0.2 + Vector3(0, 0.785, 0), CREAM, {"rough": 0.4})
	for i in 4:
		bent(k, FOOT, out(1.5 * i + 0.75), 0.022)
		k.ball(0.032, out(1.5 * i + 0.75) * 0.3 + Vector3(0, -0.848, 0), WOOD)
	k.ring(0.205, 0.024, Vector3(0, -0.7, 0), BRASS, {"metal": 0.4, "rough": 0.35})     # keeps the umbrellas in
	hat(k, out(4.0) * 0.235 + Vector3(0, 0.765, 0), Basis(Vector3.UP, TAU * 4.0 / 6.0) * Basis(Vector3.RIGHT, 0.6))
	k.wear()
	k.box(Vector3(0.062, 0.15, 0.062), Vector3(0, 0.2, 0), RAW, {"rot": Vector3(8, 20, 14)})
	k.box(Vector3(0.06, 0.1, 0.06), Vector3(0, -0.02, 0), RAW, {"rot": Vector3(-9, 0, -20)})
	k.rod(out(3.0) * 0.14 + Vector3(0, 0.55, 0), out(3.2) * 0.26 + Vector3(0, 0.6, 0), 0.024, RAW, {"top": 0.004, "rough": 0.6})
	k.solid_cyl(0.035, 1.66, Vector3.ZERO)
	k.solid_cyl(0.21, 0.2, Vector3(0, 0.67, 0))
	k.solid_cyl(0.28, 0.1, Vector3(0, -0.825, 0))
	k.center_of_mass(Vector3(0, -0.2, 0))
	k.grip_a(Vector3(0, 0.16, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.15, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

## Away from the pole, `n` sixths round.
static func out(n: float) -> Vector3:
	return Vector3(0, 0, 1).rotated(Vector3.UP, TAU * n / 6.0)

static func bent(k: PropKit, line: Array[Vector2], d: Vector3, r: float) -> void:
	for j in line.size() - 1:
		k.rod(d * line[j].x + Vector3.UP * line[j].y, d * line[j + 1].x + Vector3.UP * line[j + 1].y, r, WOOD, {"rough": 0.4})
		k.ball(r, d * line[j + 1].x + Vector3.UP * line[j + 1].y, WOOD, {"rough": 0.4})

## Hung over a hook at `at`: gathered there, wider and looser down to the fringe, one end longer than the other.
static func scarf(k: PropKit, at: Vector3, d: Vector3) -> void:
	var side := Vector3.UP.cross(d)
	for e: Array in [[1.0, 0.66], [-1.0, 0.45]]:
		var s: float = e[0]
		var rows: Array = []
		for j in 15:
			var t := j / 14.0
			var mid := at + side * s * (0.045 * minf(t * 8.0, 1.0) + 0.1 * t + 0.022 * sin(t * 7.0)) + d * (0.035 * sin(t * 5.0 + s)) + Vector3.UP * (0.035 * (1.0 - minf(t * 8.0, 1.0)) - float(e[1]) * t)
			var wide := lerpf(0.09, 0.17, smoothstep(0.0, 0.7, t))
			var row: Array[Vector3] = []
			for i in 9:
				var u := i / 8.0 - 0.5
				row.append(mid + (d * 0.8 + side * s * 0.6) * u * wide + (side * s * 0.8 - d * 0.6) * sin(u * 15.0 + t * 2.0) * lerpf(0.022, 0.012, t))
			rows.append(row)
		for j in 14:
			cloth(k, rows[j], rows[j + 1], CREAM if j in [8, 10, 12] else SCARF)
		for i in 5:
			var from: Vector3 = rows[14][i * 2]
			k.rod(from, from + Vector3(0, -0.055, 0) + side * s * 0.006 * (i - 2), 0.008, CREAM, {"rough": 0.95})

## One row of the weave, seen from both sides.
static func cloth(k: PropKit, a: Array[Vector3], b: Array[Vector3], c: Color) -> void:
	for face: float in [1.0, -1.0]:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in a.size() - 1:
			var n := (a[i + 1] - a[i]).cross(b[i] - a[i]).normalized() * face
			PropKit._quad(st, [a[i], a[i + 1], b[i + 1], b[i]], n)
		k._put(st.commit(), Transform3D.IDENTITY, c, {"rough": 0.9})      # a surface to itself: _put loses these triangles when a shape with an index joins them

static func hat(k: PropKit, at: Vector3, b: Basis) -> void:
	var o := {"rot": b.get_euler() * 180.0 / PI, "rough": 0.95}
	k.cyl(0.14, 0.018, at, HAT, o)
	k.cyl(0.09, 0.03, at + b.y * 0.022, CREAM, o)
	k.cyl(0.088, 0.09, at + b.y * 0.055, HAT, o.merged({"top": 0.07}))
	k.box(Vector3(0.03, 0.02, 0.11), at + b.y * 0.095, HAT.darkened(0.55), o)

## The foot left standing with a stump in it, the crown on its side with four of its hooks, and what hung there.
static func build_broken(k: PropKit) -> void:
	Torn.lump(k, Vector3(0.5, 0.36, 0.5), Vector3(0, -0.7, 0), Vector3(-0.12, -0.7, -0.02), Vector3(0, 10, 0), func(o: PropKit) -> void:
		o.cyl(0.027, 0.16, Vector3(0, -0.52, 0), WOOD, {"rough": 0.4})
		o.cyl(0.046, 0.04, Vector3(0, -0.57, 0), WOOD.lightened(0.15), {"rough": 0.4})
		splinters(o, Vector3(0, -0.44, 0), 1.0)
		for i in 4:
			bent(o, FOOT, out(1.5 * i + 0.75), 0.022)
			o.ball(0.032, out(1.5 * i + 0.75) * 0.3 + Vector3(0, -0.848, 0), WOOD))
	Torn.lump(k, Vector3(0.3, 0.36, 0.3), Vector3(0, 0.64, 0), Vector3(0.24, -0.66, -0.2), Vector3(20, 25, -72), func(o: PropKit) -> void:
		o.cyl(0.027, 0.4, Vector3(0, 0.6, 0), WOOD, {"rough": 0.4})
		o.ball(0.05, Vector3(0, 0.8, 0), WOOD, {"rough": 0.4})
		for e: Array in [[0.74, 0.04], [0.5, 0.046]]:
			o.cyl(e[1], 0.04, Vector3(0, e[0], 0), WOOD.lightened(0.15), {"rough": 0.4})
		splinters(o, Vector3(0, 0.4, 0), -1.0)
		for i: int in [0, 1, 3, 4]:
			bent(o, HOOK, out(i), 0.017)
			o.ball(0.03, out(i) * 0.2 + Vector3(0, 0.785, 0), CREAM, {"rough": 0.4}))
	Torn.lump(k, Vector3(0.06, 0.5, 0.06), Vector3.ZERO, Vector3(-0.02, -0.8, 0.24), Vector3(0, 18, 84), func(o: PropKit) -> void:
		o.cyl(0.027, 0.36, Vector3.ZERO, WOOD, {"rough": 0.4})
		splinters(o, Vector3(0, 0.18, 0), 1.0)
		splinters(o, Vector3(0, -0.18, 0), -1.0))
	Torn.lump(k, Vector3(0.41, 0.03, 0.41), Vector3.ZERO, Vector3(-0.22, -0.8, 0.12), Vector3(16, 0, 12), func(o: PropKit) -> void:
		o.ring(0.205, 0.024, Vector3.ZERO, BRASS, {"metal": 0.4, "rough": 0.35}))
	Torn.lump(k, Vector3(0.28, 0.12, 0.28), Vector3(0, 0.05, 0), Vector3(0.28, -0.8, 0.2), Vector3(-14, 25, 8), func(o: PropKit) -> void: hat(o, Vector3.ZERO, Basis.IDENTITY))
	Torn.lump(k, Vector3(0.5, 0.04, 0.17), Vector3.ZERO, Vector3(0.02, -0.84, 0.4), Vector3(0, -16, 0), scarf_down)
	for s: float in [1.0, -1.0]:
		Torn.lump(k, Vector3(0.2, 0.28, 0.04), Vector3(0.12, 0.63, 0), Vector3(-0.08 + 0.42 * s, -0.84, 0.1 - 0.3 * s), Vector3(90, 60 * s, 0), func(o: PropKit) -> void:
			bent(o, HOOK, Vector3.RIGHT, 0.017)
			o.ball(0.03, Vector3(0.2, 0.785, 0), CREAM, {"rough": 0.4}))

## Pale wood where the pole has gone over, `up` or down.
static func splinters(k: PropKit, at: Vector3, up: float) -> void:
	for e: Array in [[0.012, 0.004, 0.13, 0.016], [-0.012, 0.008, 0.08, 0.015], [0.0, -0.013, 0.1, 0.014]]:
		k.rod(at + Vector3(e[0], -0.01 * up, e[1]), at + Vector3(e[0] * 1.6, e[2] * up, e[1] * 1.6), e[3], RAW, {"top": 0.001, "rough": 0.6})

## The scarf where it fell, in a wave.
static func scarf_down(k: PropKit) -> void:
	var rows: Array = []
	for j in 15:
		var t := j / 14.0
		var row: Array[Vector3] = []
		for i in 5:
			var u := i / 4.0 - 0.5
			row.append(Vector3(t * 0.5 - 0.25 + 0.05 * sin(u * 3.0), 0.012 * sin(t * 13.0 + u * 5.0), 0.05 * sin(t * 6.0) + u * 0.15))
		rows.append(row)
	for j in 14:
		cloth(k, rows[j], rows[j + 1], CREAM if j in [1, 3, 10, 12] else SCARF)
	for e: Array in [[0, -1.0], [14, 1.0]]:
		for i in 5:
			k.rod(rows[e[0]][i], (rows[e[0]][i] as Vector3) + Vector3(0.05 * float(e[1]), -0.004, 0.0), 0.008, CREAM, {"rough": 0.95})
