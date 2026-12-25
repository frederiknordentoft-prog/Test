extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.FABRIC           ## soft: no chips, a thud
const MEAT := Color(0.7, 0.13, 0.14)
const FAT := Color(0.94, 0.74, 0.6)
const BONE := Color(0.98, 0.95, 0.84)
const MARROW := Color(0.45, 0.08, 0.1)
const CUT := Vector3(40, 0, -50)

## Lies with the shank to -X, where one takes it, and the cut through the thigh to +X.
static func build(k: PropKit) -> void:
	k.ball(0.1, Vector3(0.05, 0, 0.0), MEAT, {"squash": Vector3(1.2, 0.86, 1.1), "rough": 0.55})
	k.ball(0.1, Vector3(-0.05, -0.002, -0.012), MEAT, {"squash": Vector3(1.3, 0.62, 0.72), "rot": Vector3(0, -8, 0), "rough": 0.55})
	k.ball(0.1, Vector3(0.05, 0.012, -0.022), FAT, {"squash": Vector3(1.2, 0.8, 0.96), "rough": 0.7})                  # the fat over the back of it
	k.ball(0.1, Vector3(-0.06, 0.008, -0.022), FAT, {"squash": Vector3(1.12, 0.59, 0.6), "rot": Vector3(0, -8, 0), "rough": 0.7})
	k.ball(0.05, Vector3(0.02, 0.036, 0.062), MEAT, {"squash": Vector3(1.6, 0.7, 0.8), "rot": Vector3(20, 14, 0), "rough": 0.55})
	for c: Array in [[0.079, 0.04, FAT, 0.7], [0.067, 0.046, MEAT.darkened(0.2), 0.5], [0.031, 0.054, BONE, 0.7], [0.014, 0.06, MARROW, 0.7]]:      # sawn through, a little upwards
		k.cyl(c[0], c[1], Vector3(0.143, 0.027, 0.02), c[2], {"rot": CUT, "rough": c[3]})
	k.rod(Vector3(-0.14, 0, -0.02), Vector3(-0.275, 0, -0.035), 0.021, BONE, {"top": 0.017, "rough": 0.5})
	k.ball(0.028, Vector3(-0.285, 0, -0.018), BONE, {"rough": 0.5})
	k.ball(0.025, Vector3(-0.283, 0, -0.056), BONE, {"rough": 0.5})
	k.wear()
	k.box(Vector3(0.14, 0.02, 0.026), Vector3(0.03, 0.088, -0.02), MARROW, {"rot": Vector3(0, 34, -4)})
	k.box(Vector3(0.1, 0.02, 0.024), Vector3(-0.08, 0.062, -0.02), MARROW, {"rot": Vector3(0, -40, 14)})
	k.box(Vector3(0.05, 0.03, 0.05), Vector3(0.06, 0.075, -0.06), MARROW, {"rot": Vector3(-24, 20, -10)})
	k.solid_cyl(0.095, 0.24, Vector3(0.07, 0, 0), Vector3(0, 0, 90))
	k.solid_cyl(0.05, 0.16, Vector3(-0.1, 0, -0.012), Vector3(0, 0, 90))
	k.solid_cyl(0.025, 0.12, Vector3(-0.24, 0, -0.03), Vector3(0, 0, 90))
	k.center_of_mass(Vector3(0.05, 0, 0))
	k.grip_a(Vector3(-0.215, 0, -0.028), Vector3(1, 0, 0.1), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.15, 0.022, 0.024), Vector3(-0.22, 0.02, -0.02), BONE, {"rot": Vector3(0, 12, 0)})
	k.piece(Vector3(0.05, 0.05, 0.075), Vector3(-0.31, 0.02, -0.04), BONE)
	for i in 3:                                                 # in slices, each with its rim of fat
		k.piece(Vector3(0.05, 0.13 - 0.02 * i, 0.16 - 0.02 * i), Vector3(0.14 - 0.1 * i, 0.02, 0.03 * (i % 2)), MEAT, {"rot": Vector3(0, 14 * (i - 1), 30)})
		k.piece(Vector3(0.05, 0.022, 0.15 - 0.02 * i), Vector3(0.14 - 0.1 * i, 0.12, -0.04), FAT, {"rot": Vector3(0, 14 * (i - 1), 10)})
	k.piece(Vector3(0.055, 0.05, 0.05), Vector3(0.2, 0.07, 0.12), BONE)
