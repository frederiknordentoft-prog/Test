extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"plate_stack_plate"]
const ROUND := true
const WHITE := Color(0.82, 0.82, 0.8)
const BLUE := Color(0.08, 0.22, 0.75)
const N := 6
const STEP := 0.028
const SIDES := 56

## Six dinner plates with a blue rim, not quite straight on top of each other.
static func build(k: PropKit) -> void:
	for i in N:
		k.stack(i + 1)
		var at := Vector3(sin(i * 2.3) * 0.011, -0.07 + STEP * i, cos(i * 1.7) * 0.011)
		if i > 0:
			plate(k, at, Vector3.ZERO, 0.135)
			continue
		chipped(k, Transform3D(Basis.IDENTITY, at), 0.135, true)
		k.stack(2)                 # the bite that is out of the last one goes with the one above it
		chipped(k, Transform3D(Basis.IDENTITY, at), 0.135, false)
	k.wear()
	for way: Array in [[[-38, 0.72], [-46, 0.5], [-28, 0.3], [-60, 0.1], [140, 0.22], [128, 0.5]], [[-28, 0.3], [20, 0.36], [28, 0.6]]]:
		crack(k, way.map(func(p: Array) -> Vector3: return Vector3(0, -0.069, 0) + Basis(Vector3.UP, deg_to_rad(p[0])) * Vector3(p[1] * 0.135, 0, 0)), Vector3.UP, 0.008, Color(0.3, 0.29, 0.3))
	k.solid_cyl(0.135, 0.175, Vector3(0, 0.0, 0))
	k.grip_a(Vector3(-0.125, -0.02, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## One plate, `r` across half of it, lying with its face up before it is turned by `rot`: a white lip, the stripe a
## little inside it, and a well that is really hollow. Turned, so it is as round as a plate.
static func plate(k: PropKit, at: Vector3, rot: Vector3, r: float, rim := BLUE) -> void:
	var xf := Transform3D(Basis.from_euler(rot * PI / 180.0), at)
	turned(k, xf, r, [[0.0, -0.013], [0.62, -0.013], [0.68, -0.008], [0.98, 0.002], [1.0, 0.004], [1.0, 0.012]], WHITE.darkened(0.55), 0.755)
	turned(k, xf, r, [[1.0, 0.012], [0.99, 0.016], [0.97, 0.017], [0.93, 0.016]], WHITE, 0.305)
	turned(k, xf, r, [[0.93, 0.016], [0.84, 0.0145]], rim, 0.305)
	turned(k, xf, r, [[0.84, 0.0145], [0.74, 0.0125]], WHITE, 0.305)
	turned(k, xf, r, [[0.74, 0.0125], [0.66, 0.0]], WHITE.darkened(0.3), 0.305)
	turned(k, xf, r, [[0.66, 0.0], [0.0, 0.0]], WHITE.darkened(0.06), 0.305)

## What a line of [part of r, height] sweeps when it is turned round Y; from the middle below, out and in again on top.
static func turned(k: PropKit, xf: Transform3D, r: float, line: Array, color: Color, rough: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in line.size() - 1:
		var a := Vector3(line[j][0] * r, line[j][1], 0)
		var b := Vector3(line[j + 1][0] * r, line[j + 1][1], 0)
		var n := Vector3(b.y - a.y, a.x - b.x, 0).normalized()
		for i in SIDES:
			var p := Basis(Vector3.UP, TAU * i / SIDES)
			var q := Basis(Vector3.UP, TAU * (i + 1) / SIDES)
			for v: Array in [[p, a], [q, b], [q, a], [p, a], [p, b], [q, b]]:
				st.set_normal((v[0] as Basis) * n)
				st.add_vertex((v[0] as Basis) * (v[1] as Vector3))
	k._put(st.commit(), xf, color, {"rough": rough})

const CLAY := Color(0.62, 0.55, 0.46)
const LIP := [[0.74, -0.006], [0.98, 0.002], [1.0, 0.004], [1.0, 0.012], [0.99, 0.016], [0.97, 0.017], [0.93, 0.016], [0.84, 0.0145], [0.74, 0.0125]]

## The plate with a bite out of its lip to the front right, or only the bite.
static func chipped(k: PropKit, xf: Transform3D, r: float, whole: bool) -> void:
	var gap := func(p: Vector2) -> Vector2:
		var half := 6.0 + 24.0 * (p.x / r - 0.74) / 0.26 + 3.0 * sin(p.x * 700.0)
		return Vector2(-38.0 + half, 322.0 - half) if whole else Vector2(-38.0 - half, -38.0 + half)
	if whole:
		turned(k, xf, r, [[0.0, -0.013], [0.62, -0.013], [0.68, -0.008], [0.74, -0.006]], WHITE.darkened(0.55), 0.755)
		turned(k, xf, r, [[0.74, 0.0125], [0.66, 0.0]], WHITE.darkened(0.3), 0.305)
		turned(k, xf, r, [[0.66, 0.0], [0.0, 0.0]], WHITE.darkened(0.06), 0.305)
		sweep(k, xf, [[0.738 * r, -0.006], [0.738 * r, 0.0125]], -50, -26, CLAY)
	for part: Array in [[0, 3, WHITE.darkened(0.55), 0.755], [3, 6, WHITE, 0.305], [6, 7, BLUE, 0.305], [7, 8, WHITE, 0.305]]:
		sweep(k, xf, LIP.slice(part[0], part[1] + 1).map(func(p: Array) -> Array: return [p[0] * r, p[1]]), 0, 0, part[2], {"rough": part[3], "ends": gap})
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for s in 2 if whole else 0:
		var edge := LIP.map(func(p: Array) -> Vector3: return Basis(Vector3.UP, deg_to_rad(gap.call(Vector2(p[0] * r, p[1]))[s])) * Vector3(p[0] * r, p[1], 0))
		var out := Basis(Vector3.UP, deg_to_rad(-38.0)) * Vector3(0, 0, -1.0 if s else 1.0)
		for i in range(1, edge.size() - 1):
			PropKit._tri(st, edge[0], edge[i], edge[i + 1], out)
	if whole:
		k._put(st.commit(), xf, CLAY, {})

## A shard: what is left of a plate between two angles, from `r0` of the way out to its rim.
static func shard(k: PropKit, r: float, from: float, to: float, r0 := 0.0, r1 := 1.0, rim := BLUE) -> void:
	for part: Array in [[1.0, 0.93, 0.01, 0.016, WHITE], [0.93, 0.83, 0.016, 0.0145, rim], [0.83, 0.74, 0.0145, 0.0125, WHITE], [0.74, 0.66, 0.0125, 0.0, WHITE.darkened(0.3)], [0.66, 0.4, 0.0, 0.0, WHITE.darkened(0.06)], [0.4, 0.0, 0.0, 0.0, WHITE.darkened(0.06)]]:
		var a := minf(part[0], r1)
		var b := maxf(part[1], r0)
		if a > b:
			sweep(k, Transform3D.IDENTITY, [[a * r, part[2]], [b * r, part[3]]], from, to, part[4], {"inside": WHITE.darkened(0.35), "edge": CLAY.lightened(0.3), "thick": 0.011, "jag": 9.0, "rough": 0.305})

static func build_broken(k: PropKit) -> void:
	# half a plate, the slices out of two more, bits of rim and of the middle
	for p: Array in [[-90, 85, 0.0, 1.0, Vector3(-0.09, 0, -0.05), Vector3(0, 20, 0)], [0, 72, 0.0, 1.0, Vector3(0.12, 0, -0.1), Vector3(0, 40, 0)], [0, 58, 0.12, 1.0, Vector3(0.05, 0.004, 0.08), Vector3(9, -75, 0)], [0, 95, 0.3, 1.0, Vector3(-0.13, 0, 0.12), Vector3(0, -150, 6)],
			[0, 66, 0.0, 1.0, Vector3(0.18, 0, 0.05), Vector3(180, 30, 0)], [0, 50, 0.6, 1.0, Vector3(0.05, 0, -0.18), Vector3(0, 95, 0)], [0, 40, 0.62, 1.0, Vector3(0.02, 0, 0.19), Vector3(0, -60, 0)], [0, 130, 0.0, 0.5, Vector3(-0.24, 0, 0.02), Vector3(0, 0, 0)], [0, 34, 0.55, 1.0, Vector3(0.27, 0, -0.03), Vector3(0, 10, 0)]]:
		lump(k, p[4], p[5], func(s: PropKit) -> void: shard(s, 0.135, p[0], p[1], p[2], p[3]))


# --- What breaks and what bends. Other things use it too; its place is in PropKit. -----------------------------------

## A loose piece of any shape, for build_broken: what `draw` makes in the PropKit it is given, turned by `rot` (degrees, or a Basis) round
## its own middle and laid with that at `at`, its lowest point at the height `at` has.
static func lump(k: PropKit, at: Vector3, rot: Variant, draw: Callable) -> void:
	k.piece(Vector3.ONE * 0.1, at, Color.WHITE)
	var b := k.root.get_child(-1) as RigidBody3D
	b.get_node("Mesh").free()
	var s := PropKit.new(b)
	draw.call(s)
	s.bake()
	var mi := b.get_node("Mesh") as MeshInstance3D
	mi.owner = k.root
	var box := mi.get_aabb()
	mi.position = -box.get_center()
	b.basis = rot if rot is Basis else Basis.from_euler(rot * PI / 180.0)
	var low := INF
	for p in mi.mesh.get_faces():
		low = minf(low, (b.basis * (p + mi.position)).y)
	b.position.y -= low
	b.mass = clampf(box.size.x * box.size.y * box.size.z * 200.0, 0.03, 1.5)
	((b.get_node("Shape") as CollisionShape3D).shape as BoxShape3D).size = box.size.max(Vector3.ONE * 0.02)

## What a line of [radius, height] sweeps round Y between two angles (degrees from +X towards -Z), seen from the side it has on
## its right going up. "inside": a colour, and it is a shell "thick" through; "jag": its two ends are ragged by so many degrees, in teeth
## that are longer the less "wave" is;
## "ends": says for a point of the line from where to where, instead.
static func sweep(k: PropKit, xf: Transform3D, line: Array, from: float, to: float, color: Color, o := {}) -> void:
	var jag := float(o.get("jag", 0.0))
	var wave := float(o.get("wave", 1.0))
	var ends: Callable = o.get("ends", func(p: Vector2) -> Vector2: return Vector2(from + jag * sin((p.x * 310.0 + p.y * 170.0) * wave + from), to + jag * sin((p.x * 270.0 - p.y * 230.0) * wave + to)))
	var many := line.size()
	var flat: Array[Vector2] = []        # which way each stretch faces, then each point
	for j in many - 1:
		flat.append(Vector2(line[j + 1][1] - line[j][1], line[j][0] - line[j + 1][0]).normalized())
	var at := func(j: int, i: float, off: float) -> Vector3:
		var n := (flat[maxi(j - 1, 0)] + flat[mini(j, many - 2)]).normalized()
		var e: Vector2 = ends.call(Vector2(line[j][0], line[j][1]))
		return Basis(Vector3.UP, deg_to_rad(lerpf(e.x, e.y, i))) * Vector3(maxf(line[j][0] + n.x * off, 0.0), line[j][1] + n.y * off, 0)
	var way := func(j: int, seg: int, i: float) -> Vector3:
		var other := clampi(seg + (1 if j > seg else -1), 0, many - 2)
		var n := (flat[seg] + flat[other]).normalized() if flat[seg].dot(flat[other]) > 0.75 else flat[seg]
		var e: Vector2 = ends.call(Vector2(line[j][0], line[j][1]))
		return Basis(Vector3.UP, deg_to_rad(lerpf(e.x, e.y, i))) * Vector3(n.x, n.y, 0)
	var span: Vector2 = ends.call(Vector2(line[0][0], line[0][1]))
	var steps := maxi(ceili(absf(span.y - span.x) / 7.0), 1)
	var thick := float(o.get("thick", 0.004))
	for side: float in ([1.0, -1.0] if o.has("inside") else [1.0]):
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var off := 0.0 if side > 0.0 else -thick
		for j in many - 1:
			for i in steps:
				var a := i / float(steps)
				var b := (i + 1) / float(steps)
				_face(st, [at.call(j, a, off), at.call(j + 1, a, off), at.call(j + 1, b, off), at.call(j, b, off)], [way.call(j, j, a) * side, way.call(j + 1, j, a) * side, way.call(j + 1, j, b) * side, way.call(j, j, b) * side])
		k._put(st.commit(), xf, color if side > 0.0 else o["inside"], o)
	if o.has("inside"):
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for j in many - 1:
			for i: float in [0.0, 1.0]:
				var q := [at.call(j, i, 0.0), at.call(j + 1, i, 0.0), at.call(j + 1, i, -thick), at.call(j, i, -thick)]
				var mid: Vector3 = way.call(j, j, i).cross(q[1] - q[0]).normalized()
				var out := mid * signf(mid.dot(q[0] - at.call(j, 0.5, 0.0)))
				_face(st, q, [out, out, out, out])
		for j: int in [0, many - 1]:
			for i in steps:
				var a := i / float(steps)
				var b := (i + 1) / float(steps)
				var q := [at.call(j, a, 0.0), at.call(j, b, 0.0), at.call(j, b, -thick), at.call(j, a, -thick)]
				var out: Vector3 = (q[0] - at.call(1 if j == 0 else many - 2, a, 0.0)).normalized()
				_face(st, q, [out, out, out, out])
		var rim := o.duplicate()
		if o.has("alpha"):
			rim["alpha"] = 0.85      # glass is seen by its edges
		k._put(st.commit(), xf, o.get("edge", o["inside"]), rim)

static func _face(st: SurfaceTool, p: Array, n: Array) -> void:
	for t: Array in [[0, 1, 2], [0, 2, 3]]:
		var turn: Vector3 = (p[t[1]] - p[t[0]]).cross(p[t[2]] - p[t[0]])
		if turn.length_squared() < 1e-16:
			continue
		for i: int in ([t[0], t[2], t[1]] if turn.dot(n[t[0]] + n[t[1]] + n[t[2]]) > 0.0 else t):       # Godot's front faces are clockwise
			st.set_normal(n[i])
			st.add_vertex(p[i])

## Dents: pushes about all that has been drawn in this layer so far, in triangles no longer than `fine`. `push` says where a point goes.
static func bend(k: PropKit, push: Callable, fine := 0.03) -> void:
	for e: Dictionary in k._layers[k._layer].values():
		var a := (e["st"] as SurfaceTool).commit().surface_get_arrays(0)
		var order: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX] else PackedInt32Array(range(a[Mesh.ARRAY_VERTEX].size()))
		var left: Array = []
		for i in range(0, order.size(), 3):
			left.append([0, 1, 2].map(func(j: int) -> Array: return [a[Mesh.ARRAY_VERTEX][order[i + j]], a[Mesh.ARRAY_NORMAL][order[i + j]]]))
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		while not left.is_empty():
			var t: Array = left.pop_back()
			var far := 0
			for i in 3:
				if t[i][0].distance_squared_to(t[(i + 1) % 3][0]) > t[far][0].distance_squared_to(t[(far + 1) % 3][0]):
					far = i
			var p: Array = t[far]
			var q: Array = t[(far + 1) % 3]
			var r: Array = t[(far + 2) % 3]
			if p[0].distance_to(q[0]) > fine:
				var m := [(p[0] + q[0]) * 0.5, (p[1] + q[1]).normalized()]
				left.append([p, m, r])
				left.append([m, q, r])
				continue
			for v: Array in t:
				var n: Vector3 = v[1]
				var u := n.cross(Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).normalized() * 0.002
				var w := n.cross(u)
				st.set_normal((push.call(v[0] + u) - push.call(v[0] - u)).cross(push.call(v[0] + w) - push.call(v[0] - w)).normalized())
				st.add_vertex(push.call(v[0]))
		st.index()
		e["st"] = st

## A push for `bend`: [where, how far round it, which way and how deep] each.
static func dents(list: Array) -> Callable:
	return func(p: Vector3) -> Vector3:
		var to := p
		for d: Array in list:
			var near: float = 1.0 - p.distance_squared_to(d[0]) / (d[1] * d[1])
			if near > 0.0:
				to += d[2] * near * near
		return to

## `draw` as it is, and with `push` when there is one blow left: the whole one is the second piece of a stack. A stack has a first
## one too, so something has to be drawn in k.stack(1).
static func worn(k: PropKit, draw: Callable, push: Callable, fine := 0.03) -> void:
	k.stack(2)
	draw.call(k)
	k.wear()
	draw.call(k)
	bend(k, push, fine)

## A crack (or a scratch, with "both") lying in a surface through the points of `way`: broad where it starts and pointed where it
## ends. `out`: the way out of the surface, or a Callable that says it for a point.
static func crack(k: PropKit, way: Array, out: Variant, wide: float, color: Color, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var last := way.size() - 1
	var was := []
	for i in way.size():
		var p: Vector3 = way[i]
		var n: Vector3 = (out.call(p) if out is Callable else out).normalized()
		var t := i / float(last)
		var w := wide * (sin(PI * t) if o.has("both") else 1.0 - t) * 0.5 + 0.0004
		var side := n.cross(way[mini(i + 1, last)] - way[maxi(i - 1, 0)]).normalized() * w
		var now := [p + n * 0.0015 + side, p + n * 0.0015 - side, n]
		if i > 0:
			_face(st, [was[0], now[0], now[1], was[1]], [was[2], n, n, was[2]])
		was = now
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

## A flat blot with an uneven edge: what has run out on the floor, soot, paint that is off ("ragged": more so).
static func blot(k: PropKit, at: Transform3D, size: Vector2, color: Color, seed_no: int, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var teeth := float(o.get("ragged", 0.03))
	var high := float(o.get("high", 0.002))
	var edge := []
	for i in 28:
		var a := TAU * i / 28.0
		var r := 1.0 + 0.13 * sin(a * 2.0 + seed_no) + 0.1 * sin(a * 3.0 + seed_no * 2.3) + teeth * sin(a * 7.0 + seed_no * 4.1)
		edge.append(Vector3(cos(a) * size.x * 0.5 * r, 0, sin(a) * size.y * 0.5 * r))
	for i in 28:
		var p: Vector3 = edge[i]
		var q: Vector3 = edge[(i + 1) % 28]
		var up := Vector3.UP * high
		_face(st, [up, p * 0.85 + up, q * 0.85 + up, up], [Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP])
		_face(st, [p * 0.85 + up, p, q, q * 0.85 + up], [Vector3.UP, (p.normalized() + Vector3.UP).normalized(), (q.normalized() + Vector3.UP).normalized(), Vector3.UP])
	k._put(st.commit(), at, color, o)

## Something limp through these points: a cord, a wire.
static func cord(k: PropKit, way: Array, r: float, color: Color, o := {}) -> void:
	var last := way.size() - 1
	var was: Vector3 = way[0]
	for i in last:
		for n in range(1, 5):
			var p: Vector3 = (way[i] as Vector3).cubic_interpolate(way[i + 1], way[maxi(i - 1, 0)], way[mini(i + 2, last)], n / 4.0)
			k.rod(was, p, r, color, o)
			k.ball(r, p, color, o)
			was = p
