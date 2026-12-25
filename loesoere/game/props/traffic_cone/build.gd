extends RefCounted
const BITE := 0.7
const MAT := Defs.Mat.PLASTIC
const ORANGE := Color(1.0, 0.36, 0.04)
const WHITE := Color(0.97, 0.97, 0.95)
const RUBBER := Color(0.12, 0.12, 0.13)
const H := 0.62

## Hollow from below: turned over, or simply put down over him, it takes his head.
static func build(k: PropKit) -> void:
	var y := 0.03
	for s: Array in [[0.15, ORANGE], [0.12, WHITE], [0.09, ORANGE], [0.09, WHITE], [0.14, ORANGE]]:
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
	k.grip_a(Vector3(-0.135, -0.24, 0), Vector3(0, 0, -1), Vector3(1, 0.1, 0))
	k.grip_b(Vector3(0.135, -0.24, 0), Vector3(0, 0, -1), Vector3(-1, 0.1, 0))

static func _r(y: float) -> float:
	return lerpf(0.146, 0.034, (y - 0.03) / 0.59)

static func build_broken(k: PropKit) -> void:
	for i in 8:
		var a := TAU * i / 8.0 + 0.2
		var low := i % 2 == 0
		k.piece(Vector3(0.12 if low else 0.09, 0.15, 0.012), Vector3(sin(a) * (0.17 if low else 0.11), -0.14 if low else 0.05, cos(a) * (0.17 if low else 0.11)), ORANGE if low else WHITE, {"rot": Vector3(-24, rad_to_deg(a), 9 * (i % 3) - 9)})
	k.piece(Vector3(0.09, 0.12, 0.09), Vector3(0, 0.22, 0), ORANGE, {"rot": Vector3(0, 20, 14)})
	k.piece(Vector3(0.38, 0.03, 0.18), Vector3(0, -0.29, 0.12), RUBBER, {"rot": Vector3(0, -6, 0)})
	k.piece(Vector3(0.38, 0.03, 0.17), Vector3(0.02, -0.29, -0.13), RUBBER, {"rot": Vector3(0, 9, 0)})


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
