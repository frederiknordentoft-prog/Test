extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"stand_mixer_bowl"]
const BOWL := preload("res://props/stand_mixer_bowl/build.gd")
const RED := Color(0.78, 0.09, 0.08)
const STEEL := Color(0.82, 0.83, 0.85)
const DARK := Color(0.1, 0.1, 0.11)
const PLUG := Color(0.93, 0.93, 0.9)
const WALL := -0.13                    ## the face of the wall it stands against
const SHELF := Color(0.5, 0.52, 0.56)
const O := {"rough": 0.3}
const UP := Vector3(0, 0.64, 0.77)     ## the way the thumbs point: so it stands upright when he has it before him
const ALONG := Transform3D(Vector3(0, -1, 0), Vector3(1, 0, 0), Vector3(0, 0, 1), Vector3(-0.15, 0.115, 0))    ## its head, as something turned

## Seen from the side: the column at -X, the head out over the bowl to +X.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.cyl(0.115, 0.036, Vector3(0.08, -0.17, 0), RED, {"rough": 0.3})
	k.box(Vector3(0.24, 0.036, 0.15), Vector3(-0.05, -0.17, 0), RED, {"bevel": 0.012, "rough": 0.32})
	k.cyl(0.085, 0.036, Vector3(-0.13, -0.17, 0), RED, {"rough": 0.3})
	k.cyl(0.078, 0.08, Vector3(-0.13, -0.115, 0), RED, {"top": 0.055, "rough": 0.3})
	k.box(Vector3(0.1, 0.2, 0.1), Vector3(-0.13, -0.01, 0), RED, {"bevel": 0.03, "rough": 0.32, "rot": Vector3(0, 0, -4)})
	# the head
	k.ball(0.066, Vector3(-0.15, 0.115, 0), RED, {"rough": 0.3})
	k.rod(Vector3(-0.15, 0.115, 0), Vector3(0.13, 0.115, 0), 0.066, RED, {"top": 0.072, "rough": 0.3})
	k.ball(0.072, Vector3(0.13, 0.115, 0), RED, {"rough": 0.3})
	k.rod(Vector3(0.105, 0.115, 0), Vector3(0.14, 0.115, 0), 0.079, STEEL, {"metal": 0.5, "rough": 0.3})
	k.cyl(0.03, 0.03, Vector3(0.2, 0.115, 0), STEEL, {"rot": Vector3(0, 0, 90), "metal": 0.5, "rough": 0.3})
	k.box(Vector3(0.2, 0.022, 0.02), Vector3(-0.03, 0.115, 0.067), STEEL, {"metal": 0.5, "rough": 0.32})
	k.ball(0.02, Vector3(-0.13, 0.09, 0.066), DARK)
	k.box(Vector3(0.05, 0.02, 0.05), Vector3(-0.1, 0.183, 0), DARK, {"bevel": 0.006, "rough": 0.8})
	# what turns, and the bowl of dough it turns in
	k.cyl(0.028, 0.03, Vector3(0.08, 0.04, 0), STEEL, {"metal": 0.5, "rough": 0.3})
	k.cyl(0.012, 0.06, Vector3(0.08, 0.01, 0), STEEL)
	BOWL.bowl(k, Vector3(0.08, -0.08, 0))
	BOWL.dough(k, Vector3(0.08, -0.08, 0))
	k.wear()
	# paint knocked off the head, and the crack goes on down its side; batter over all of it
	var head := lathe(ALONG, [Vector2(0.068, 0.0), Vector2(0.0735, 0.28)])
	sheet(k, blob(0.052, 0.4, 5, Vector2(0.07, 0.15)), head, SHELF.darkened(0.35))
	sheet(k, blob(0.03, 0.4, 8, Vector2(0.075, 0.155)), lathe(ALONG, [Vector2(0.069, 0.0), Vector2(0.0745, 0.28)]), DARK)
	for c: Array in [[Vector2(0.07, 0.16), Vector2(-0.035, 0.235)], [Vector2(0.07, 0.14), Vector2(-0.05, 0.08)], [Vector2(0.08, 0.17), Vector2(0.17, 0.2)], [Vector2(0.075, 0.13), Vector2(0.14, 0.05)]]:
		crack(k, head, c, 0.005, DARK)
	sheet(k, blob(0.05, 0.35, 3, Vector2(0.055, 0.255), Vector2(0.8, 1.0)), lathe(ALONG, [Vector2(0.073, 0.0), Vector2(0.0835, 0.28)]), BOWL.DOUGH)
	for d: Array in [[Vector3(0.12, -0.09, 0.105), 0.035, Vector3(0.7, 1.7, 0.45)], [Vector3(0.07, -0.07, 0.112), 0.024, Vector3(0.7, 1.7, 0.45)], [Vector3(0.12, -0.153, 0.1), 0.05, Vector3(1.2, 0.2, 0.7)], [Vector3(-0.06, -0.151, 0.055), 0.03, Vector3(1.2, 0.25, 0.9)], [Vector3(-0.115, 0.04, 0.052), 0.022, Vector3(1.0, 1.5, 0.5)]]:
		k.ball(d[1], d[0], BOWL.DOUGH, {"squash": d[2]})
	k.mount()
	# the steel shelf it stands on
	k.box(Vector3(0.52, 0.026, 0.3), Vector3(0, -0.202, WALL + 0.15), SHELF, {"rough": 0.5})
	k.box(Vector3(0.52, 0.07, 0.02), Vector3(0, -0.175, WALL + 0.01), SHELF.lightened(0.25), {"rough": 0.5})
	k.box(Vector3(0.52, 0.045, 0.014), Vector3(0, -0.205, WALL + 0.3), SHELF.lightened(0.25), {"rough": 0.5})
	for x: float in [0.18, -0.18]:
		k.box(Vector3(0.03, 0.22, 0.026), Vector3(x, -0.32, WALL + 0.013), DARK, {"rough": 0.8})
		k.rod(Vector3(x, -0.42, WALL + 0.02), Vector3(x, -0.22, WALL + 0.24), 0.013, DARK)
	k.box(Vector3(0.1, 0.14, 0.016), Vector3(-0.32, -0.02, WALL + 0.008), PLUG, {"rough": 0.8})
	k.box(Vector3(0.06, 0.06, 0.04), Vector3(-0.32, 0.01, WALL + 0.03), DARK, {"rough": 0.8})
	k.rod(Vector3(-0.32, 0.0, WALL + 0.045), Vector3(-0.31, -0.13, WALL + 0.05), 0.011, DARK)
	k.rod(Vector3(-0.31, -0.13, WALL + 0.05), Vector3(-0.25, -0.17, -0.07), 0.011, DARK)
	k.rod(Vector3(-0.25, -0.17, -0.07), Vector3(-0.19, -0.14, 0), 0.011, DARK)
	k.solid_box(Vector3(0.36, 0.14, 0.14), Vector3(0, 0.115, 0))
	k.solid_box(Vector3(0.12, 0.2, 0.12), Vector3(-0.13, -0.05, 0))
	k.solid_cyl(0.12, 0.17, Vector3(0.08, -0.1, 0))
	k.solid_box(Vector3(0.22, 0.04, 0.16), Vector3(-0.1, -0.17, 0))
	k.grip_a(Vector3(-0.185, -0.04, 0), UP, Vector3(1, 0, 0))
	k.grip_b(Vector3(0.19, -0.04, 0), UP, Vector3(-1, 0, 0))
	k.part(1, Vector3(0.08, -0.08, 0))

static func build_broken(k: PropKit) -> void:
	# the head in two, the column, the foot, the whisk and what was in the bowl; the bowl itself is what he is left with
	chunk(k, Vector3(0.2, 0.14, 0.14), Vector3(0.15, -0.05, -0.12), Vector3(0, 24, 0), func(c: PropKit) -> void:
		c.rod(Vector3(-0.06, 0, 0), Vector3(0.04, 0, 0), 0.069, RED, {"top": 0.072, "rough": 0.3})
		c.ball(0.072, Vector3(0.04, 0, 0), RED, O)
		c.rod(Vector3(0.015, 0, 0), Vector3(0.05, 0, 0), 0.079, STEEL, {"metal": 0.5, "rough": 0.3})
		c.cyl(0.03, 0.03, Vector3(0.11, 0, 0), STEEL, {"rot": Vector3(0, 0, 90), "metal": 0.5, "rough": 0.3})
		c.rod(Vector3(-0.0605, 0, 0), Vector3(-0.05, 0, 0), 0.06, DARK)
		splinters(c, Vector3(-0.055, 0, 0), Vector3.LEFT, 0.06, RED, 3, 0.45))
	chunk(k, Vector3(0.2, 0.13, 0.13), Vector3(-0.14, -0.06, -0.14), Vector3(0, -32, 0), func(c: PropKit) -> void:
		c.ball(0.066, Vector3(-0.05, 0, 0), RED, O)
		c.rod(Vector3(-0.05, 0, 0), Vector3(0.06, 0, 0), 0.066, RED, {"top": 0.069, "rough": 0.3})
		c.rod(Vector3(0.05, 0, 0), Vector3(0.0605, 0, 0), 0.06, DARK)
		c.box(Vector3(0.05, 0.02, 0.05), Vector3(0, 0.067, 0), DARK, {"bevel": 0.006})
		c.box(Vector3(0.09, 0.022, 0.02), Vector3(0.01, 0, 0.066), STEEL, {"metal": 0.5, "rough": 0.32})
		splinters(c, Vector3(0.055, 0, 0), Vector3.RIGHT, 0.06, RED, 5, 0.45))
	chunk(k, Vector3(0.26, 0.1, 0.12), Vector3(-0.27, -0.09, 0.05), Vector3(0, 68, 0), func(c: PropKit) -> void:
		c.rod(Vector3(-0.12, 0, 0), Vector3(-0.05, 0, 0), 0.078, RED, {"top": 0.055, "rough": 0.3})
		c.box(Vector3(0.19, 0.1, 0.1), Vector3(0.03, 0, 0), RED, {"bevel": 0.03, "rough": 0.32}))
	chunk(k, Vector3(0.4, 0.036, 0.2), Vector3(0.0, -0.14, 0.06), Vector3(0, -8, 0), func(c: PropKit) -> void:
		c.cyl(0.115, 0.036, Vector3(0.1, 0, 0), RED, O)
		c.box(Vector3(0.24, 0.036, 0.15), Vector3(-0.03, 0, 0), RED, {"bevel": 0.012, "rough": 0.32})
		c.cyl(0.085, 0.036, Vector3(-0.11, 0, 0), RED, O)
		crack(c, lathe(Transform3D(Basis.IDENTITY, Vector3(0, 0.017, 0)), []), [Vector2(-0.02, -0.075), Vector2(0.03, 0.08)], 0.005, DARK))
	chunk(k, Vector3(0.22, 0.09, 0.09), Vector3(0.02, -0.08, 0.24), Vector3(0, 20, 0), func(c: PropKit) -> void:
		c.rod(Vector3(-0.11, 0, 0), Vector3(-0.03, 0, 0), 0.012, STEEL, {"metal": 0.4, "rough": 0.3})
		c.ball(0.02, Vector3(-0.03, 0, 0), STEEL, {"metal": 0.4, "rough": 0.3})
		for i in 4:
			var out := Vector3.UP.rotated(Vector3.RIGHT, PI * i / 4.0) * 0.047
			for j in 10:
				var a := PI * j / 10.0
				var b := PI * (j + 1) / 10.0
				c.rod(Vector3(-0.03 + 0.07 * (1.0 - cos(a)), 0, 0) + out * sin(a), Vector3(-0.03 + 0.07 * (1.0 - cos(b)), 0, 0) + out * sin(b), 0.0055, STEEL.lightened(0.3), {"metal": 0.2, "rough": 0.3}))
	chunk(k, Vector3(0.14, 0.05, 0.12), Vector3(0.24, -0.11, 0.2), Vector3.ZERO, func(c: PropKit) -> void:
		for i in 6:
			c.ball(0.05 - 0.004 * i, Vector3(sin(i * 2.1) * 0.012 * i, 0.004 * (i % 3), cos(i * 2.1) * 0.012 * i), BOWL.DOUGH, {"squash": Vector3(1.1, 0.5, 1)}))
	chunk(k, Vector3(0.05, 0.05, 0.05), Vector3(-0.13, -0.12, 0.25), Vector3(0, 30, 0), func(c: PropKit) -> void:
		c.box(Vector3(0.045, 0.04, 0.05), Vector3.ZERO, DARK, {"bevel": 0.008})
		for x: float in [0.012, -0.012]:
			c.rod(Vector3(x, 0, 0.02), Vector3(x, 0, 0.06), 0.006, STEEL))


# --- What is worn and what is broken is made of this, in more things than this one (preloaded as Bits). ---------------
# A surface is a Callable: metres across and metres down it (Vector2) -> the place (Vector3), seen from outside.

## A loose piece with a body of its own, which falls as a box of `size`: `make` builds it with all that the kit can do.
static func chunk(k: PropKit, size: Vector3, at: Vector3, rot: Vector3, make: Callable) -> void:
	k._n += 1
	var b := RigidBody3D.new()
	b.name = "Piece%d" % k._n
	b.mass = maxf(size.x * size.y * size.z * 400.0, 0.03)
	b.transform = Transform3D(k._e(rot), at)
	b.can_sleep = true
	k._own(b, k.root)
	var c := PropKit.new(b)
	make.call(c)
	c.solid_box(size.max(Vector3.ONE * 0.02))
	c.bake()
	for n in b.get_children():
		n.owner = k.root

## What a line of (from the axis, up) makes when it is turned round Y; metres across count from +Z towards +X where it is
## widest, towards -X if the line runs upwards. No line: flat, across is X and down is Z.
static func lathe(xf: Transform3D, line: Array) -> Callable:
	if line.is_empty():
		return func(p: Vector2) -> Vector3: return xf * Vector3(p.x, 0, p.y)
	var wide := 0.001
	for l: Vector2 in line:
		wide = maxf(wide, l.x)
	if (line[0] as Vector2).y < (line[-1] as Vector2).y:
		wide = -wide
	return func(p: Vector2) -> Vector3:
		var at: Vector2 = line[0]
		var left := p.y
		for i in line.size() - 1:
			var step: Vector2 = line[i + 1] - line[i]
			at = (line[i] as Vector2) + step * (left / step.length())
			if left <= step.length():
				break
			left -= step.length()
		var a := p.x / wide
		return xf * Vector3(sin(a) * at.x, at.y, cos(a) * at.x)

## A figure laid on a surface. "under": a colour for the other side too.
static func sheet(k: PropKit, edge: PackedVector2Array, on: Callable, color: Color, o := {}, step := 0.03) -> void:
	var box := Rect2(edge[0], Vector2.ZERO)
	for p in edge:
		box = box.expand(p)
	var sides := [SurfaceTool.new(), SurfaceTool.new()]
	var any := false
	for s: SurfaceTool in sides:
		s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in ceili(box.size.x / step):
		for j in ceili(box.size.y / step):
			var c := box.position + Vector2(i, j) * step
			for poly in Geometry2D.intersect_polygons(edge, PackedVector2Array([c, c + Vector2(step, 0), c + Vector2(step, step), c + Vector2(0, step)])):
				var tris := Geometry2D.triangulate_polygon(poly)
				for t in range(0, tris.size(), 3):
					var at: Array[Vector3] = []
					var n: Array[Vector3] = []
					for m in 3:
						var p := poly[tris[t + m]]
						at.append(on.call(p))
						n.append(((on.call(p + Vector2(0, 0.002)) as Vector3) - on.call(p - Vector2(0, 0.002))).cross((on.call(p + Vector2(0.002, 0)) as Vector3) - on.call(p - Vector2(0.002, 0))).normalized())
					if (at[1] - at[0]).cross(at[2] - at[0]).length() < 1e-9:
						continue
					any = true
					var turned_over := (at[1] - at[0]).cross(at[2] - at[0]).dot(n[0] + n[1] + n[2]) > 0.0
					for side in 2:
						for m: int in ([0, 2, 1] if turned_over == (side == 0) else [0, 1, 2]):
							var s := sides[side] as SurfaceTool
							s.set_normal(n[m] * (1.0 if side == 0 else -1.0))
							s.add_vertex(at[m] - n[m] * 0.002 * side)
	if any:
		k._put((sides[0] as SurfaceTool).commit(), Transform3D.IDENTITY, color, o)
		if o.has("under"):
			k._put((sides[1] as SurfaceTool).commit(), Transform3D.IDENTITY, o["under"], o)

## A crack through these places on a surface, jagged, and thin towards its ends.
static func crack(k: PropKit, on: Callable, line: Array, r: float, color: Color) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(line)
	var at: Array[Vector2] = [line[0]]
	for i in line.size() - 1:
		var a: Vector2 = line[i]
		var b: Vector2 = line[i + 1]
		var n := maxi(roundi(a.distance_to(b) / 0.022), 2)
		for j in range(1, n + 1):
			at.append(a.lerp(b, j / float(n)) + ((b - a).orthogonal().normalized() * rng.randf_range(0.004, 0.01) * (1.0 if j % 2 else -1.0) if j < n else Vector2.ZERO))
	var last := at.size() - 1.0
	for i in at.size() - 1:
		k.rod(on.call(at[i]), on.call(at[i + 1]), r * lerpf(1.0, 0.3, absf(2.0 * i / last - 1.0)), color, {"top": r * lerpf(1.0, 0.3, absf(2.0 * (i + 1) / last - 1.0)), "rough": 0.9})

## Something spilt, burnt or knocked off: round about round.
static func blob(r: float, uneven: float, seed_no: int, at := Vector2.ZERO, squash := Vector2.ONE) -> PackedVector2Array:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	var out := PackedVector2Array()
	var far := []
	for i in 9:
		far.append(r * (1.0 + rng.randf_range(-uneven, uneven)))
	for i in 27:
		var u := i / 3.0
		var here := lerpf(far[int(u) % 9], far[(int(u) + 1) % 9], smoothstep(0.0, 1.0, u - int(u)))
		out.append(at + Vector2.RIGHT.rotated(TAU * i / 27.0) * here * squash)
	return out

## The same figure with torn edges.
static func torn_edge(edge: PackedVector2Array, by: float, seed_no: int, step := 0.03) -> PackedVector2Array:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	var out := PackedVector2Array()
	for i in edge.size():
		var a := edge[i]
		var b := edge[(i + 1) % edge.size()]
		var n := maxi(roundi(a.distance_to(b) / step), 1)
		for j in n:
			out.append(a.lerp(b, j / float(n)) + (b - a).orthogonal().normalized() * rng.randf_range(-by, by) * (1.0 if j > 0 else 0.0))
	return out

## A slice of a round thing, or with r0 a part of a flat ring.
static func pie(r: float, from: float, to: float, r0 := 0.0) -> PackedVector2Array:
	var out := PackedVector2Array([Vector2.ZERO]) if r0 <= 0.0 else PackedVector2Array()
	var n := maxi(ceili((to - from) / TAU * 40.0), 2)
	for i in n + 1:
		out.append(Vector2(sin(lerpf(from, to, i / float(n))), cos(lerpf(from, to, i / float(n)))) * r)
	for i in n + 1 if r0 > 0.0 else 0:
		out.append(Vector2(sin(lerpf(to, from, i / float(n))), cos(lerpf(to, from, i / float(n)))) * r0)
	return out

## A plate of this shape (X, Z) from y0 up to y1.
static func slab(k: PropKit, edge: PackedVector2Array, y0: float, y1: float, color: Color, o := {}, xf := Transform3D.IDENTITY) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tris := Geometry2D.triangulate_polygon(edge)
	for t in range(0, tris.size(), 3):
		for s: Array in [[y1, Vector3.UP], [y0, Vector3.DOWN]]:
			var p: Array[Vector3] = []
			for m in 3:
				p.append(Vector3(edge[tris[t + m]].x, s[0], edge[tris[t + m]].y))
			PropKit._tri(st, p[0], p[1], p[2], s[1])
	var way := 1.0 if Geometry2D.is_polygon_clockwise(edge) else -1.0
	for i in edge.size():
		var a := edge[i]
		var b := edge[(i + 1) % edge.size()]
		var out := (b - a).orthogonal().normalized() * way
		PropKit._quad(st, [Vector3(a.x, y0, a.y), Vector3(b.x, y0, b.y), Vector3(b.x, y1, b.y), Vector3(a.x, y1, a.y)], Vector3(out.x, 0, out.y))
	k._put(st.commit(), xf, color, o)

## Part of something turned, from one angle to another: `cut` is what one sees where it is sawn through, (from the axis, up).
static func turned(k: PropKit, cut: PackedVector2Array, from: float, to: float, color: Color, o := {}, xf := Transform3D.IDENTITY) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var way := 1.0 if Geometry2D.is_polygon_clockwise(cut) else -1.0
	var n := maxi(ceili((to - from) / TAU * 40.0), 2)
	for i in cut.size():
		var a := cut[i]
		var b := cut[(i + 1) % cut.size()]
		if a.x < 0.001 and b.x < 0.001:
			continue
		var out := (b - a).orthogonal().normalized() * way
		for j in n:
			var p := Basis(Vector3.UP, lerpf(from, to, j / float(n)))
			var q := Basis(Vector3.UP, lerpf(from, to, (j + 1.0) / n))
			var c := [[p, a], [q, a], [q, b], [p, b]]
			var at := c.map(func(v: Array) -> Vector3: return (v[0] as Basis) * Vector3(0, v[1].y, v[1].x))
			for t: Array in [[0, 1, 2], [0, 2, 3]]:
				var over: bool = ((at[t[1]] as Vector3) - at[t[0]]).cross((at[t[2]] as Vector3) - at[t[0]]).dot(p * Vector3(0, out.y, out.x)) > 0.0
				for m: int in ([t[0], t[2], t[1]] if over else t):
					st.set_normal((c[m][0] as Basis) * Vector3(0, out.y, out.x))
					st.add_vertex(at[m])
	if to - from < TAU - 0.01:
		var tris := Geometry2D.triangulate_polygon(cut)
		for e: Array in [[from, -1.0], [to, 1.0]]:
			var b := Basis(Vector3.UP, e[0])
			for t in range(0, tris.size(), 3):
				PropKit._tri(st, b * Vector3(0, cut[tris[t]].y, cut[tris[t]].x), b * Vector3(0, cut[tris[t + 1]].y, cut[tris[t + 1]].x), b * Vector3(0, cut[tris[t + 2]].y, cut[tris[t + 2]].x), b.x * float(e[1]))
	k._put(st.commit(), xf, color, o)

## The end of something round that broke off, r thick, `way` out of it.
static func splinters(k: PropKit, at: Vector3, way: Vector3, r: float, color: Color, seed_no: int, far := 1.0) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	var side := way.cross(Vector3.UP if absf(way.y) < 0.9 else Vector3.RIGHT).normalized()
	for i in 7:
		var out := side.rotated(way, TAU * i / 7.0) * r * 0.66
		k.rod(at + out - way * r * 0.2, at + out * 1.2 + way * r * far * rng.randf_range(0.3, 1.1), r * 0.36, color, {"top": 0.001, "rough": 0.8})

## A bit of cloth as it falls: `edge` in folds as high as `high`.
static func rag(k: PropKit, edge: PackedVector2Array, at: Vector3, rot: Vector3, color: Color, under: Color, high: float, seed_no: int, more := Callable()) -> void:
	var box := Rect2(edge[0], Vector2.ZERO)
	for p in edge:
		box = box.expand(p)
	var on := folds(high, seed_no)
	chunk(k, Vector3(box.size.x, high, box.size.y) * 0.8, at, rot, func(c: PropKit) -> void:
		sheet(c, edge, on, color, {"rough": 1.0, "under": under})
		if more.is_valid():
			more.call(c, on))

static func folds(high: float, seed_no: int) -> Callable:
	return func(p: Vector2) -> Vector3:
		return Vector3(p.x, high * 0.5 * (sin(p.x * 23.0 + p.y * 9.0 + seed_no * 1.7) * 0.6 + sin(p.y * 19.0 - p.x * 6.0 + seed_no * 2.9) * 0.4), p.y)
