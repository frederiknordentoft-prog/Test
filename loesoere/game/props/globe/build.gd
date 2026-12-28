extends RefCounted
const BITE := 0.5
const SHOVE := 0.9
const MAT := Defs.Mat.PLASTIC
const SEA := Color(0.08, 0.45, 0.85)
const LAND := Color(0.3, 0.68, 0.2)
const SAND := Color(0.93, 0.75, 0.38)
const ICE := Color(0.97, 0.98, 1.0)
const BRASS := Color(0.86, 0.62, 0.24)
const WOOD := Color(0.36, 0.16, 0.08)
const R := 0.15
const Bits := preload("res://props/plate_stack/build.gd")
const MID := Vector3(0, 0.13, 0)
const TILT := -23.5
static var TURN := Basis(Vector3.BACK, deg_to_rad(TILT)) * Basis(Vector3.UP, deg_to_rad(-42.0))
const BLACK := Color(0.09, 0.08, 0.08)
## East and north, roughly.
const SHORES := {
	"north_america": [[-165, 65], [-125, 72], [-85, 72], [-60, 55], [-68, 44], [-82, 30], [-97, 20], [-84, 9], [-108, 24], [-125, 42], [-140, 58]],
	"greenland": [[-55, 80], [-22, 80], [-25, 70], [-45, 60]],
	"south_america": [[-78, 10], [-60, 9], [-35, -7], [-42, -24], [-60, -38], [-68, -54], [-74, -45], [-71, -18], [-81, -4]],
	"europe_asia": [[-9, 43], [-3, 50], [8, 56], [10, 70], [40, 68], [75, 74], [110, 75], [178, 68], [160, 58], [136, 52], [122, 38], [120, 24], [106, 10], [98, 16], [90, 22], [78, 8], [70, 22], [58, 26], [52, 14], [42, 14], [34, 30], [28, 38], [14, 40]],
	"africa": [[-6, 35], [10, 37], [32, 31], [43, 11], [51, 11], [40, -8], [34, -24], [20, -35], [12, -18], [9, 4], [-8, 5], [-17, 15]],
	"australia": [[114, -22], [131, -12], [142, -11], [153, -27], [146, -39], [130, -32], [115, -34]],
}

## Leaning in its brass arc on a turned foot. Held by the stem, the world at the far end.
static func build(k: PropKit) -> void:
	k.stack(1)
	k.ball(R * 0.8, MID, BLACK)            # seen through the hole
	# a piece is out of it and what is round that is driven in, with cracks from it out over the seas
	var hole := PackedVector2Array([Vector2(-18, 38), Vector2(-8, 46), Vector2(2, 41), Vector2(16, 50), Vector2(28, 33), Vector2(17, 27), Vector2(15, 14), Vector2(0, 19), Vector2(-10, 12), Vector2(-9, 25)])
	var none := PackedVector2Array()
	k.stack(2)
	k.ball(R, MID, SEA, {"rough": 0.55})
	_land(k, none)
	k.wear()
	_sheet(k, SEA, R, func(p: Vector2) -> bool: return not Geometry2D.is_point_in_polygon(p, hole))
	_land(k, hole)
	for c: Array in [[[-9, 45], [-24, 52], [-30, 62], [-52, 66]], [[-9, 14], [-22, 4], [-18, -10], [-34, -22], [-28, -38]], [[27, 34], [42, 40], [54, 30], [70, 34]], [[14, 16], [24, 4], [20, -8]]]:
		var way := []
		for i in c.size() - 1:
			for j in 4:
				way.append(MID + TURN * _on(Vector2(c[i][0], c[i][1]).lerp(Vector2(c[i + 1][0], c[i + 1][1]), j / 4.0), R + 0.0055))
		Bits.crack(k, way, func(p: Vector3) -> Vector3: return p - MID, 0.013, BLACK)
	Bits.bend(k, Bits.dents([[MID + TURN * _on(Vector2(4, 31), R), 0.1, TURN * _on(Vector2(4, 31), -0.03)]]), 0.03)
	k.main()
	var lean := Basis(Vector3.BACK, deg_to_rad(TILT))
	var last := Vector3.INF
	for i in 13:
		var a := deg_to_rad(-180.0 + 15.0 * i)
		var p := MID + lean * Vector3(-sin(a), cos(a), 0) * (R + 0.024)
		if last != Vector3.INF:
			k.rod(last, p, 0.012, BRASS, {"metal": 0.5, "rough": 0.3})
		k.ball(0.012, p, BRASS, {"metal": 0.5, "rough": 0.3})
		last = p
	for s: float in [1.0, -1.0]:
		k.cyl(0.018, 0.05, MID + lean * Vector3(0, s * (R + 0.012), 0), BRASS, {"rot": Vector3(0, 0, TILT), "metal": 0.5, "rough": 0.3})
	# the foot
	k.cyl(0.018, 0.2, Vector3(0, -0.14, 0), WOOD)
	k.ball(0.028, Vector3(0, -0.05, 0), WOOD.lightened(0.1), {"squash": Vector3(1, 0.7, 1)})
	k.cyl(0.05, 0.035, Vector3(0, -0.238, 0), WOOD, {"top": 0.022})
	k.cyl(0.105, 0.028, Vector3(0, -0.266, 0), WOOD, {"top": 0.085, "sides": 24})
	k.ring(0.1, 0.02, Vector3(0, -0.256, 0), BRASS, {"metal": 0.5, "rough": 0.3})
	k.solid_ball(R + 0.02, MID)
	k.solid_cyl(0.03, 0.2, Vector3(0, -0.15, 0))
	k.solid_cyl(0.1, 0.035, Vector3(0, -0.263, 0))
	k.center_of_mass(Vector3(0, 0.05, 0))
	k.grip_a(Vector3(0, -0.16, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## The map, a little proud of the sea, cut along the shores in squares of 5 degrees, but not over `hole`.
static func _land(k: PropKit, hole: PackedVector2Array, only := Rect2(-200, -100, 400, 200), xf := Transform3D(TURN, MID)) -> void:
	var shores: Array[PackedVector2Array] = []
	for s: Array in SHORES.values():
		var line := PackedVector2Array()
		for p: Array in s:
			line.append(Vector2(p[0], p[1]))
		shores.append(line)
	var there := func(p: Vector2) -> bool: return only.has_point(p) and not Geometry2D.is_point_in_polygon(p, hole)
	var on_land := func(p: Vector2) -> bool: return there.call(p) and shores.any(func(s: PackedVector2Array) -> bool: return Geometry2D.is_point_in_polygon(p, s))
	_sheet(k, LAND, R + 0.0025, on_land, xf)
	_sheet(k, SAND, R + 0.0045, func(p: Vector2) -> bool: return on_land.call(p) and (p.x > -25 and p.x < 60 and p.y < 31 and p.y > 14 or p.x > 118 and p.y < -19 and p.y > -31), xf)
	_sheet(k, ICE, R + 0.0045, func(p: Vector2) -> bool: return there.call(p) and (p.y > 80 + 3.0 * sin(p.x * 0.09) or p.y < -72 or on_land.call(p) and p.x > -58 and p.x < -18 and p.y > 58), xf)

static func _sheet(k: PropKit, color: Color, r: float, has: Callable, xf := Transform3D(TURN, MID)) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for la in range(-90, 90, 5):
		for lo in range(-180, 180, 5):
			var c := [Vector2(lo, la), Vector2(lo + 5, la), Vector2(lo + 5, la + 5), Vector2(lo, la + 5)]
			var edge: Array[Vector3] = []
			for i in 4:
				var a: Vector2 = c[i]
				var b: Vector2 = c[(i + 1) % 4]
				if has.call(a):
					edge.append(_on(a, r))
				if has.call(a) != has.call(b):
					var inside := a if has.call(a) else b
					var outside := b if has.call(a) else a
					for j in 5:
						var mid := (inside + outside) * 0.5
						if has.call(mid):
							inside = mid
						else:
							outside = mid
					edge.append(_on(inside, r))
			for i in range(1, edge.size() - 1):
				if (edge[i] - edge[0]).cross(edge[i + 1] - edge[0]).length() > 1e-9:
					var out := [edge[0], edge[i], edge[i + 1], edge[0]]
					Bits._face(st, out, out.map(func(p: Vector3) -> Vector3: return p.normalized()))
	var m := st.commit()
	if m.get_surface_count() > 0:
		k._put(m, xf, color, {"rough": 0.6})

## East and north in degrees; Africa and Europe to +Z.
static func _on(p: Vector2, r: float) -> Vector3:
	return Vector3(0, 0, r).rotated(Vector3.LEFT, deg_to_rad(p.y)).rotated(Vector3.UP, deg_to_rad(p.x))

## A piece of the shell with the map on it: from and to, east and north.
static func _shell(k: PropKit, a: Vector2, b: Vector2) -> void:
	var line := []
	for i in 9:
		var lat := deg_to_rad(lerpf(a.y, b.y, i / 8.0))
		line.append([R * cos(lat), R * sin(lat)])
	Bits.sweep(k, Transform3D.IDENTITY, line, a.x - 90.0, b.x - 90.0, SEA, {"inside": Color(0.72, 0.66, 0.56), "thick": 0.007, "jag": 8.0, "wave": 0.5, "rough": 0.55})
	_land(k, PackedVector2Array(), Rect2(a + Vector2(9, 1), b - a - Vector2(18, 2)), Transform3D.IDENTITY)

static func build_broken(k: PropKit) -> void:
	for p: Array in [[Vector2(-145, 5), Vector2(-45, 85), Vector3(-0.17, 0, -0.08), 10.0, true], [Vector2(-25, -42), Vector2(62, 72), Vector3(0.02, 0, 0.13), -15.0, true], [Vector2(62, -5), Vector2(155, 80), Vector3(0.2, 0, -0.05), 25.0, true],
			[Vector2(-100, -65), Vector2(-25, 14), Vector3(-0.2, 0, 0.13), -20.0, true], [Vector2(100, -60), Vector2(165, 0), Vector3(0.24, 0, 0.16), 15.0, true], [Vector2(170, -50), Vector2(250, 30), Vector3(0.02, 0, -0.14), 0.0, false]]:
		var dir := _on((p[0] + p[1]) * 0.5, 1.0)
		Bits.lump(k, p[2], Basis(Vector3.RIGHT, deg_to_rad(-90.0 if p[4] else 90.0) + (asin(dir.y) if p[4] else -asin(dir.y))) * Basis(Vector3.UP, -atan2(dir.x, dir.z)), _shell.bind(p[0], p[1]))
		(k.root.get_child(-1) as Node3D).rotate_y(deg_to_rad(p[3]))
	Bits.lump(k, Vector3(-0.36, 0, 0.03), Vector3(50, 0, 20), func(s: PropKit) -> void:       # the foot with what is left of its stem
		s.cyl(0.018, 0.09, Vector3(0, 0.06, 0), WOOD)
		s.cyl(0.05, 0.035, Vector3(0, 0.03, 0), WOOD, {"top": 0.022})
		s.cyl(0.105, 0.028, Vector3.ZERO, WOOD, {"top": 0.085, "sides": 24})
		s.ring(0.1, 0.02, Vector3(0, 0.01, 0), BRASS, {"metal": 0.5, "rough": 0.3}))
	Bits.lump(k, Vector3(0.36, 0, 0.02), Vector3(90, -30, 0), func(s: PropKit) -> void:      # the arc
		var way := []
		for i in 7:
			way.append(Vector3(sin(deg_to_rad(25.0 * i)), cos(deg_to_rad(25.0 * i)), 0) * (R + 0.024))
		Bits.cord(s, way, 0.012, BRASS, {"metal": 0.5, "rough": 0.3})
		s.rod(way[0], way[0] * 0.75, 0.018, BRASS, {"metal": 0.5, "rough": 0.3}))
