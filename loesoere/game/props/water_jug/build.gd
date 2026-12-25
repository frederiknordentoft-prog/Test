extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const WATER := Color(0.25, 0.55, 0.85)
const SHELL := Color(0.5, 0.75, 0.95)
const CAP := Color(0.93, 0.94, 0.96)

## A 19 litre cooler bottle: 27 cm across and 49 high.
static func build(k: PropKit) -> void:
	k.cyl(0.126, 0.335, Vector3(0, -0.07, 0), WATER, {"rough": 0.12})
	k.cyl(0.135, 0.02, Vector3(0, -0.235, 0), SHELL, {"rough": 0.15})
	for y: float in [-0.17, -0.09, -0.01, 0.07]:
		k.ring(0.139, 0.026, Vector3(0, y, 0), SHELL, {"rough": 0.15})
	k.cyl(0.133, 0.07, Vector3(0, 0.13, 0), WATER.lightened(0.15), {"top": 0.05, "rough": 0.12})
	k.cyl(0.03, 0.05, Vector3(0, 0.185, 0), SHELL, {"rough": 0.15})
	k.cyl(0.036, 0.04, Vector3(0, 0.225, 0), CAP)
	k.box(Vector3(0.13, 0.09, 0.012), Vector3(0, 0.03, 0.132), CAP, {"bevel": 0.004})
	k.box(Vector3(0.09, 0.03, 0.014), Vector3(0, 0.035, 0.134), Color(0.1, 0.25, 0.6), {"bevel": 0.003})
	k.solid_cyl(0.137, 0.41, Vector3(0, -0.04, 0))
	k.solid_cyl(0.036, 0.08, Vector3(0, 0.205, 0))
	k.center_of_mass(Vector3(0, -0.06, 0))
	# palms on the sides, low, so it stands over his head on his hands and does not hang down before it
	k.grip_a(Vector3(-0.132, -0.18, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.132, -0.18, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 9:
		var a := TAU * i / 9.0
		k.piece(Vector3(0.1, 0.1 + 0.03 * (i % 3), 0.008), Vector3(sin(a) * 0.12, -0.16 + 0.05 * (i % 6), cos(a) * 0.12), [SHELL, WATER.lightened(0.2)][i % 2], {"rot": Vector3(0, rad_to_deg(a), 12), "rough": 0.15})
	k.piece(Vector3(0.07, 0.05, 0.07), Vector3(0, 0.2, 0), CAP)
