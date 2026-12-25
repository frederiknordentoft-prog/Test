extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.CERAMIC
const BREAKS: Array[StringName] = [&"floor_vase_neck"]
const WHITE := Color(0.95, 0.96, 0.98)
const COBALT := Color(0.06, 0.16, 0.68)
const INSIDE := Color(0.07, 0.07, 0.09)
## radius, height, and the colour of the band up to the next
const BELLY := [[0.0, -0.39, 1], [0.115, -0.39, 1], [0.115, -0.36, 1], [0.098, -0.33, 0], [0.128, -0.24, 0], [0.165, -0.12, 0], [0.188, 0.0, 0], [0.19, 0.08, 0], [0.172, 0.15, 0], [0.135, 0.205, 1], [0.098, 0.24, 0], [0.075, 0.27, 0]]
const NECK := [[0.075, 0.27, 0], [0.062, 0.305, 1], [0.062, 0.325, 0], [0.066, 0.355, 0], [0.09, 0.385, 1], [0.118, 0.398, 1], [0.118, 0.408, 1], [0.1, 0.408, 2], [0.052, 0.35, 2], [0.0, 0.34, 2]]

static func build(k: PropKit) -> void:
	turn(k, BELLY, 0.0)
	turn(k, NECK, 0.0)
	# leaves hanging over the shoulder, flowers round the belly, blades up from the foot
	for i in 10:
		var a := TAU * i / 10.0
		petal(k, a, 0.163, 0.148, Vector3(0.028, 0.055, 0.012), -46.0)
		petal(k, a, 0.127, -0.265, Vector3(0.022, 0.075, 0.012), 18.0)
	for i in 6:
		var a := TAU * i / 6.0
		for j in 6:
			var b := TAU * j / 6.0
			petal(k, a + sin(b) * 0.046 / 0.184, 0.18, 0.0 + cos(b) * 0.046, Vector3(0.024, 0.024, 0.014), 0.0)
		petal(k, a, 0.182, 0.0, Vector3(0.018, 0.018, 0.018), 0.0, Color(0.9, 0.3, 0.2))
	k.solid_cyl(0.18, 0.34, Vector3(0, 0.02, 0))
	k.solid_cyl(0.12, 0.26, Vector3(0, -0.26, 0))
	k.solid_cyl(0.1, 0.21, Vector3(0, 0.3, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(-0.142, -0.2, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.142, -0.2, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, 0.27, 0))

## Something flat on the side of it, `a` round and leaning `lean` degrees.
static func petal(k: PropKit, a: float, r: float, y: float, size: Vector3, lean: float, color := COBALT) -> void:
	k.ball(1.0, Vector3(sin(a) * r, y, cos(a) * r), color, {"rot": Vector3(lean, rad_to_deg(a), 0), "squash": size, "rough": 0.3})

## Turned on the wheel from a profile like the ones above.
static func turn(k: PropKit, line: Array, dy: float) -> void:
	for i in line.size() - 1:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for j in 28:
			for d: Vector2i in [Vector2i(0, 0), Vector2i(1, 1), Vector2i(1, 0), Vector2i(0, 0), Vector2i(0, 1), Vector2i(1, 1)]:
				var a := TAU * (j + d.x) / 28.0
				var n := _slope(line, i + d.y)
				st.set_normal(Vector3(sin(a) * n.x, n.y, cos(a) * n.x))
				st.add_vertex(Vector3(sin(a) * float(line[i + d.y][0]), float(line[i + d.y][1]) + dy, cos(a) * float(line[i + d.y][0])))
		st.index()
		k._put(st.commit(), Transform3D.IDENTITY, [WHITE, COBALT, INSIDE][line[i][2]], {"rough": 0.25})

static func _slope(line: Array, i: int) -> Vector2:
	var a: Array = line[maxi(i - 1, 0)]
	var b: Array = line[mini(i + 1, line.size() - 1)]
	return Vector2(float(b[1]) - float(a[1]), float(a[0]) - float(b[0])).normalized()

static func build_broken(k: PropKit) -> void:
	for i in 14:
		var a := TAU * i / 7.0 + 0.4 * (i / 7)
		k.piece(Vector3(0.13, 0.13 + 0.03 * (i % 3), 0.016), Vector3(sin(a) * 0.16, -0.2 + 0.21 * (i / 7), cos(a) * 0.16), COBALT if i % 4 == 1 else WHITE, {"rot": Vector3(0, rad_to_deg(a), 14 * (i % 3) - 14), "rough": 0.25})
	k.piece(Vector3(0.2, 0.03, 0.2), Vector3(0, -0.37, 0), COBALT, {"rough": 0.25})
	k.piece(Vector3(0.06, 0.03, 0.05), Vector3(0.05, -0.3, 0), Color(0.9, 0.3, 0.2))
