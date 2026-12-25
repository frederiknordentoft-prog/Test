extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.METAL
const STEEL := Color(0.78, 0.8, 0.82)
const DARK := Color(0.07, 0.07, 0.08)
const COPPER := Color(0.78, 0.4, 0.2)
const SHINE := {"metal": 0.7, "rough": 0.28, "sides": 28}

## Lies on its rim. He has it by the handle, so it is hollow side out before him.
static func build(k: PropKit) -> void:
	k.cyl(0.18, 0.012, Vector3(0, -0.044, 0), STEEL, SHINE)
	k.ring(0.187, 0.022, Vector3(0, -0.043, 0), COPPER, {"metal": 0.5, "rough": 0.35})
	k.cyl(0.165, 0.02, Vector3(0, -0.03, 0), STEEL, SHINE.merged({"top": 0.145}))
	k.cyl(0.145, 0.018, Vector3(0, -0.011, 0), STEEL.lightened(0.15), SHINE.merged({"top": 0.105}))
	k.cyl(0.105, 0.012, Vector3(0, 0.004, 0), STEEL.lightened(0.3), SHINE.merged({"top": 0.05}))
	k.cyl(0.05, 0.004, Vector3(0, 0.012, 0), STEEL.lightened(0.3), SHINE)
	k.ring(0.158, 0.02, Vector3(0, -0.056, 0), STEEL.darkened(0.35), {"metal": 0.6, "rough": 0.4})
	k.cyl(0.12, 0.006, Vector3(0, -0.052, 0), STEEL.darkened(0.25), SHINE)
	# the handle: two riveted feet, two legs and a thick black grip
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.045, 0.012, 0.05), Vector3(s * 0.082, 0.008, 0), DARK, {"rot": Vector3(0, 0, -s * 12), "rough": 0.74})
		k.rod(Vector3(s * 0.078, 0.008, 0), Vector3(s * 0.058, 0.048, 0), 0.013, DARK)
		k.ball(0.017, Vector3(s * 0.058, 0.048, 0), DARK)
	k.rod(Vector3(-0.058, 0.048, 0), Vector3(0.058, 0.048, 0), 0.018, DARK, {"rough": 0.5})
	k.cyl(0.014, 0.012, Vector3(0.06, 0.0, 0.1), DARK)
	k.wear()
	k.box(Vector3(0.08, 0.02, 0.05), Vector3(-0.09, -0.012, 0.09), STEEL.darkened(0.65), {"rot": Vector3(16, 40, 14), "rough": 0.74})
	k.box(Vector3(0.14, 0.012, 0.02), Vector3(0.03, -0.004, -0.09), STEEL.darkened(0.7), {"rot": Vector3(-10, 24, 0), "rough": 0.74})
	k.box(Vector3(0.05, 0.03, 0.04), Vector3(0.15, -0.035, 0.085), COPPER.darkened(0.6), {"rot": Vector3(12, -30, 24), "rough": 0.74})
	k.solid_cyl(0.18, 0.045, Vector3(0, -0.036, 0))
	k.solid_cyl(0.11, 0.04, Vector3(0, -0.005, 0))
	k.solid_box(Vector3(0.15, 0.04, 0.036), Vector3(0, 0.045, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(0, 0.048, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.13, 0.012, 0.1), Vector3(sin(a) * 0.11, 0.01 * (i % 3) - 0.02, cos(a) * 0.11), STEEL.darkened(0.15 * (i % 2)), {"rot": Vector3(14, rad_to_deg(a), 6), "metal": 0.6, "rough": 0.3})
	k.piece(Vector3(0.16, 0.036, 0.036), Vector3(0, 0.05, 0), DARK, {"rot": Vector3(0, 20, 8)})
	for i in 3:
		var a := TAU * i / 3.0 + 0.3
		k.piece(Vector3(0.17, 0.022, 0.022), Vector3(sin(a) * 0.19, -0.03, cos(a) * 0.19), COPPER, {"rot": Vector3(0, rad_to_deg(a), 0), "metal": 0.4})
