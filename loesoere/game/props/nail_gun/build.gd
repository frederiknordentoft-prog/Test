extends RefCounted
const BITE := 1.0                     ## as a club; what comes out of it says itself how hard it is, see GUN
const MAT := Defs.Mat.PLASTIC
const YELLOW := Color(1.0, 0.76, 0.05)
const DARK := Color(0.1, 0.1, 0.12)
const STEEL := Color(0.78, 0.8, 0.85)

## Lies on its side, the mouth to +X, the grip and the slanting magazine towards whoever looks.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.24, 0.085, 0.1), Vector3(-0.02, 0, -0.06), YELLOW, {"bevel": 0.016})
	k.rod(Vector3(-0.17, 0, -0.06), Vector3(-0.12, 0, -0.06), 0.052, DARK)
	k.rod(Vector3(0.09, 0, -0.06), Vector3(0.15, 0, -0.06), 0.034, DARK)
	k.box(Vector3(0.09, 0.089, 0.03), Vector3(-0.02, 0, -0.085), DARK, {"bevel": 0.004})
	k.box(Vector3(0.075, 0.056, 0.17), Vector3(-0.1, 0, 0.06), YELLOW, {"rot": Vector3(0, 10, 0), "bevel": 0.014})
	k.box(Vector3(0.082, 0.062, 0.09), Vector3(-0.098, 0, 0.055), DARK, {"rot": Vector3(0, 10, 0), "bevel": 0.012})
	k.box(Vector3(0.11, 0.075, 0.04), Vector3(-0.115, 0, 0.155), DARK, {"bevel": 0.008})
	k.rod(Vector3(-0.05, 0, 0.01), Vector3(-0.045, 0, 0.04), 0.009, STEEL)
	k.box(Vector3(0.05, 0.04, 0.2), Vector3(0.075, 0, 0.055), DARK, {"rot": Vector3(0, -24, 0), "bevel": 0.006})
	for i in 5:                     # what goes in it, on a strip
		k.rod(Vector3(0.062 + 0.012 * i, 0.024, 0.02 + 0.027 * i), Vector3(0.1 + 0.012 * i, 0.024, 0.02 + 0.027 * i), 0.006, STEEL)
	k.slide()
	k.rod(Vector3(0.14, 0, -0.06), Vector3(0.215, 0, -0.06), 0.02, STEEL, {"metal": 0.4})
	k.main()
	k.nozzle(Vector3(0.22, 0, -0.06), Vector3(1, 0, 0))
	k.wear()
	k.box(Vector3(0.1, 0.088, 0.02), Vector3(0.02, 0, -0.03), Color(0.42, 0.33, 0.1), {"rot": Vector3(0, 28, 0)})
	k.solid_box(Vector3(0.38, 0.085, 0.1), Vector3(0.02, 0, -0.06))
	k.solid_box(Vector3(0.1, 0.065, 0.19), Vector3(-0.1, 0, 0.08))
	k.solid_box(Vector3(0.05, 0.05, 0.18), Vector3(0.075, 0, 0.06), Vector3(0, -24, 0))
	k.center_of_mass(Vector3(-0.02, 0, 0))
	k.grip_a(Vector3(-0.098, 0, 0.055), Vector3(-0.18, 0, -1), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.14, 0.08, 0.09), Vector3(0.07, 0, -0.06), YELLOW)
	k.piece(Vector3(0.12, 0.08, 0.09), Vector3(-0.08, 0, -0.06), YELLOW)
	k.piece(Vector3(0.08, 0.05, 0.14), Vector3(-0.1, 0, 0.09), DARK)
	k.piece(Vector3(0.05, 0.04, 0.16), Vector3(0.07, 0, 0.07), DARK)
