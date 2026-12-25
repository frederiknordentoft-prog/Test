extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.PLASTIC
const SEA := Color(0.08, 0.45, 0.85)
const LAND := Color(0.3, 0.68, 0.2)
const SAND := Color(0.93, 0.75, 0.38)
const ICE := Color(0.97, 0.98, 1.0)
const BRASS := Color(0.86, 0.62, 0.24)
const WOOD := Color(0.36, 0.16, 0.08)
const R := 0.15
const MID := Vector3(0, 0.1, 0)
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
	k.ball(R, MID, SEA, {"rough": 0.55})
	_land(k, LAND, SAND)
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
	k.cyl(0.018, 0.15, Vector3(0, -0.135, 0), WOOD)
	k.ball(0.028, Vector3(0, -0.072, 0), WOOD.lightened(0.1), {"squash": Vector3(1, 0.7, 1)})
	k.cyl(0.05, 0.035, Vector3(0, -0.21, 0), WOOD, {"top": 0.022})
	k.cyl(0.105, 0.028, Vector3(0, -0.238, 0), WOOD, {"top": 0.085, "sides": 24})
	k.ring(0.1, 0.02, Vector3(0, -0.228, 0), BRASS, {"metal": 0.5, "rough": 0.3})
	k.wear()
	# a piece is out of it, and a crack runs all the way down
	var out := PackedVector2Array([Vector2(-14, 40), Vector2(4, 50), Vector2(24, 34), Vector2(12, 21), Vector2(-4, 26)])
	_sheet(k, BLACK, R + 0.006, func(p: Vector2) -> bool: return Geometry2D.is_point_in_polygon(p, out))
	for c: Array in [[[-14, 40], [-26, 48], [-24, 60], [-44, 66]], [[-4, 26], [-20, 14], [-12, 0], [-28, -14], [-20, -28]], [[24, 34], [42, 36], [50, 24]]]:
		for i in c.size() - 1:
			var a := Vector2(c[i][0], c[i][1])
			var b := Vector2(c[i + 1][0], c[i + 1][1])
			for j in 3:
				k.rod(MID + TURN * _on(a.lerp(b, j / 3.0), R + 0.001), MID + TURN * _on(a.lerp(b, (j + 1) / 3.0), R + 0.001), 0.0065, BLACK, {"rough": 0.7})
	k.solid_ball(R + 0.02, MID)
	k.solid_cyl(0.03, 0.18, Vector3(0, -0.14, 0))
	k.solid_cyl(0.1, 0.035, Vector3(0, -0.235, 0))
	k.center_of_mass(Vector3(0, 0.03, 0))
	k.grip_a(Vector3(0, -0.145, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## The map, a little proud of the sea, cut along the shores in squares of 5 degrees.
static func _land(k: PropKit, green: Color, sand: Color) -> void:
	var shores: Array[PackedVector2Array] = []
	for s: Array in SHORES.values():
		var line := PackedVector2Array()
		for p: Array in s:
			line.append(Vector2(p[0], p[1]))
		shores.append(line)
	var on_land := func(p: Vector2) -> bool: return shores.any(func(s: PackedVector2Array) -> bool: return Geometry2D.is_point_in_polygon(p, s))
	_sheet(k, green, R + 0.0025, on_land)
	_sheet(k, sand, R + 0.0045, func(p: Vector2) -> bool: return on_land.call(p) and (p.x > -25 and p.x < 60 and p.y < 31 and p.y > 14 or p.x > 118 and p.y < -19 and p.y > -31))
	_sheet(k, ICE, R + 0.0045, func(p: Vector2) -> bool: return p.y > 80 + 3.0 * sin(p.x * 0.09) or p.y < -72 or on_land.call(p) and p.x > -58 and p.x < -18 and p.y > 58)

static func _sheet(k: PropKit, color: Color, r: float, has: Callable) -> void:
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
					PropKit._tri(st, edge[0], edge[i], edge[i + 1], edge[0].normalized())
	k._put(st.commit(), Transform3D(TURN, MID), color, {"rough": 0.6})

## East and north in degrees; Africa and Europe to +Z.
static func _on(p: Vector2, r: float) -> Vector3:
	return Vector3(0, 0, r).rotated(Vector3.LEFT, deg_to_rad(p.y)).rotated(Vector3.UP, deg_to_rad(p.x))

static func build_broken(k: PropKit) -> void:
	for i in 8:
		var a := TAU * i / 8.0
		k.piece(Vector3(0.11, 0.09 + 0.02 * (i % 3), 0.012), Vector3(sin(a) * 0.13, 0.03 * (i % 3), cos(a) * 0.13), [SEA, LAND, SEA, SAND, SEA, LAND, SEA, ICE][i], {"rot": Vector3(-55, rad_to_deg(a), 14 * i), "rough": 0.4})
	k.piece(Vector3(0.18, 0.026, 0.18), Vector3(0.02, -0.04, 0.02), WOOD, {"rot": Vector3(14, 30, 0)})
	k.piece(Vector3(0.036, 0.16, 0.036), Vector3(-0.24, 0, 0.02), WOOD, {"rot": Vector3(70, 40, 0)})
	k.piece(Vector3(0.024, 0.2, 0.024), Vector3(0.25, 0, 0), BRASS, {"rot": Vector3(80, 10, 0), "metal": 0.5, "rough": 0.3})
	k.piece(Vector3(0.024, 0.16, 0.024), Vector3(0.12, 0.02, 0.24), BRASS, {"rot": Vector3(80, 70, 0), "metal": 0.5, "rough": 0.3})
