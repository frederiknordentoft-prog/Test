extends RefCounted
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"chair_base", &"chair_back"]
const FABRIC := Color(0.45, 0.13, 0.16)      ## not the blue of the opponents: where the two meet must show
const DARK := Color(0.1, 0.1, 0.11)
const STEEL := Color(0.62, 0.63, 0.65)

static func build(k: PropKit) -> void:
	base(k, Vector3(0, -0.45, 0))
	k.box(Vector3(0.5, 0.09, 0.48), Vector3(0, 0.02, 0.02), FABRIC, {"bevel": 0.035, "rough": 0.95})
	k.box(Vector3(0.44, 0.03, 0.42), Vector3(0, -0.04, 0.02), DARK)
	back(k, Vector3(0, 0.36, -0.25), 0.0)
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.24 * s, -0.03, 0.0), Vector3(0.29 * s, 0.2, 0.0), 0.014, DARK)
		k.box(Vector3(0.06, 0.03, 0.26), Vector3(0.29 * s, 0.22, 0.02), DARK)
	k.wear()
	k.box(Vector3(0.3, 0.012, 0.03), Vector3(0.05, 0.07, 0.05), Color(0.86, 0.8, 0.62), {"rot": Vector3(0, 32, 0)})
	k.box(Vector3(0.22, 0.014, 0.05), Vector3(-0.06, 0.071, 0.13), Color(0.86, 0.8, 0.62), {"rot": Vector3(0, -18, 0)})
	k.box(Vector3(0.05, 0.26, 0.012), Vector3(0.07, 0.42, -0.215), Color(0.86, 0.8, 0.62), {"rot": Vector3(0, 0, 24)})
	k.solid_box(Vector3(0.5, 0.12, 0.48), Vector3(0, 0.0, 0.02))
	k.solid_box(Vector3(0.44, 0.5, 0.08), Vector3(0, 0.36, -0.25))
	k.solid_cyl(0.31, 0.1, Vector3(0, -0.44, 0))
	k.solid_cyl(0.05, 0.34, Vector3(0, -0.22, 0))
	k.center_of_mass(Vector3(0, -0.2, 0))
	# by the sides of the back, fingers slanting down towards the seat: swung, the castors fly out from him like a hammer
	k.grip_a(Vector3(-0.24, 0.42, -0.25), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.24, 0.42, -0.25), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, -0.36, 0))
	k.part(2, Vector3(0, 0.3, -0.22))

static func base(k: PropKit, at: Vector3) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		var d := Vector3(sin(a), 0, cos(a))
		k.rod(at + Vector3(0, 0.03, 0), at + d * 0.3, 0.024, DARK, {"top": 0.015})
		k.cyl(0.032, 0.04, at + d * 0.3 + Vector3(0, -0.025, 0), Color(0.05, 0.05, 0.05), {"rot": Vector3(0, rad_to_deg(a), 90)})
	k.cyl(0.045, 0.1, at + Vector3(0, 0.05, 0), DARK)
	k.cyl(0.026, 0.34, at + Vector3(0, 0.22, 0), STEEL, {"metal": 0.9, "rough": 0.3})

static func back(k: PropKit, at: Vector3, _x: float) -> void:
	k.box(Vector3(0.44, 0.48, 0.07), at, FABRIC, {"bevel": 0.03, "rough": 0.95, "rot": Vector3(-6, 0, 0)})
	k.rod(at + Vector3(0, -0.36, 0.1), at + Vector3(0, -0.05, -0.05), 0.02, DARK)

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.09 + 0.03 * (i % 2), 0.035, 0.07), Vector3(0.12 * (i - 2), 0.02 * i, 0.05 * (i % 3)), [FABRIC, Color(0.86, 0.8, 0.62), DARK][i % 3])
	k.piece(Vector3(0.06, 0.03, 0.24), Vector3(0.28, 0.2, 0), DARK)
	k.piece(Vector3(0.06, 0.03, 0.24), Vector3(-0.28, 0.2, 0), DARK)
