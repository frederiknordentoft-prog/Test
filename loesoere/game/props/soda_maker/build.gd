extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.PLASTIC
const SHELL := Color(0.9, 0.9, 0.88)
const DARK := Color(0.12, 0.13, 0.15)
const BOTTLE := Color(0.45, 0.75, 0.9)

## Stands with its bottle to +Z. Pointed at somebody the spout goes where the palm behind it points.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.13, 0.03, 0.23), Vector3(0, -0.2, 0.02), DARK, {"bevel": 0.012})
	k.box(Vector3(0.09, 0.36, 0.075), Vector3(0, -0.02, -0.055), SHELL, {"bevel": 0.025, "rough": 0.3})
	k.box(Vector3(0.115, 0.075, 0.2), Vector3(0, 0.17, 0.0), SHELL, {"bevel": 0.028, "rough": 0.3})
	k.cyl(0.03, 0.016, Vector3(0, 0.212, 0.02), Color(0.1, 0.45, 0.8))
	k.cyl(0.042, 0.19, Vector3(0, -0.085, 0.055), BOTTLE, {"rough": 0.1})
	k.cyl(0.042, 0.06, Vector3(0, 0.04, 0.055), BOTTLE, {"top": 0.018, "rough": 0.1})
	k.cyl(0.02, 0.06, Vector3(0, 0.1, 0.055), DARK)
	k.cyl(0.043, 0.025, Vector3(0, -0.17, 0.055), DARK)
	k.rod(Vector3(0, 0.165, 0.09), Vector3(0, 0.165, 0.135), 0.015, DARK, {"top": 0.011, "metal": 0.4})
	k.nozzle(Vector3(0, 0.165, 0.135), Vector3(0, 0, 1))
	k.wear()
	k.box(Vector3(0.05, 0.11, 0.012), Vector3(0.03, 0.02, -0.09), DARK, {"rot": Vector3(0, 0, 25)})
	k.box(Vector3(0.09, 0.012, 0.09), Vector3(-0.02, 0.206, -0.05), DARK, {"rot": Vector3(0, 30, 6)})
	k.box(Vector3(0.012, 0.16, 0.012), Vector3(0.02, -0.07, 0.096), Color.WHITE, {"rot": Vector3(0, 0, 18)})
	k.solid_box(Vector3(0.13, 0.42, 0.13), Vector3(0, 0, -0.03))
	k.solid_box(Vector3(0.11, 0.28, 0.1), Vector3(0, -0.07, 0.07))
	k.grip_a(Vector3(0, -0.01, -0.085), Vector3(0, 1, 0), Vector3(0, 0, 1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.09, 0.2, 0.07), Vector3(0, -0.06, -0.05), SHELL)
	k.piece(Vector3(0.11, 0.07, 0.18), Vector3(0, 0.17, 0), SHELL)
	k.piece(Vector3(0.13, 0.03, 0.22), Vector3(0, -0.2, 0.02), DARK)
	for i in 6:
		k.piece(Vector3(0.05, 0.07, 0.006), Vector3(0.02 * (i - 3), -0.1 + 0.04 * (i % 3), 0.06), BOTTLE, {"rot": Vector3(0, 60 * i, 0), "rough": 0.1})
