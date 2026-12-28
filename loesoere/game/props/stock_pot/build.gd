extends RefCounted
const BITE := 1.05
const MAT := Defs.Mat.METAL
const ROUND := true
const BREAKS: Array[StringName] = [&"bent_plate"]
const STEEL := Color(0.78, 0.8, 0.82)
const INSIDE := Color(0.36, 0.38, 0.41)
const COPPER := Color(0.78, 0.4, 0.2)
const GRIP := Color(0.72, 0.1, 0.08)
const SHINE := {"metal": 0.4, "rough": 0.3}
const DULL := {"metal": 0.4, "rough": 0.5}
const R := 0.19
const H := 0.36

## Open at the top and 38 cm wide: it goes down over a head. Worn, the wall is knocked in and one handle hangs.
static func build(k: PropKit) -> void:
	k.cyl(R + 0.013, 0.05, Vector3(0, -H * 0.5 + 0.02, 0), COPPER, {"metal": 0.6, "rough": 0.35, "sides": 28})
	k.cyl(R - 0.014, 0.012, Vector3(0, -H * 0.5 + 0.045, 0), INSIDE.lightened(0.18), {"metal": 0.4, "rough": 0.5, "sides": 28})
	# how many litres
	for i in 3:
		k.box(Vector3(0.08 - 0.025 * (i % 2), 0.018, 0.006), Vector3(0, 0.09 - 0.06 * i, -R + 0.022), STEEL.lightened(0.4), {"rough": 0.74})
	k.stack(1)
	_handle(k, -1.0, Transform3D.IDENTITY)
	k.stack(2)                              # what is only there until the last blow
	_wall(k, func(p: Vector3) -> Vector3: return p)
	_handle(k, 1.0, Transform3D.IDENTITY)
	k.wear()
	_wall(k, _knocked)
	_handle(k, 1.0, Transform3D(Basis(Vector3.RIGHT, 0.75), Vector3(0.0, 0.025, -0.075)))
	k.solid_cyl(R + 0.005, H)
	k.solid_box(Vector3(2.0 * R + 0.18, 0.04, 0.17), Vector3(0, 0.11, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(-0.15, -H * 0.5 - 0.005, 0), Vector3(0, 0, -1), Vector3(0.35, 1, 0))      # under the bottom: at the sides it would hang down over his own head
	k.grip_b(Vector3(0.15, -H * 0.5 - 0.005, 0), Vector3(0, 0, -1), Vector3(-0.35, 1, 0))
	k.part(1, Vector3(0, 0, 0.12))

static func _wall(k: PropKit, bend: Callable) -> void:
	turned(k, [Vector2(R, -H * 0.5 + 0.04), Vector2(R, H * 0.5)], Vector2(0, 360), 0.0, STEEL, {"sub": 12}.merged(SHINE), Vector2.ZERO, bend)
	turned(k, [Vector2(R - 0.012, H * 0.5), Vector2(R - 0.012, -H * 0.5 + 0.04)], Vector2(0, 360), 0.0, INSIDE, {"sub": 12}.merged(DULL), Vector2.ZERO, bend)
	hoop(k, R, 0.013, H * 0.5, Vector2(0, 360), STEEL.lightened(0.3), SHINE, bend)

static func _knocked(p: Vector3) -> Vector3:
	p = press(p, Vector3(0.05, 0.2, R), 0.2, Vector3(-0.015, -0.035, -0.115))
	p = press(p, Vector3(-0.15, -0.03, 0.12), 0.12, Vector3(0.05, 0, -0.04))
	return press(p, Vector3(-0.08, 0.2, -R), 0.17, Vector3(0.0, -0.02, 0.07))

static func _handle(k: PropKit, s: float, hang: Transform3D) -> void:
	for z: float in [0.075, -0.075]:
		k.box(Vector3(0.016, 0.07, 0.05), Vector3(s * (R - 0.01), 0.1, z), STEEL.darkened(0.3), {"rot": Vector3(0, -s * signf(z) * 22, 0), "metal": 0.6, "rough": 0.74})
		k.rod(hang * Vector3(s * (R - 0.02), 0.1, z), hang * Vector3(s * (R + 0.075), 0.115, z * 0.85), 0.013, STEEL, SHINE)
	k.rod(hang * Vector3(s * (R + 0.075), 0.115, 0.075), hang * Vector3(s * (R + 0.075), 0.115, -0.075), 0.02, GRIP, {"rough": 0.6})

static func build_broken(k: PropKit) -> void:
	loose(k, Vector3(0.0, -0.15, -0.02), Vector3(9, 0, -5), func(p: PropKit) -> void:
		p.cyl(R + 0.013, 0.045, Vector3.ZERO, COPPER, {"metal": 0.5, "rough": 0.35, "sides": 28})
		p.cyl(R - 0.014, 0.012, Vector3(0, 0.022, 0), INSIDE.lightened(0.18), {"metal": 0.4, "rough": 0.5, "sides": 28}))
	# the wall in three, each with its bit of the rim
	for c: Array in [[Vector3(-0.23, -0.06, 0.05), Vector3(-62, -80, 0), 118.0, 0.16], [Vector3(0.24, -0.04, -0.07), Vector3(-68, 96, 0), 104.0, 0.2], [Vector3(0.05, -0.07, 0.25), Vector3(-76, 14, 0), 92.0, 0.14]]:
		loose(k, c[0], c[1], func(p: PropKit) -> void:
			var round := Vector2(-c[2], c[2]) * 0.5
			var back := Transform3D(Basis.IDENTITY, Vector3(0, 0, -R * 0.8))
			turned(p, [Vector2(R, -float(c[3]) * 0.9), Vector2(R, float(c[3]) * 0.5)], round, 0.0, STEEL, {"sub": 3, "xf": back, "kept": true}.merged(SHINE), Vector2(0.18, 0.05))
			turned(p, [Vector2(R - 0.008, float(c[3]) * 0.5), Vector2(R - 0.008, -float(c[3]) * 0.9)], round, 0.0, INSIDE, {"sub": 3, "xf": back}.merged(DULL), Vector2(0.05, 0.05))
			hoop(p, R, 0.013, float(c[3]) * 0.5, round * 0.9, STEEL.lightened(0.3), {"xf": back}.merged(SHINE)))
	for s: float in [1.0, -1.0]:
		loose(k, Vector3(s * 0.31, -0.1, 0.17 * s), Vector3(0, 30, 50 * s), func(p: PropKit) -> void:
			for z: float in [0.07, -0.07]:
				p.rod(Vector3(-0.07, 0, z), Vector3(0.02, 0, z * 0.9), 0.013, STEEL, SHINE)
			p.rod(Vector3(0.02, 0, 0.075), Vector3(0.02, 0, -0.075), 0.022, GRIP, {"rough": 0.6}))


# --- forms the kit has not got. The other round things of the kitchen and the shop borrow them.

## For build_broken: one loose piece of any shape. `draw` gets a kit of its own and builds round 0; it falls as the box round that.
static func loose(k: PropKit, at: Vector3, rot: Vector3, draw: Callable) -> void:
	k._n += 1
	var b := RigidBody3D.new()
	b.name = "Piece%d" % k._n
	var own := PropKit.new(b)
	draw.call(own)
	own.bake()
	var seen := (b.get_node("Mesh") as MeshInstance3D).get_aabb()
	own.solid_box(seen.size.max(Vector3.ONE * 0.02), seen.get_center())
	b.mass = clampf(seen.get_volume() * 300.0, 0.03, 3.0)
	b.can_sleep = true
	b.transform = Transform3D(k._e(rot), at)
	k._own(b, k.root)
	for c in b.get_children():
		c.owner = k.root

## What `draw` builds, put somewhere else as a whole.
static func moved(k: PropKit, xf: Transform3D, draw: Callable) -> void:
	var own := PropKit.new(null)
	draw.call(own)
	for l: Dictionary in own._layers.values():
		for key: String in l:
			var m: StandardMaterial3D = l[key]["mat"]
			k._put((l[key]["st"] as SurfaceTool).commit(), xf, m.albedo_color, {"metal": m.metallic, "rough": m.roughness}.merged({"alpha": m.albedo_color.a} if m.transparency else {}).merged({"glow": m.emission_energy_multiplier} if m.emission_enabled else {}))

## Knocked in: what is within `r` of `at` gives way by `push`, most in the middle. `hard` over 1: with a steeper edge.
static func press(p: Vector3, at: Vector3, r: float, push: Vector3, hard := 1.0) -> Vector3:
	return p + push * smoothstep(0.0, 1.0, clampf((1.0 - p.distance_to(at) / r) * hard, 0.0, 1.0))

## The same number between 0 and 1 every time.
static func any(n: float) -> float:
	return fposmod(sin(n * 12.9898 + 4.1) * 43758.5453, 1.0)

## A line of (radius, height) turned round Y from `round.x` to `round.y` degrees (0 is +Z). Seen from outside when the line goes up, from inside when it goes down.
## `ragged`: how much of it is torn off at most, at the ends of the line and at the sides. o: "sub" steps between two points of the line, "xf" where it is put, "kept" the far end of the line is not torn.
static func turned(k: PropKit, line: Array, round: Vector2, thick: float, color: Color, o := {}, ragged := Vector2.ZERO, bend := Callable()) -> void:
	var many := line.size() - 1
	skin(k, func(u: float, v: float) -> Vector3:
		var i := mini(int(u * many), many - 1)
		var q: Vector2 = (line[i] as Vector2).lerp(line[i + 1], u * many - i)
		var a := deg_to_rad(lerpf(round.x, round.y, v))
		var p := Vector3(sin(a) * maxf(q.x, 0.0004), q.y, cos(a) * maxf(q.x, 0.0004))
		return bend.call(p) if bend.is_valid() else p, many * int(o.get("sub", 1)), maxi(3, ceili(absf(round.y - round.x) / 11.0)), thick, color, o, ragged)

## A rim: a ring of `r`, `thin` through, lying at `y`.
static func hoop(k: PropKit, r: float, thin: float, y: float, round: Vector2, color: Color, o := {}, bend := Callable()) -> void:
	skin(k, func(u: float, v: float) -> Vector3:
		var a := deg_to_rad(lerpf(round.x, round.y, u))
		var p := Vector3(sin(a) * r, y, cos(a) * r)
		var out := Vector3(sin(a), 0, cos(a)) * cos(v * TAU) + Vector3.UP * sin(v * TAU)
		return (bend.call(p) if bend.is_valid() else p) + out * thin, maxi(3, ceili(absf(round.y - round.x) / 9.0)), 8, 0.0, color, o)

## An egg of these radii, that can be bent.
static func lump(k: PropKit, radii: Vector3, xf: Transform3D, color: Color, o := {}, bend := Callable()) -> void:
	var half: Array = []
	for i in 17:
		half.append(Vector2(cos((i / 16.0 - 0.5) * PI), sin((i / 16.0 - 0.5) * PI)))
	turned(k, half, Vector2(0, 360), 0.0, color, o, Vector2.ZERO, func(p: Vector3) -> Vector3:
		var q := xf * (p * radii)
		return bend.call(q) if bend.is_valid() else q)

## Smooth skin over the points `where` gives for u and v from 0 to 1. `thick` 0: one-sided, otherwise closed all round. o "flat": every facet by itself.
static func skin(k: PropKit, where: Callable, nu: int, nv: int, thick: float, color: Color, o := {}, ragged := Vector2.ZERO) -> void:
	var closed := ragged.y == 0.0 and (where.call(0.4, 0.0) as Vector3).distance_to(where.call(0.4, 1.0)) < 0.0001
	var p: Array[Vector3] = []
	for i in nu + 1:
		for j in nv + 1:
			var c := j % nv if closed else j
			p.append(where.call(lerpf(ragged.x * any(c), 1.0 - (0.0 if o.has("kept") else ragged.x * any(c + 91)), i / float(nu)), lerpf(ragged.y * any(i + 37), 1.0 - ragged.y * any(i + 143), c / float(nv))))
	var n: Array[Vector3] = []
	for i in nu + 1:
		for j in nv + 1:
			var a := (j - 1 + nv) % nv if closed else maxi(j - 1, 0)
			var b := (j + 1) % nv if closed else mini(j + 1, nv)
			n.append((p[i * (nv + 1) + b] - p[i * (nv + 1) + a]).cross(p[mini(i + 1, nu) * (nv + 1) + j] - p[maxi(i - 1, 0) * (nv + 1) + j]).normalized())
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var under: Array[Vector3] = []
	for i in p.size():
		under.append(p[i] - n[i] * thick)
	for i in nu:
		for j in nv:
			var q := [i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j]
			var s: float = -1.0 if thick < 0.0 else 1.0
			face(st, q.map(func(x: int) -> Vector3: return p[x]), q.map(func(x: int) -> Vector3: return n[x] * s), o.has("flat"))
			if thick != 0.0:
				face(st, q.map(func(x: int) -> Vector3: return under[x]), q.map(func(x: int) -> Vector3: return n[x] * -s), o.has("flat"))
	if thick != 0.0:
		var edge: Array = []                # pairs along it, and a point further in
		for i in nu:
			if not closed:
				edge.append([i * (nv + 1), (i + 1) * (nv + 1), 1])
				edge.append([i * (nv + 1) + nv, (i + 1) * (nv + 1) + nv, -1])
		for j in nv:
			edge.append([j, j + 1, nv + 1])
			edge.append([nu * (nv + 1) + j, nu * (nv + 1) + j + 1, -nv - 1])
		for e: Array in edge:
			var out := (p[e[0]] - p[int(e[0]) + int(e[2])]).normalized()
			face(st, [p[e[0]], p[e[1]], under[e[1]], under[e[0]]], [out, out, out, out], false)
	k._put(st.commit(), o.get("xf", Transform3D.IDENTITY), color, o)

## A flat piece of any outline, `thick` along Z. `bend` gets every point of it afterwards; `band` then is how high the strips are it is cut into to follow.
static func plate(k: PropKit, outline: PackedVector2Array, thick: float, color: Color, o := {}, bend := Callable(), band := 0.0) -> void:
	var parts: Array[PackedVector2Array] = [outline]
	if band > 0.0:
		parts = []
		var y := -4.0 * ceilf(1.0 / band) * band
		while y < 4.0:
			parts.append_array(Geometry2D.intersect_polygons(outline, PackedVector2Array([Vector2(-9, y), Vector2(9, y), Vector2(9, y + band), Vector2(-9, y + band)])))
			y += band
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var put := func(q: Vector2, z: float) -> Vector3:
		var p := Vector3(q.x, q.y, z * thick * 0.5)
		return bend.call(p) if bend.is_valid() else p
	for part in parts:
		var t := Geometry2D.triangulate_polygon(part)
		for i in range(0, t.size(), 3):
			for z: float in [1.0, -1.0]:
				var at := [t[i], t[i + 1], t[i + 2]].map(func(x: int) -> Vector3: return put.call(part[x], z))
				var out: Vector3 = (at[1] - at[0]).cross(at[2] - at[0]).normalized()
				var mid := (part[t[i]] + part[t[i + 1]] + part[t[i + 2]]) / 3.0
				out *= signf(out.dot(put.call(mid, z) - put.call(mid, z * 0.2 if thick > 0.0 else 0.0)) + 0.000001) if thick > 0.0 else z
				face(st, at, [out, out, out], false)
		if thick > 0.0 and not o.has("alpha"):
			for i in part.size():
				var a := part[i]
				var b := part[(i + 1) % part.size()]
				var out := Vector3(b.y - a.y, a.x - b.x, 0) * (1.0 if Geometry2D.is_polygon_clockwise(part) == false else -1.0)
				var at := [put.call(a, 1.0), put.call(b, 1.0), put.call(b, -1.0), put.call(a, -1.0)]
				var n: Vector3 = (at[1] - at[0]).cross(at[3] - at[0]).normalized()
				if n != Vector3.ZERO:
					n *= signf(n.dot((put.call(a + Vector2(out.x, out.y) * 0.01, 0.0) as Vector3) - put.call(a, 0.0)) + 0.000001)
					face(st, at, [n, n, n, n], false)
	k._put(st.commit(), o.get("xf", Transform3D.IDENTITY), color, o)

## Something spilt: a splash that lies flat at y 0, with a thin body.
static func puddle(k: PropKit, r: Vector2, color: Color, seed_no: float, o := {}) -> void:
	plate(k, blot(r, 44, 0.2, seed_no), 0.005, color, {"rough": 0.08, "xf": Transform3D(Basis(Vector3.RIGHT, -PI * 0.5), Vector3.ZERO)}.merged(o, true))

## An outline round 0: few corners make a shard, many a splash.
static func blot(r: Vector2, corners: int, rough: float, seed_no: float) -> PackedVector2Array:
	var out := PackedVector2Array()
	for i in corners:
		var a := TAU * i / corners
		var far := 1.0 + rough * (any(i + seed_no) * 2.0 - 1.0 if corners < 12 else (sin(a * 3.0 + seed_no) + sin(a * 5.0 + seed_no * 2.3)) * 0.6)
		out.append(Vector2(cos(a) * r.x, sin(a) * r.y) * far)
	return out

## A triangle or a square, turned so that it is seen from where its normals point.
static func face(st: SurfaceTool, at: Array, n: Array, flat: bool) -> void:
	for t: Array in ([[0, 1, 2]] if at.size() == 3 else [[0, 1, 2], [0, 2, 3]]):
		var real := (at[t[1]] - at[t[0]] as Vector3).cross(at[t[2]] - at[t[0]])
		if real.length_squared() < 1e-16:
			continue
		var back: bool = real.dot(n[t[0]] + n[t[1]] + n[t[2]]) > 0.0
		for x: int in ([t[0], t[2], t[1]] if back else t):
			st.set_normal((real.normalized() * (1.0 if back else -1.0)) if flat else n[x])
			st.add_vertex(at[x])
