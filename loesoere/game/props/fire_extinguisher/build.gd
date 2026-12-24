extends RefCounted
const MAT := Defs.Mat.METAL
const ATTACKS := ["heave_light", "long_heavy"]
const RED := Color(0.78, 0.08, 0.06)
const DARK := Color(0.08, 0.08, 0.09)

static func build(k: PropKit) -> void:
	k.cyl(0.085, 0.42, Vector3(0, -0.06, 0), RED, {"rough": 0.35})
	k.ball(0.085, Vector3(0, 0.15, 0), RED, {"squash": Vector3(1, 0.6, 1), "rough": 0.35})
	k.cyl(0.088, 0.03, Vector3(0, -0.27, 0), DARK)
	k.cyl(0.087, 0.13, Vector3(0, -0.05, 0), Color(0.93, 0.92, 0.88))
	k.cyl(0.026, 0.07, Vector3(0, 0.22, 0), Color(0.75, 0.68, 0.35), {"metal": 0.8, "rough": 0.35})
	k.box(Vector3(0.03, 0.018, 0.16), Vector3(0, 0.27, 0.04), DARK, {"rot": Vector3(-14, 0, 0)})
	k.box(Vector3(0.03, 0.018, 0.15), Vector3(0, 0.245, 0.04), DARK)
	k.rod(Vector3(0.03, 0.22, 0), Vector3(0.1, 0.12, 0.02), 0.011, DARK)
	k.rod(Vector3(0.1, 0.12, 0.02), Vector3(0.1, -0.16, 0.02), 0.011, DARK)
	k.rod(Vector3(0.1, -0.16, 0.02), Vector3(0.1, -0.23, 0.02), 0.02, DARK, {"top": 0.013})
	k.wear()
	k.box(Vector3(0.09, 0.12, 0.02), Vector3(-0.02, -0.14, 0.078), Color(0.45, 0.05, 0.04), {"rot": Vector3(0, -12, 22)})
	k.box(Vector3(0.05, 0.09, 0.02), Vector3(0.045, 0.06, 0.075), Color(0.5, 0.5, 0.5), {"rot": Vector3(0, 30, -30), "metal": 0.7})
	k.mount()
	k.box(Vector3(0.12, 0.34, 0.015), Vector3(0, 0.0, -0.105), Color(0.55, 0.56, 0.58), {"metal": 0.7, "rough": 0.4})
	k.box(Vector3(0.2, 0.03, 0.03), Vector3(0, 0.08, -0.09), Color(0.55, 0.56, 0.58), {"metal": 0.7, "rough": 0.4})
	k.box(Vector3(0.2, 0.03, 0.05), Vector3(0, -0.2, -0.08), Color(0.55, 0.56, 0.58), {"metal": 0.7, "rough": 0.4})
	k.solid_cyl(0.095, 0.5, Vector3(0, -0.03, 0))
	k.solid_box(Vector3(0.05, 0.1, 0.16), Vector3(0, 0.25, 0.04))
	k.center_of_mass(Vector3(0, -0.06, 0))
	k.grip_a(Vector3(0, 0.2, 0.0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, 0.27, 0.07), Vector3(0, -1, 0.2), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.12, 0.2, 0.04), Vector3(0.03, 0, 0), RED)
	k.piece(Vector3(0.12, 0.16, 0.04), Vector3(-0.04, -0.1, 0.05), RED)
	k.piece(Vector3(0.1, 0.1, 0.05), Vector3(0, 0.12, 0), RED)
	k.piece(Vector3(0.04, 0.05, 0.15), Vector3(0, 0.25, 0.04), DARK)
	k.piece(Vector3(0.025, 0.25, 0.025), Vector3(0.1, 0, 0), DARK)
