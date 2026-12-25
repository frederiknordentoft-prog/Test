extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const ATTACKS := ["pot_light", "pot_heavy"]
const SHELL := Color(0.95, 0.95, 0.94)
const PAINT := Color(0.86, 0.08, 0.5)
const DARK := Color(0.2, 0.21, 0.23)
const WOOD := Color(0.8, 0.5, 0.22)
const SPLIT := -31.0                     ## where it bursts, degrees round
const RIM: Array[Vector2] = [Vector2(0.103, 0.045), Vector2(0.119, 0.045), Vector2(0.121, 0.08), Vector2(0.125, 0.09), Vector2(0.12, 0.103), Vector2(0.106, 0.1)]
const WET := {"rough": 0.15}
const WET_B := {"rough": 0.16}   ## boxes: a surface of their own, for in one with rods they are lost (PropKit)

## Five litres, open and full to the brim, run down the side, the brush across the top.
static func build(k: PropKit) -> void:
	k.cyl(0.1, 0.17, Vector3(0, -0.03, 0), SHELL, {"top": 0.111, "rough": 0.4})
	k.cyl(0.104, 0.014, Vector3(0, -0.11, 0), SHELL.darkened(0.25))
	k.stack(1)
	k.cyl(0.104, 0.01, Vector3(0, -0.113, 0), SHELL.darkened(0.25))
	k.stack(2)           # whole for as long as it is not worn
	for y: float in [0.055, 0.07, 0.085]:
		k.ring(0.119, 0.016, Vector3(0, y, 0), SHELL, {"rough": 0.4})
	k.ring(0.124, 0.018, Vector3(0, 0.094, 0), SHELL, {"rough": 0.4})
	k.main()
	k.cyl(0.107, 0.02, Vector3(0, 0.066, 0), PAINT, WET)
	k.ring(0.07, 0.022, Vector3(-0.012, 0.07, 0.012), PAINT.lightened(0.3), WET)
	for d: Array in [[-68.0, 0.05], [-52.0, 0.13], [-10.0, 0.075], [8.0, 0.155], [24.0, 0.06], [128.0, 0.1], [160.0, 0.05], [-120.0, 0.08]]:
		drip(k, deg_to_rad(d[0]), d[1])
	k.cyl(0.111, 0.055, Vector3(0, -0.055, 0), DARK, {"top": 0.1125})
	handle(k)
	brush(k, Vector3(-0.035, 0.112, 0.035), Vector3(0.15, 0.125, -0.075))
	k.wear()             # the rim has burst and the side is split below it, and it runs out
	swept(k, RIM, deg_to_rad(SPLIT + 17.0), deg_to_rad(SPLIT + 343.0), SHELL, {"rough": 0.4}, 0.06)
	var way: Array[Vector3] = []
	var outs: Array[Vector3] = []
	for c: Array in [[0.0, 0.068], [-7.0, 0.04], [5.0, 0.016], [-7.0, -0.012], [4.0, -0.04], [-4.0, -0.07], [0.0, -0.1]]:
		var out := Vector3.BACK.rotated(Vector3.UP, deg_to_rad(SPLIT + float(c[0])))
		way.append(out * 0.1135 + Vector3(0, c[1], 0))
		outs.append(out)
	crack(k, way, outs, 0.075, DARK.darkened(0.5))
	for d: Array in [[-9.0, 0.022, -0.085, 0.009], [1.0, -0.005, -0.114, 0.012], [10.0, -0.015, -0.07, 0.008]]:
		var at := Vector3.BACK.rotated(Vector3.UP, deg_to_rad(SPLIT + float(d[0])))
		k.rod(at * 0.112 + Vector3(0, d[1], 0), at * 0.111 + Vector3(0, d[2], 0), float(d[3]) * 0.7, PAINT, {"top": d[3]}.merged(WET))
		k.ball(float(d[3]) * 1.35, at * 0.109 + Vector3(0, d[2], 0), PAINT, WET)
	k.solid_cyl(0.118, 0.21, Vector3(0, -0.01, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(-0.108, -0.04, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func drip(k: PropKit, a: float, long: float) -> void:
	var out := Vector3(sin(a), 0, cos(a))
	k.box(Vector3(0.032, 0.022, 0.034), out * 0.116 + Vector3(0, 0.096, 0), PAINT, {"rot": Vector3(0, rad_to_deg(a), 0), "bevel": 0.008}.merged(WET_B))
	k.rod(out * 0.124 + Vector3(0, 0.095, 0), out * (0.121 - long * 0.06) + Vector3(0, 0.095 - long, 0), 0.013, PAINT, {"top": 0.011}.merged(WET))
	k.ball(0.015, out * (0.12 - long * 0.06) + Vector3(0, 0.095 - long, 0), PAINT, {"squash": Vector3(1, 1.3, 1)}.merged(WET))

## The wire leans back, a dark roll in the middle of it.
static func handle(k: PropKit) -> void:
	var last := Vector3(0.125, 0.06, 0)
	for i in 9:
		var t := PI * (i + 1) / 9.0
		var next := Vector3(cos(t) * 0.125, 0.06 + sin(t) * 0.095, -sin(t) * 0.125)
		k.rod(last, next, 0.013 if i == 4 else 0.007, DARK)
		last = next
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.108 * s, 0.06, 0), Vector3(0.132 * s, 0.06, 0), 0.016, DARK)

## `from` the bristles to the end of the handle.
static func brush(k: PropKit, from: Vector3, to: Vector3) -> void:
	var turn := Vector3(0, rad_to_deg(atan2(-(to - from).z, (to - from).x)), 4)
	var at := func(f: float) -> Vector3: return from.lerp(to, f)
	k.box(Vector3(0.05, 0.022, 0.062), at.call(0.0), PAINT, {"rot": turn}.merged(WET_B))
	k.box(Vector3(0.032, 0.026, 0.064), at.call(0.19), Color(0.85, 0.86, 0.88), {"rot": turn, "metal": 0.2, "rough": 0.3})
	k.box(Vector3(0.03, 0.022, 0.044), at.call(0.33), WOOD, {"rot": turn, "bevel": 0.008, "rough": 0.76})
	k.rod(at.call(0.36), at.call(0.95), 0.011, WOOD, {"top": 0.015})
	k.ball(0.016, at.call(0.96), WOOD)

static func build_broken(k: PropKit) -> void:
	for d: Array in [[200.0, 285.0, Vector3(-0.09, 0.0, 0.02), Vector3(30, 0, 40)], [300.0, 372.0, Vector3(-0.05, -0.02, 0.12), Vector3(62, 0, 0)], [20.0, 95.0, Vector3(0.12, 0.0, 0.06), Vector3(20, 0, -50)], [110.0, 190.0, Vector3(0.05, 0.02, -0.12), Vector3(-35, 0, 0)]]:
		loose(k, d[2], d[3], func(o: PropKit) -> void: shard(o, deg_to_rad(d[0]), deg_to_rad(d[1])))
	loose(k, Vector3(0.0, 0.0, -0.05), Vector3(-25, 20, 0), handle)
	loose(k, Vector3(0.02, 0.05, 0.02), Vector3(0, 0, -8), func(o: PropKit) -> void: brush(o, Vector3(-0.09, 0.0, 0.04), Vector3(0.12, 0.0, -0.09)))
	for d: Array in [[Vector3(0.0, -0.1, 0.0), 0.075, 20.0], [Vector3(-0.17, -0.1, 0.12), 0.05, 140.0], [Vector3(0.17, -0.1, -0.06), 0.045, 260.0]]:
		loose(k, d[0], Vector3(0, d[2], 0), func(o: PropKit) -> void: splash(o, d[1]))

## Some of the side with the rim on it, painted within.
static func shard(k: PropKit, from: float, to: float) -> void:
	swept(k, [Vector2(0.093, -0.115), Vector2(0.1, -0.115), Vector2(0.111, 0.055), Vector2(0.104, 0.055)], from, to, SHELL, {"rough": 0.4}, 0.12)
	swept(k, RIM, from, to, SHELL, {"rough": 0.4}, 0.12)
	swept(k, [Vector2(0.098, -0.083), Vector2(0.111, -0.083), Vector2(0.1125, -0.027), Vector2(0.1, -0.027)], from, to, DARK, {}, 0.12)
	swept(k, [Vector2(0.09, -0.1), Vector2(0.0955, -0.1), Vector2(0.105, 0.07), Vector2(0.1, 0.07)], from, to, PAINT, WET, 0.12)

## What has landed: thick in the middle, with arms and drops round it.
static func splash(k: PropKit, r: float, color := PAINT, o := WET) -> void:
	k.ball(r, Vector3.ZERO, color, {"squash": Vector3(1, 0.16, 0.85)}.merged(o))
	for i in 7:
		var a := TAU * i / 7.0 + 0.3 * (i % 2)
		var out := Vector3.BACK.rotated(Vector3.UP, a)
		k.ball(r * 0.36, out * r * (0.72 + 0.12 * (i % 3)), color, {"squash": Vector3(0.9, 0.22, 1.5), "rot": Vector3(0, rad_to_deg(a), 0)}.merged(o))
		if i % 3 == 0:
			k.ball(r * 0.14, out * r * 1.55, color, {"squash": Vector3(1, 0.4, 1)}.merged(o))


# --- damage: used by the other things of the yard and the kitchen too --------------------------------------------------

## A loose piece with a shape of its own (PropKit.piece only makes boxes): `make` builds it with a kit of its own where it
## sits in the whole thing; then it is turned by `rot` (degrees, or a Basis) round its middle and moved by `shift`.
static func loose(k: PropKit, shift: Vector3, rot: Variant, make: Callable) -> void:
	k._n += 1
	var b := RigidBody3D.new()
	b.name = "Piece%d" % k._n
	b.can_sleep = true
	k._own(b, k.root)
	var own := PropKit.new(b)
	make.call(own)
	own.bake()
	var mi := b.get_node("Mesh") as MeshInstance3D
	var box := mi.mesh.get_aabb()
	var turn: Basis = rot if rot is Basis else Basis.from_euler((rot as Vector3) * PI / 180.0)
	mi.position = -box.get_center()
	b.transform = Transform3D(turn, box.get_center() + shift)
	var size := box.size.max(Vector3.ONE * 0.02)
	own.solid_box(size)
	b.mass = clampf(size.x * size.y * size.z * 300.0, 0.03, 3.0)
	for c in b.get_children():
		c.owner = k.root

## The closed outline `line` of [r, y], anticlockwise, swept round Y from one angle to another (radians, 0 is +Z); the ends ragged by `jag`.
static func swept(k: PropKit, line: Array[Vector2], from: float, to: float, color: Color, o := {}, jag := 0.0, xf := Transform3D.IDENTITY) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var n := line.size()
	var steps := maxi(ceili((to - from) / 0.16), 2)
	var angle := func(p: Vector2, t: float) -> float:
		return lerpf(from + jag * sin(p.x * 95.0 + p.y * 130.0), to + jag * cos(p.x * 110.0 - p.y * 90.0), t)
	var place := func(p: Vector2, a: float) -> Vector3: return Vector3(sin(a) * p.x, p.y, cos(a) * p.x)
	for i in n:
		var p := line[i]
		var q := line[(i + 1) % n]
		var out := Vector2(q.y - p.y, p.x - q.x).normalized()
		for s in steps:
			var v: Array[Vector3] = []
			var w: Array[Vector3] = []
			for c: Array in [[p, s], [q, s], [q, s + 1], [p, s + 1]]:
				var a: float = angle.call(c[0], float(c[1]) / steps)
				v.append(place.call(c[0], a))
				w.append(place.call(out, a))
			for t: Array in [[0, 1, 2], [0, 2, 3]]:
				_smooth(st, [v[t[0]], v[t[1]], v[t[2]]], [w[t[0]], w[t[1]], w[t[2]]])
	if to - from < TAU - 0.01:
		var tris := Geometry2D.triangulate_polygon(PackedVector2Array(line))
		for e in 2:
			var a := to if e else from
			var side := Vector3(cos(a), 0, -sin(a)) * (1.0 if e else -1.0)
			for i in range(0, tris.size(), 3):
				var v: Array[Vector3] = []
				for j in 3:
					v.append(place.call(line[tris[i + j]], angle.call(line[tris[i + j]], float(e))))
				PropKit._tri(st, v[0], v[1], v[2], side)
	k._put(st.commit(), xf, color, o)

static func _smooth(st: SurfaceTool, v: Array[Vector3], n: Array[Vector3]) -> void:
	var c := (v[1] - v[0]).cross(v[2] - v[0])
	if c.length_squared() < 1e-14:
		return
	for i: int in ([0, 2, 1] if c.dot(n[0] + n[1] + n[2]) > 0.0 else [0, 1, 2]):
		st.set_normal(n[i])
		st.add_vertex(v[i])

## A flat piece of this outline (either way round), `thick` through, its middle at z 0.
static func slab(k: PropKit, line: Array[Vector2], thick: float, color: Color, o := {}, xf := Transform3D.IDENTITY) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var shape := PackedVector2Array(line)
	if Geometry2D.is_polygon_clockwise(shape):       # with y up: anticlockwise is what is wanted
		shape.reverse()
	var h := Vector3.BACK * thick * 0.5
	var at := func(p: Vector2) -> Vector3: return Vector3(p.x, p.y, 0)
	var tris := Geometry2D.triangulate_polygon(shape)
	for s: float in [1.0, -1.0]:
		for i in range(0, tris.size(), 3):
			PropKit._tri(st, at.call(shape[tris[i]]) + h * s, at.call(shape[tris[i + 1]]) + h * s, at.call(shape[tris[i + 2]]) + h * s, Vector3.BACK * s)
	for i in shape.size():
		var a: Vector3 = at.call(shape[i])
		var b: Vector3 = at.call(shape[(i + 1) % shape.size()])
		PropKit._quad(st, [a - h, b - h, b + h, a + h], (b - a).cross(Vector3.BACK).normalized())
	k._put(st.commit(), xf, color, o)

## A crack lying on a surface through `way`, `wide` where it starts (at an edge) and nothing where it ends; `outs` is the way out of the surface there, or one for all.
static func crack(k: PropKit, way: Array[Vector3], outs: Array[Vector3], wide: float, color: Color, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var last: Array[Vector3] = []
	for i in way.size():
		var out := outs[mini(i, outs.size() - 1)]
		var side := (way[mini(i + 1, way.size() - 1)] - way[maxi(i - 1, 0)]).cross(out).normalized() * wide * 0.5 * pow(1.0 - i / (way.size() - 1.0), 0.7)
		var now: Array[Vector3] = [way[i] - side + out * 0.0015, way[i] + side + out * 0.0015]
		if i > 0:
			PropKit._tri(st, last[0], last[1], now[1], out)
			PropKit._tri(st, last[0], now[1], now[0], out)
		last = now
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 1.0}.merged(o, true))

## A crooked way from one place to another on a flat surface.
static func zigzag(from: Vector3, to: Vector3, out: Vector3, bends: int, far: float) -> Array[Vector3]:
	var side := (to - from).cross(out).normalized() * far
	var pts: Array[Vector3] = [from]
	for i in bends:
		pts.append(from.lerp(to, (i + 1.0 + 0.25 * sin(i * 2.6)) / (bends + 1.0)) + side * (1.0 if i % 2 else -1.0) * (0.7 + 0.3 * cos(i * 1.9)))
	pts.append(to)
	return pts

## What is left standing of something round and hollow: from `y` up to `tops`, one height for each corner round it.
static func jagged(k: PropKit, r: float, y: float, tops: Array[float], color: Color, o := {}, xf := Transform3D.IDENTITY) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var n := tops.size()
	for i in n:
		var p := Vector3.BACK.rotated(Vector3.UP, TAU * i / n)
		var q := Vector3.BACK.rotated(Vector3.UP, TAU * (i + 1) / n)
		var in_ := r - 0.005
		var a := Vector3.UP * tops[i]
		var b := Vector3.UP * tops[(i + 1) % n]
		var low := Vector3.UP * y
		_smooth(st, [p * r + low, q * r + low, q * r + b], [p, q, q])
		_smooth(st, [p * r + low, q * r + b, p * r + a], [p, q, p])
		_smooth(st, [p * in_ + low, q * in_ + low, q * in_ + b], [-p, -q, -q])
		_smooth(st, [p * in_ + low, q * in_ + b, p * in_ + a], [-p, -q, -p])
		PropKit._quad(st, [p * r + a, q * r + b, q * in_ + b, p * in_ + a], Vector3.UP)
	k._put(st.commit(), xf, color, o)
