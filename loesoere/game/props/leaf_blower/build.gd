extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.PLASTIC
const ATTACKS := ["long_light", "sling_heavy"]
const ORANGE := Color(0.95, 0.42, 0.05)
const DARK := Color(0.13, 0.13, 0.15)

## Lies as it is used, the tube to +Z. Both hands on the long handle over the motor, which hangs beyond the fingers, away from him.
static func build(k: PropKit) -> void:
	k.ball(0.125, Vector3(0, -0.02, -0.22), ORANGE, {"squash": Vector3(0.85, 1, 1.15), "rough": 0.4})
	k.cyl(0.085, 0.05, Vector3(0.1, -0.03, -0.22), DARK, {"rot": Vector3(0, 0, 90)})
	k.cyl(0.06, 0.052, Vector3(0.105, -0.03, -0.22), Color(0.35, 0.36, 0.38), {"rot": Vector3(0, 0, 90)})
	k.box(Vector3(0.09, 0.09, 0.12), Vector3(-0.08, -0.05, -0.3), DARK, {"bevel": 0.02})
	k.rod(Vector3(0, 0.03, -0.4), Vector3(0, 0.15, -0.4), 0.017, DARK)
	k.rod(Vector3(0, 0.15, -0.4), Vector3(0, 0.15, 0.0), 0.018, DARK)
	k.rod(Vector3(0, 0.15, 0.0), Vector3(0, 0.03, 0.02), 0.017, DARK)
	k.rod(Vector3(0, -0.02, -0.14), Vector3(0, -0.02, 0.12), 0.072, ORANGE, {"top": 0.055, "rough": 0.4})
	k.rod(Vector3(0, -0.02, 0.1), Vector3(0, -0.02, 0.56), 0.053, DARK, {"top": 0.044})
	k.rod(Vector3(0, -0.02, 0.53), Vector3(0, -0.02, 0.68), 0.05, ORANGE, {"top": 0.034, "rough": 0.4})
	k.box(Vector3(0.012, 0.022, 0.16), Vector3(-0.1, 0.04, -0.2), Color.WHITE, {"rot": Vector3(0, 0, 20)})
	k.nozzle(Vector3(0, -0.02, 0.68), Vector3(0, 0, 1))
	k.wear()
	k.box(Vector3(0.075, 0.02, 0.13), Vector3(0.02, 0.095, -0.2), DARK, {"rot": Vector3(8, 25, -12)})
	k.box(Vector3(0.09, 0.02, 0.05), Vector3(0.0, 0.03, 0.34), Color(0.6, 0.6, 0.6), {"rot": Vector3(4, 22, 0)})
	k.box(Vector3(0.02, 0.07, 0.1), Vector3(-0.1, -0.06, -0.16), Color(0.55, 0.22, 0.03), {"rot": Vector3(20, 0, 10)})
	k.solid_box(Vector3(0.21, 0.24, 0.3), Vector3(0, -0.02, -0.24))
	k.solid_box(Vector3(0.04, 0.05, 0.44), Vector3(0, 0.15, -0.2))
	k.solid_cyl(0.055, 0.78, Vector3(0, -0.02, 0.29), Vector3(90, 0, 0))
	k.center_of_mass(Vector3(0, 0, -0.1))
	k.grip_a(Vector3(0, 0.15, -0.07), Vector3(0, 0, 1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0, 0.15, -0.33), Vector3(0, 0, 1), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.18, 0.11, 0.2), Vector3(0, 0.02, -0.22), ORANGE)
	k.piece(Vector3(0.16, 0.09, 0.18), Vector3(0.02, -0.08, -0.24), DARK)
	k.piece(Vector3(0.09, 0.09, 0.4), Vector3(0, -0.02, 0.28), DARK)
	k.piece(Vector3(0.08, 0.08, 0.15), Vector3(0, -0.02, 0.6), ORANGE)
	k.piece(Vector3(0.035, 0.035, 0.35), Vector3(0, 0.15, -0.2), DARK)
	for i in 4:
		k.piece(Vector3(0.05, 0.012, 0.07), Vector3(0.05 * (i - 2), 0.06, -0.1 * (i % 2)), ORANGE)
