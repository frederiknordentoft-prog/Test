extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.WOOD
const ATTACKS := ["pot_light", "pot_heavy"]
const WOOD := Color(0.74, 0.54, 0.32)
const NAIL := Color(0.96, 0.97, 1.0)        ## the clearest colour of them all: that is what is spilt
const LABEL := Color(0.92, 0.88, 0.78)
const INK := Color(0.17, 0.17, 0.18)
const NAIL_O := {"metal": 0.1, "rough": 0.3}

## An open crate of six-inch nails, heaped, some of them standing up out of it.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.28, 0.1, 0.18), Vector3(0, -0.055, 0), Color(0.3, 0.29, 0.28))
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.022, 0.16, 0.2), Vector3(0.15 * s, -0.03, 0), WOOD.lightened(0.1))
		k.box(Vector3(0.024, 0.024, 0.075), Vector3(0.151 * s, 0.018, 0), WOOD.darkened(0.6))
		for y: float in [-0.075, 0.015]:
			k.box(Vector3(0.324, 0.074, 0.018), Vector3(0, y, 0.1 * s), WOOD if y > 0.0 else WOOD.darkened(0.1))
	k.box(Vector3(0.18, 0.09, 0.008), Vector3(0, -0.03, 0.112), LABEL, {"bevel": 0.002})
	k.box(Vector3(0.1, 0.012, 0.008), Vector3(0.012, -0.026, 0.116), INK, {"rot": Vector3(0, 0, 14), "bevel": 0.002})
	k.box(Vector3(0.01, 0.036, 0.008), Vector3(0.061, -0.014, 0.116), INK, {"rot": Vector3(0, 0, 14), "bevel": 0.002})
	k.box(Vector3(0.022, 0.006, 0.008), Vector3(-0.045, -0.04, 0.116), INK, {"rot": Vector3(0, 0, 14), "bevel": 0.002})
	for i in 15:      # heaped
		var at := Vector3(-0.09 + 0.045 * (i % 5), 0.01 + 0.014 * (i / 5), -0.055 + 0.055 * (i / 5) * (1.0 if i % 2 else 0.9))
		var a := i * 2.1
		nail(k, at - Vector3(cos(a), 0.05, sin(a)) * 0.06, at + Vector3(cos(a), 0.3, sin(a) * 0.9) * 0.05)
	nail(k, Vector3(-0.06, 0.0, 0.02), Vector3(-0.12, 0.13, 0.05))
	nail(k, Vector3(0.0, 0.0, -0.03), Vector3(-0.03, 0.15, -0.05))
	nail(k, Vector3(0.05, 0.0, 0.0), Vector3(0.08, 0.14, 0.04))
	nail(k, Vector3(0.09, 0.0, -0.03), Vector3(0.18, 0.11, -0.06))
	nail(k, Vector3(0.06, 0.02, 0.05), Vector3(0.1, 0.07, 0.15))
	k.point(Vector3(0.03, 0.12, 0), Vector3(0, 1, 0))
	k.wear()
	k.box(Vector3(0.018, 0.082, 0.024), Vector3(0.09, 0.013, 0.1), INK, {"rot": Vector3(0, 0, 24)})
	k.box(Vector3(0.13, 0.022, 0.024), Vector3(-0.085, 0.048, 0.112), WOOD.lightened(0.45), {"rot": Vector3(0, 14, 12)})
	k.box(Vector3(0.028, 0.05, 0.07), Vector3(0.152, 0.03, 0.05), INK, {"rot": Vector3(30, 0, 0)})
	k.solid_box(Vector3(0.324, 0.16, 0.218), Vector3(0, -0.03, 0))
	k.solid_box(Vector3(0.24, 0.07, 0.15), Vector3(0, 0.07, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(-0.158, -0.03, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## From its point to its head.
static func nail(k: PropKit, tip: Vector3, head: Vector3) -> void:
	var d := (head - tip).normalized()
	k.rod(head, tip + d * 0.02, 0.0075, NAIL, NAIL_O)
	k.rod(tip + d * 0.02, tip, 0.0075, NAIL, {"top": 0.001}.merged(NAIL_O))
	k.rod(head - d * 0.004, head + d * 0.005, 0.0185, NAIL, NAIL_O)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.3, 0.07, 0.018), Vector3(0.0, -0.05, 0.12), WOOD, {"rot": Vector3(-20, 8, 0)})
	k.piece(Vector3(0.18, 0.07, 0.018), Vector3(-0.07, 0.03, -0.12), WOOD, {"rot": Vector3(15, -14, 10)})
	k.piece(Vector3(0.022, 0.15, 0.19), Vector3(0.19, -0.03, 0), WOOD.lightened(0.1), {"rot": Vector3(0, 0, -25)})
	k.piece(Vector3(0.022, 0.15, 0.12), Vector3(-0.19, -0.03, 0.02), WOOD.lightened(0.1), {"rot": Vector3(0, 10, 30)})
	for i in 5:
		k.piece(Vector3(0.12, 0.016, 0.016), Vector3(0.04 * (i - 2), 0.03 * (i % 3) - 0.04, 0.04 * (i % 3) - 0.04), NAIL, {"rot": Vector3(0, 47 * i, 12)}.merged(NAIL_O))
