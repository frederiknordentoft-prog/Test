extends RefCounted
const BITE := 0.25
const SHOVE := 0.7
const MAT := Defs.Mat.PLASTIC
const ORANGE := Color(1.0, 0.36, 0.04)
const WHITE := Color(0.97, 0.97, 0.95)
const RUBBER := Color(0.12, 0.12, 0.13)
const H := 0.62
const BANDS := [[0.15, ORANGE], [0.12, WHITE], [0.09, ORANGE], [0.09, WHITE], [0.14, ORANGE]]      ## from the foot up: how high, what colour

## Hollow from below: turned over, or simply put down over him, it takes his head.
static func build(k: PropKit) -> void:
	var y := 0.03
	for s: Array in BANDS:
		var up: float = y + s[0]
		skin(k, [oval(_r(y), _r(y), 2.0, Vector3(0, y - H * 0.5, 0)), oval(_r(up), _r(up), 2.0, Vector3(0, up - H * 0.5, 0))], s[1], {"rough": 0.45})
		y = up
	k.ring(_r(y) + 0.006, 0.02, Vector3(0, y - H * 0.5, 0), ORANGE.darkened(0.15))
	k.cyl(0.024, 0.01, Vector3(0, y - H * 0.5 - 0.008, 0), RUBBER, {"rough": 0.8})
	skin(k, [oval(0.03, 0.03, 2.0, Vector3(0, y - H * 0.5 - 0.01, 0)), oval(0.146, 0.146, 2.0, Vector3(0, -H * 0.5, 0))], ORANGE.darkened(0.45))
	k.ring(0.166, 0.032, Vector3(0, 0.034 - H * 0.5, 0), ORANGE.darkened(0.15))
	var b := -H * 0.5
	skin(k, [oval(0.2, 0.2, 7.0, Vector3(0, b, 0)), oval(0.2, 0.2, 7.0, Vector3(0, b + 0.024, 0)), oval(0.188, 0.188, 7.0, Vector3(0, b + 0.034, 0))], RUBBER)
	skin(k, [oval(0.188, 0.188, 7.0, Vector3(0, b + 0.034, 0)), oval(0.14, 0.14, 2.0, Vector3(0, b + 0.034, 0))], RUBBER.lightened(0.08))
	skin(k, [oval(0.146, 0.146, 2.0, Vector3(0, b, 0)), oval(0.2, 0.2, 7.0, Vector3(0, b, 0))], RUBBER)
	k.wear()
	# torn up from the foot, scraped, and a corner off the rubber
	for t: Array in [[0.045, 0.025, 20.0, 0.1], [0.12, 0.028, -28.0, 0.09], [0.19, 0.02, 24.0, 0.08], [0.255, 0.024, -20.0, 0.07]]:
		k.box(Vector3(0.034 - 0.06 * t[0], t[3], 0.012), Vector3(t[1], t[0] + 0.03 - H * 0.5, _r(t[0] + 0.03) - 0.004), RUBBER.darkened(0.4), {"rot": Vector3(-11, 8, t[2])})
	for t: Array in [[0.36, -50.0, 0.05], [0.16, -62.0, 0.09]]:
		k.box(Vector3(t[2], 0.022, 0.012), Vector3(sin(deg_to_rad(t[1])) * _r(t[0]), t[0] - H * 0.5, cos(deg_to_rad(t[1])) * _r(t[0])), RUBBER.lightened(0.3), {"rot": Vector3(-11, t[1], 20)})
	k.solid_cyl(0.13, 0.26, Vector3(0, -0.15, 0))
	k.solid_cyl(0.065, 0.32, Vector3(0, 0.15, 0))
	k.solid_box(Vector3(0.39, 0.035, 0.39), Vector3(0, b + 0.018, 0))
	k.center_of_mass(Vector3(0, -0.18, 0))
	k.opening(Vector3(0, b, 0), Vector3.DOWN)
	# under the edges of the foot, before its middle: it stands on his hands, high and clear of his face
	k.grip_a(Vector3(-0.19, b - 0.005, 0.13), Vector3(0, 0, -1), Vector3(1, 0.6, 0))
	k.grip_b(Vector3(0.19, b - 0.005, 0.13), Vector3(0, 0, -1), Vector3(-1, 0.6, 0))

static func _r(y: float) -> float:
	return lerpf(0.146, 0.034, (y - 0.03) / 0.59)

static func build_broken(k: PropKit) -> void:
	var f := -H * 0.5
	chunk(k, Vector3(0.16, f, -0.17), Vector3(0, 35, 82), func(o: PropKit) -> void:       # the tip with its ring
		_shell(o, 0.39, 0.62, -180, 180)
		o.ring(_r(0.62) + 0.006, 0.02, Vector3(0, 0.62, 0), ORANGE.darkened(0.15)))
	for p: Array in [[0.03, 0.4, 62.0, Vector3(-0.17, f + 0.03, -0.09), Vector3(-90, 40, 0)], [0.03, 0.3, 58.0, Vector3(0.02, f + 0.03, 0.12), Vector3(-84, -65, 0)],
			[0.1, 0.4, 50.0, Vector3(0.24, f, 0.09), Vector3(82, 20, 0)], [0.19, 0.4, 48.0, Vector3(-0.2, f, 0.2), Vector3(-88, 115, 0)]]:
		chunk(k, p[3], p[4], func(o: PropKit) -> void: _shell(o, p[0], p[1], -p[2], p[2], 9.0))
	for s: float in [1.0, -1.0]:                      # the foot in two, each with half of the hole
		var pts: Array[Vector2] = [Vector2(0.03, 0.2), Vector2(0.165, 0.2), Vector2(0.2, 0.165), Vector2(0.2, -0.165), Vector2(0.165, -0.2), Vector2(-0.02, -0.2), Vector2(0.01, -0.17), Vector2(0.0, -0.146)]
		for i in 7:
			pts.append(Vector2.from_angle(deg_to_rad(-75.0 + 25.0 * i)) * 0.146)
		chunk(k, Vector3(0.2 * s, f, 0.03 * s), Vector3(4, 90 - 90 * s + 14 * s, 0), func(o: PropKit) -> void: plate(o, pts, 0.032, RUBBER.lightened(0.05)))

## Its wall between these heights over the floor and these angles, 7 mm thick.
static func _shell(k: PropKit, low: float, high: float, from: float, to: float, jag := 0.0) -> void:
	var y := 0.03
	for s: Array in BANDS:
		var a := maxf(y, low)
		var b := minf(y + s[0], high)
		y += s[0]
		if b > a:
			var line := PackedVector2Array()
			for i in 5:
				line.append(Vector2(_r(lerpf(a, b, i / 4.0)), lerpf(a, b, i / 4.0)))
			for i in 5:
				line.append(line[4 - i] - Vector2(0.007, 0))
			arc(k, line, from, to, s[1], {"rough": 0.45}, jag)

## A closed line of points round +Y of `turn`: a circle with power 2, a square with round corners from 5 and up.
static func oval(rx: float, rz: float, power: float, at: Vector3, turn := Basis.IDENTITY) -> PackedVector3Array:
	var out := PackedVector3Array()
	for i in 32:
		var c := cos(TAU * i / 32.0)
		var s := sin(TAU * i / 32.0)
		out.append(at + turn * Vector3(rx * signf(c) * pow(absf(c), 2.0 / power), 0, rz * signf(s) * pow(absf(s), 2.0 / power)))
	return out

## A smooth surface through such lines, seen from outside when they go upwards and from inside when they go down.
static func skin(k: PropKit, lines: Array, color: Color, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for l in lines.size() - 1:
		var a: PackedVector3Array = lines[l]
		var b: PackedVector3Array = lines[l + 1]
		for i in a.size():
			var j := (i + 1) % a.size()
			for t: Array in [[a[i], a[j], b[j]], [a[i], b[j], b[i]]]:
				if ((t[1] as Vector3) - t[0]).cross((t[2] as Vector3) - t[0]).length() > 1e-9:
					for p: Vector3 in t:
						st.add_vertex(p)
	st.generate_normals()
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

## For build_broken: a loose piece of any shape. `make` builds it in a kit of its own, wherever it likes; it is turned by `rot` and laid with
## its middle over `at` and its lowest point there.
static func chunk(k: PropKit, at: Vector3, rot: Vector3, make: Callable, scale := Vector3.ONE) -> void:
	var loose := Node3D.new()
	var own := PropKit.new(loose)
	make.call(own)
	own.bake()
	var made := (loose.get_child(0) as MeshInstance3D).mesh as ArrayMesh
	var box := Transform3D(Basis.from_scale(scale), Vector3.ZERO) * made.get_aabb()
	var turn := Basis.from_euler(rot * PI / 180.0)
	var low := INF
	var mesh := ArrayMesh.new()
	for i in made.get_surface_count():
		var st := SurfaceTool.new()
		st.append_from(made, i, Transform3D(Basis.from_scale(scale), -box.get_center()))
		st.commit(mesh)
		mesh.surface_set_material(i, made.surface_get_material(i))
	for p in mesh.get_faces():
		low = minf(low, (turn * p).y)
	loose.free()
	k.piece(box.size, at - Vector3(0, low, 0), Color.WHITE, {"rot": rot})
	var body := k.root.get_child(-1) as RigidBody3D
	body.mass = clampf(box.get_volume() * 250.0, 0.03, 3.0)
	(body.get_node("Mesh") as MeshInstance3D).mesh = mesh

## A closed outline (radius, y) swept round +Y of o.at from one angle to another (degrees, 0 at +Z), its ends torn by `jag` degrees.
static func arc(k: PropKit, outline: PackedVector2Array, from: float, to: float, color: Color, o := {}, jag := 0.0) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var n := maxi(2, ceili((to - from) / 11.0))
	var out := -1.0 if Geometry2D.is_polygon_clockwise(outline) else 1.0
	var spin := func(p: Vector2, t: float) -> Basis:
		return Basis(Vector3.UP, deg_to_rad(lerpf(from + jag * sin(p.y * 97.0 + from), to + jag * sin(p.y * 83.0 + 2.0 + from), t)))
	for i in outline.size():
		var a := outline[i]
		var b := outline[(i + 1) % outline.size()]
		var flat := (b - a).orthogonal().normalized() * out
		for j in n:
			var at: Array[Basis] = [spin.call(a, float(j) / n), spin.call(b, float(j) / n), spin.call(b, (j + 1.0) / n), spin.call(a, (j + 1.0) / n)]
			var p := [at[0] * Vector3(0, a.y, a.x), at[1] * Vector3(0, b.y, b.x), at[2] * Vector3(0, b.y, b.x), at[3] * Vector3(0, a.y, a.x)]
			var m := at.map(func(q: Basis) -> Vector3: return q * Vector3(0, flat.y, flat.x))
			_face(st, [p[0], p[1], p[2]], [m[0], m[1], m[2]])
			_face(st, [p[0], p[2], p[3]], [m[0], m[2], m[3]])
	if to - from < 359.0:
		var tri := Geometry2D.triangulate_polygon(outline)
		for t: float in [0.0, 1.0]:
			for i in range(0, tri.size(), 3):
				var p: Array[Vector3] = []
				for c in 3:
					p.append(spin.call(outline[tri[i + c]], t) * Vector3(0, outline[tri[i + c]].y, outline[tri[i + c]].x))
				var way: Vector3 = spin.call(Vector2.ZERO, t) * Vector3(2.0 * t - 1.0, 0, 0)
				_face(st, p, [way, way, way])
	k._put(st.commit(), o.get("at", Transform3D.IDENTITY), color, o)

static func _face(st: SurfaceTool, p: Array, n: Array) -> void:
	for i: int in ([0, 2, 1] if ((p[1] as Vector3) - p[0]).cross((p[2] as Vector3) - p[0]).dot(n[0]) > 0.0 else [0, 1, 2]):
		st.set_normal(n[i])
		st.add_vertex(p[i])

## A flat plate, `pts` as seen from above (x, z).
static func plate(k: PropKit, pts: Array[Vector2], thick: float, color: Color, y := 0.0) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tri := Geometry2D.triangulate_polygon(PackedVector2Array(pts))
	for s: float in [1.0, -1.0]:
		for i in range(0, tri.size(), 3):
			var p: Array[Vector3] = []
			for j in 3:
				p.append(Vector3(pts[tri[i + j]].x, y + thick * 0.5 * s, pts[tri[i + j]].y))
			PropKit._tri(st, p[0], p[1], p[2], Vector3.UP * s)
	var turn := -1.0 if Geometry2D.is_polygon_clockwise(PackedVector2Array(pts)) else 1.0
	for i in pts.size():
		var a := pts[i]
		var b := pts[(i + 1) % pts.size()]
		var n := (b - a).orthogonal().normalized() * turn
		var up := Vector3.UP * thick * 0.5
		var a3 := Vector3(a.x, y, a.y)
		var b3 := Vector3(b.x, y, b.y)
		PropKit._quad(st, [a3 - up, b3 - up, b3 + up, a3 + up], Vector3(n.x, 0, n.y))
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.5})

## Paint off, a hole or a scorch: a ragged spot lying on whatever surface `where` gives for its (u, v).
static func spot(k: PropKit, where: Callable, mid: Vector2, size: Vector2, turn: float, color: Color, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var at := func(i: int, r: float) -> Vector3:
		i = i % 16
		var far := 1.0 + 0.24 * sin(i * 2.6 + mid.x * 60.0) + 0.16 * sin(i * 4.4 + mid.y * 40.0)
		return where.call(mid + (Vector2.from_angle(TAU * i / 16.0) * size * 0.5 * far * r).rotated(deg_to_rad(turn)))
	for i in 16:
		for r: Array in [[0.0, 0.4], [0.4, 0.75], [0.75, 1.0]]:
			_sides(st, at.call(i, r[0]), at.call(i, r[1]), at.call(i + 1, r[1]))
			if r[0] > 0.0:
				_sides(st, at.call(i, r[0]), at.call(i + 1, r[1]), at.call(i + 1, r[0]))
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

## A crack along `way` over such a surface, `wide` where it begins and nothing where it ends.
static func crack(k: PropKit, where: Callable, way: Array[Vector2], wide: float, color: Color, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in way.size() - 1:
		var side := (way[i + 1] - way[i]).orthogonal().normalized() * wide * 0.5
		for j in 4:
			var p: Array[Vector3] = []
			for c: Array in [[j, 1.0], [j + 1, 1.0], [j + 1, -1.0], [j, -1.0]]:
				var t := float(c[0]) / 4.0
				p.append(where.call(way[i].lerp(way[i + 1], t) + side * float(c[1]) * (1.0 - 0.9 * (i + t) / (way.size() - 1))))
			_sides(st, p[0], p[1], p[2])
			_sides(st, p[0], p[2], p[3])
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

static func _sides(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	var n := (b - a).cross(c - a)
	if n.length() > 1e-9:
		PropKit._tri(st, a, b, c, n.normalized())
		PropKit._tri(st, a, b, c, -n.normalized())
