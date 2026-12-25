extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.GLASS
const BREAKS: Array[StringName] = [&"soda_crate_bottle"]
const RED := Color(0.72, 0.05, 0.05)
const WHITE := Color(0.95, 0.95, 0.92)
const SODA: Array[Color] = [Color(0.98, 0.42, 0.02), Color(0.1, 0.5, 0.12), Color(0.2, 0.07, 0.03)]
const W := 0.43
const D := 0.34

## Three by four bottles in a crate with a hole for the hand at each end.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, 0.03, D), Vector3(0, -0.145, 0), RED.darkened(0.3))
	for s: float in [1.0, -1.0]:
		k.box(Vector3(W, 0.15, 0.022), Vector3(0, -0.075, s * (D * 0.5 - 0.011)), RED)
		k.box(Vector3(W, 0.03, 0.034), Vector3(0, 0.06, s * (D * 0.5 - 0.012)), RED)
		k.box(Vector3(0.022, 0.15, D), Vector3(s * (W * 0.5 - 0.011), -0.075, 0), RED)
		k.box(Vector3(0.034, 0.034, D), Vector3(s * (W * 0.5 - 0.012), 0.06, 0), RED)
		k.box(Vector3(0.25, 0.09, 0.008), Vector3(0, -0.07, s * D * 0.5), WHITE, {"rough": 0.6})
		k.ball(0.034, Vector3(-0.06, -0.07, s * (D * 0.5 + 0.004)), SODA[0], {"squash": Vector3(1, 1, 0.2)})
		k.box(Vector3(0.12, 0.034, 0.008), Vector3(0.045, -0.07, s * (D * 0.5 + 0.004)), RED)
		for t: float in [1.0, -1.0]:
			k.box(Vector3(0.05, 0.23, 0.05), Vector3(s * (W * 0.5 - 0.022), -0.04, t * (D * 0.5 - 0.022)), RED, {"bevel": 0.014})
			k.box(Vector3(0.05, 0.08, 0.022), Vector3(s * 0.09, 0.02, t * (D * 0.5 - 0.011)), RED)
	k.box(Vector3(W - 0.05, 0.16, 0.012), Vector3(0, -0.05, 0.05), RED.darkened(0.45))
	k.box(Vector3(W - 0.05, 0.16, 0.012), Vector3(0, -0.05, -0.05), RED.darkened(0.45))
	for i in 12:
		bottle(k, Vector3(-0.144 + 0.096 * (i % 4), -0.13, -0.098 + 0.098 * (i / 4)), SODA[(i % 4 + i / 4) % 3])
	k.wear()
	k.box(Vector3(0.018, 0.17, 0.03), Vector3(-0.15, -0.05, D * 0.5 - 0.008), Color(0.15, 0.02, 0.02), {"rot": Vector3(0, 0, 24)})
	k.box(Vector3(0.03, 0.04, 0.045), Vector3(0.12, 0.062, D * 0.5 - 0.01), Color(0.15, 0.02, 0.02), {"rot": Vector3(0, 0, 30)})
	k.box(Vector3(0.05, 0.04, 0.03), Vector3(W * 0.5 - 0.012, 0.064, 0.08), Color(0.15, 0.02, 0.02), {"rot": Vector3(0, 35, 0)})
	for i in 6:
		k.box(Vector3(0.045, 0.012, 0.03), Vector3(-0.1 + 0.04 * i, 0.1 + 0.02 * (i % 2), 0.03 - 0.04 * (i % 3)), Color(0.8, 0.92, 0.85), {"rot": Vector3(25 * i, 40 * i, 30), "rough": 0.1})
	k.solid_box(Vector3(W, 0.23, D), Vector3(0, -0.045, 0))
	k.solid_box(Vector3(W - 0.08, 0.1, D - 0.08), Vector3(0, 0.12, 0))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-W * 0.5, -0.1, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, -0.1, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, 0.1, 0))

static func bottle(k: PropKit, at: Vector3, color: Color) -> void:
	k.cyl(0.039, 0.19, at + Vector3(0, 0.095, 0), color, {"rough": 0.12})
	k.cyl(0.039, 0.065, at + Vector3(0, 0.222, 0), color, {"top": 0.015, "rough": 0.12})
	k.cyl(0.015, 0.045, at + Vector3(0, 0.27, 0), color, {"rough": 0.12})
	k.cyl(0.021, 0.018, at + Vector3(0, 0.297, 0), WHITE)

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(W * 0.9, 0.17, 0.025), Vector3(0, -0.02, s * 0.2), RED, {"rot": Vector3(0, 8 * s, 6 * s)})
		k.piece(Vector3(0.025, 0.17, D * 0.8), Vector3(s * 0.26, -0.02, 0), RED, {"rot": Vector3(0, 9, 8 * s)})
	for i in 9:
		k.piece(Vector3(0.06, 0.05 + 0.04 * (i % 2), 0.02), Vector3(-0.15 + 0.15 * (i % 3), 0.02 * (i % 2), -0.11 + 0.11 * (i / 3)), SODA[i % 3], {"rot": Vector3(40 * i, 50 * i, 0), "rough": 0.12})
	for i in 3:
		k.piece(Vector3(0.04, 0.02, 0.04), Vector3(-0.09 + 0.09 * i, 0.08, 0.05), WHITE)
