extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"mannequin_doll_torso", &"mannequin_doll_legs"]
const SKIN := Color(0.95, 0.93, 0.88)
const JOINT := Color(0.24, 0.24, 0.26)
const STEEL := Color(0.72, 0.74, 0.77)
const TAG := Color(0.88, 0.1, 0.08)
const GLOSS := {"rough": 0.22}
const WAIST := 0.14                    ## where the two halves meet

## 1.78 m on its plate. The leg it stands on is under the middle: that is the handle.
static func build(k: PropKit) -> void:
	upper(k, Vector3.ZERO)
	lower(k, Vector3.ZERO)
	k.wear()
	k.box(Vector3(0.18, 0.02, 0.02), Vector3(0.03, 0.44, 0.128), JOINT, {"rot": Vector3(0, 0, 38), "rough": 0.74})
	k.box(Vector3(0.14, 0.02, 0.02), Vector3(-0.02, 0.33, 0.122), JOINT, {"rot": Vector3(0, 0, -30), "rough": 0.74})
	k.box(Vector3(0.09, 0.08, 0.05), Vector3(0.05, 0.82, 0.055), JOINT, {"rot": Vector3(-30, 25, 20), "rough": 0.74})
	k.box(Vector3(0.05, 0.12, 0.03), Vector3(-0.05, -0.16, 0.075), JOINT, {"rot": Vector3(0, 0, 18), "rough": 0.74})
	k.box(Vector3(0.05, 0.1, 0.09), Vector3(-0.058, 0.82, 0.0), JOINT, {"rot": Vector3(18, 0, -28), "rough": 0.74})
	k.box(Vector3(0.03, 0.2, 0.024), Vector3(-0.135, -0.14, 0.01), JOINT, {"rot": Vector3(28, 0, 9), "rough": 0.74})
	k.box(Vector3(0.03, 0.13, 0.024), Vector3(-0.115, -0.22, -0.005), JOINT, {"rot": Vector3(-35, 0, 9), "rough": 0.74})
	k.solid_box(Vector3(0.36, 0.5, 0.2), Vector3(0, 0.33, 0))
	k.solid_ball(0.11, Vector3(0, 0.76, 0.01))
	k.solid_box(Vector3(0.26, 0.55, 0.18), Vector3(0.02, -0.15, 0))
	k.solid_cyl(0.05, 0.45, Vector3(0, -0.64, 0))
	k.solid_cyl(0.145, 0.03, Vector3(0.06, -0.875, 0.02))
	k.center_of_mass(Vector3(0, 0.1, 0))
	k.grip_a(Vector3(-0.011, -0.54, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.002, -0.8, -0.01), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, 0.45, 0))
	k.part(2, Vector3(0, -0.4, 0))

## From the waist up: no face, one hand on the hip and one held out.
static func upper(k: PropKit, at: Vector3) -> void:
	k.ball(0.092, at + Vector3(0, 0.775, 0.0), SKIN, {"squash": Vector3(0.92, 1.24, 1.08), "rough": 0.22})
	k.cyl(0.047, 0.12, at + Vector3(0, 0.625, -0.01), SKIN, GLOSS)
	k.cyl(0.053, 0.02, at + Vector3(0, 0.605, -0.008), JOINT)
	k.ball(0.15, at + Vector3(0, 0.43, 0), SKIN, {"squash": Vector3(1.1, 1.1, 0.78), "rough": 0.22})
	k.rod(at + Vector3(-0.17, 0.53, 0), at + Vector3(0.17, 0.53, 0), 0.056, SKIN, GLOSS)
	k.cyl(0.1, 0.2, at + Vector3(0, 0.255, 0), SKIN, {"top": 0.135, "rough": 0.22})
	for s: float in [1.0, -1.0]:
		k.ball(0.062, at + Vector3(s * 0.07, 0.455, 0.085), SKIN, {"squash": Vector3(1, 1, 0.75), "rough": 0.22})
		k.ball(0.062, at + Vector3(s * 0.195, 0.53, 0), JOINT)
	# hand on the hip
	limb(k, at, Vector3(-0.215, 0.525, 0), Vector3(-0.36, 0.29, -0.05), 0.045, 0.036)
	limb(k, at, Vector3(-0.36, 0.29, -0.05), Vector3(-0.19, 0.13, 0.035), 0.036, 0.026)
	k.ball(0.04, at + Vector3(-0.155, 0.11, 0.055), SKIN, {"squash": Vector3(0.9, 1.2, 0.55), "rough": 0.22})
	# and the one held out
	limb(k, at, Vector3(0.215, 0.525, 0), Vector3(0.31, 0.27, -0.02), 0.045, 0.036)
	limb(k, at, Vector3(0.31, 0.27, -0.02), Vector3(0.41, 0.2, 0.2), 0.036, 0.026)
	k.ball(0.045, at + Vector3(0.43, 0.19, 0.25), SKIN, {"squash": Vector3(0.8, 0.45, 1.3), "rough": 0.22})
	k.ball(0.03, at + Vector3(0.405, 0.195, 0.19), JOINT)
	# the price hangs round its neck
	k.rod(at + Vector3(-0.045, 0.61, 0.035), at + Vector3(0.0, 0.5, 0.125), 0.008, TAG)
	k.rod(at + Vector3(0.045, 0.61, 0.035), at + Vector3(0.0, 0.5, 0.125), 0.008, TAG)
	k.box(Vector3(0.1, 0.14, 0.012), at + Vector3(0, 0.43, 0.15), TAG, {"rot": Vector3(-6, 0, 8), "rough": 0.74})
	k.box(Vector3(0.06, 0.025, 0.004), at + Vector3(0, 0.43, 0.159), Color.WHITE, {"rot": Vector3(-6, 0, 8), "rough": 0.74})

## From the waist down with the plate it stands on.
static func lower(k: PropKit, at: Vector3) -> void:
	k.cyl(0.107, 0.022, at + Vector3(0, WAIST, 0), JOINT)
	k.cyl(0.14, 0.12, at + Vector3(0, 0.08, 0), SKIN, {"top": 0.105, "rough": 0.22})
	k.ball(0.15, at + Vector3(0, 0.0, 0), SKIN, {"squash": Vector3(1.08, 0.8, 0.85), "rough": 0.22})
	# this one carries it
	limb(k, at, Vector3(-0.075, -0.03, 0), Vector3(-0.02, -0.43, 0.015), 0.082, 0.052)
	limb(k, at, Vector3(-0.02, -0.43, 0.015), Vector3(0.0, -0.83, -0.015), 0.052, 0.032)
	k.box(Vector3(0.075, 0.05, 0.21), at + Vector3(0, -0.843, 0.04), SKIN, {"bevel": 0.02, "rough": 0.23})
	# this one only rests on its toes
	limb(k, at, Vector3(0.08, -0.03, 0), Vector3(0.13, -0.41, 0.09), 0.08, 0.052)
	limb(k, at, Vector3(0.13, -0.41, 0.09), Vector3(0.15, -0.79, -0.02), 0.052, 0.032)
	k.box(Vector3(0.072, 0.05, 0.19), at + Vector3(0.155, -0.825, 0.045), SKIN, {"rot": Vector3(14, 12, 0), "bevel": 0.02, "rough": 0.23})
	k.cyl(0.145, 0.024, at + Vector3(0.06, -0.879, 0.02), STEEL, {"metal": 0.7, "rough": 0.3, "sides": 28})
	k.ring(0.15, 0.02, at + Vector3(0.06, -0.879, 0.02), JOINT)

static func limb(k: PropKit, at: Vector3, from: Vector3, to: Vector3, thick: float, thin: float) -> void:
	k.rod(at + from, at + to, thick, SKIN, {"top": thin, "rough": 0.22})
	k.ball(thin * 1.04, at + to, SKIN, GLOSS)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.03, 0.2, 0.03), Vector3(0, 0.1, 0), STEEL, {"rot": Vector3(0, 0, 40), "metal": 0.7})
	k.piece(Vector3(0.1, 0.14, 0.014), Vector3(0.12, 0.35, 0.16), TAG, {"rot": Vector3(0, 0, 14)})
	k.piece(Vector3(0.075, 0.055, 0.17), Vector3(-0.2, 0.12, 0.05), SKIN, {"rot": Vector3(0, 35, 0), "rough": 0.22})
	for i in 5:
		k.piece(Vector3(0.12 + 0.025 * (i % 3), 0.09, 0.022), Vector3(0.09 * (i - 2), WAIST + 0.05 * (i % 2), 0.05 * (i % 3) - 0.04), SKIN if i != 2 else JOINT, {"rot": Vector3(14 * i - 20, 35 * i, 10 * i), "rough": 0.22})
