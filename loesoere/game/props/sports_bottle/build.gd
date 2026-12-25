extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const BODY := Color(0.55, 0.88, 0.12)
const DARK := Color(0.1, 0.11, 0.13)
const SPOUT := Color(0.97, 0.4, 0.07)
const WHITE := Color(0.96, 0.96, 0.94)

## A squeeze bottle, 27 cm: waisted where the hand goes, a wide lid, and the spout one drinks from.
static func build(k: PropKit) -> void:
	k.cyl(0.043, 0.09, Vector3(0, -0.08, 0), BODY, {"rough": 0.3})
	k.cyl(0.037, 0.012, Vector3(0, -0.13, 0), BODY.darkened(0.25), {"top": 0.043, "rough": 0.3})
	k.cyl(0.043, 0.02, Vector3(0, -0.025, 0), BODY, {"top": 0.034, "rough": 0.3})
	k.cyl(0.034, 0.04, Vector3(0, 0.0, 0), DARK, {"rough": 0.9})
	for y: float in [-0.012, 0.012]:
		k.ring(0.039, 0.014, Vector3(0, y, 0), DARK.lightened(0.12), {"rough": 0.9})
	k.cyl(0.034, 0.02, Vector3(0, 0.025, 0), BODY, {"top": 0.043, "rough": 0.3})
	k.cyl(0.043, 0.03, Vector3(0, 0.05, 0), BODY, {"rough": 0.3})
	k.cyl(0.046, 0.034, Vector3(0, 0.08, 0), DARK, {"sides": 14})
	k.cyl(0.046, 0.014, Vector3(0, 0.104, 0), DARK, {"top": 0.026})
	k.cyl(0.021, 0.018, Vector3(0, 0.114, 0), SPOUT, {"top": 0.017})
	k.cyl(0.013, 0.02, Vector3(0, 0.127, 0), WHITE)
	k.cyl(0.019, 0.02, Vector3(0, 0.138, 0), SPOUT, {"top": 0.015})
	k.ring(0.034, 0.013, Vector3(-0.045, 0.08, 0.045), SPOUT, {"rot": Vector3(90, 225, 0)})
	k.cyl(0.0435, 0.02, Vector3(0, -0.052, 0), WHITE)
	k.cyl(0.0435, 0.02, Vector3(0, -0.108, 0), WHITE)
	k.nozzle(Vector3(0, 0.15, 0), Vector3.UP)
	k.wear()
	k.box(Vector3(0.04, 0.075, 0.014), Vector3(0.012, -0.08, 0.039), DARK, {"rot": Vector3(0, 14, 28)})
	k.box(Vector3(0.05, 0.02, 0.016), Vector3(-0.02, 0.05, 0.036), WHITE, {"rot": Vector3(0, -28, 24)})
	k.box(Vector3(0.022, 0.07, 0.014), Vector3(-0.03, -0.075, 0.028), WHITE, {"rot": Vector3(0, -46, -30)})
	k.box(Vector3(0.04, 0.012, 0.03), Vector3(-0.022, 0.1, 0.02), BODY, {"rot": Vector3(30, 30, 0)})
	k.solid_cyl(0.045, 0.24, Vector3(0, -0.016, 0))
	k.solid_cyl(0.025, 0.05, Vector3(0, 0.125, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(0, 0.0, 0.0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 7:
		var a := TAU * i / 7.0
		k.piece(Vector3(0.045, 0.08 + 0.02 * (i % 3), 0.008), Vector3(sin(a) * 0.05, -0.08 + 0.03 * (i % 3), cos(a) * 0.05), WHITE if i == 1 else BODY, {"rot": Vector3(-12, rad_to_deg(a), 12), "rough": 0.3})
	k.piece(Vector3(0.075, 0.035, 0.075), Vector3(0.01, 0.07, 0), DARK, {"rot": Vector3(12, 20, 10)})
	k.piece(Vector3(0.035, 0.05, 0.035), Vector3(0.03, 0.12, 0.02), SPOUT, {"rot": Vector3(30, 0, -35)})
