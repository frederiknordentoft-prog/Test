extends RefCounted
const MAT := Defs.Mat.METAL
const STEEL := Color(0.7, 0.71, 0.73)

static func build(k: PropKit) -> void:
	k.cyl(0.019, 1.5, Vector3.ZERO, STEEL, {"metal": 0.95, "rough": 0.28})
	k.cyl(0.024, 0.05, Vector3(0, 0.73, 0), Color(0.8, 0.15, 0.1))
	k.cyl(0.024, 0.05, Vector3(0, -0.73, 0), Color(0.8, 0.15, 0.1))
	k.cyl(0.023, 0.4, Vector3(0, -0.45, 0), Color(0.12, 0.12, 0.13), {"rough": 0.95})
	k.wear()
	k.cyl(0.025, 0.05, Vector3(0, 0.2, 0), Color(0.35, 0.24, 0.16), {"rot": Vector3(6, 0, 8)})
	k.cyl(0.024, 0.09, Vector3(0, 0.42, 0), Color(0.35, 0.24, 0.16), {"rot": Vector3(-7, 0, -6)})
	k.mount()
	for y: float in [0.45, -0.3]:
		k.box(Vector3(0.09, 0.05, 0.02), Vector3(0, y, -0.05), Color(0.2, 0.2, 0.22))
		k.box(Vector3(0.016, 0.04, 0.05), Vector3(0.03, y, -0.02), Color(0.2, 0.2, 0.22))
		k.box(Vector3(0.016, 0.04, 0.05), Vector3(-0.03, y, -0.02), Color(0.2, 0.2, 0.22))
	k.solid_cyl(0.03, 1.5)
	k.grip_a(Vector3(0, -0.32, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.62, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.035, 0.7, 0.035), Vector3(0, 0.37, 0), STEEL, {"metal": 0.95, "rough": 0.3})
	k.piece(Vector3(0.035, 0.7, 0.035), Vector3(0, -0.37, 0), STEEL, {"metal": 0.95, "rough": 0.3})
