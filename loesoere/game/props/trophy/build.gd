extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const GOLD := Color(0.92, 0.6, 0.1)
const DEEP := Color(0.36, 0.19, 0.03)
const RED := Color(0.78, 0.08, 0.08)
const BLACK := Color(0.07, 0.06, 0.07)
const SHINE := {"metal": 0.3, "rough": 0.25}
## One ear of the cup, from the rim and round to its bottom.
const EAR: Array[Vector2] = [Vector2(0.085, 0.165), Vector2(0.135, 0.185), Vector2(0.172, 0.155), Vector2(0.172, 0.105), Vector2(0.14, 0.06), Vector2(0.095, 0.04), Vector2(0.055, 0.045)]

static func build(k: PropKit) -> void:
	k.box(Vector3(0.17, 0.035, 0.17), Vector3(0, -0.205, 0), BLACK, {"bevel": 0.008, "rough": 0.3})
	k.box(Vector3(0.13, 0.05, 0.13), Vector3(0, -0.165, 0), BLACK, {"bevel": 0.008, "rough": 0.3})
	k.box(Vector3(0.09, 0.032, 0.012), Vector3(0, -0.165, 0.067), GOLD, {"bevel": 0.003, "metal": 0.3})
	k.cyl(0.055, 0.03, Vector3(0, -0.125, 0), GOLD, {"top": 0.022, "metal": 0.3, "rough": 0.25})
	k.cyl(0.017, 0.12, Vector3(0, -0.06, 0), GOLD, SHINE)
	k.ring(0.032, 0.02, Vector3(0, -0.012, 0), GOLD, SHINE)
	# the bowl, its rim, and the dark inside
	k.ball(0.074, Vector3(0, 0.06, 0), GOLD, SHINE)
	k.cyl(0.073, 0.14, Vector3(0, 0.125, 0), GOLD, {"top": 0.108, "metal": 0.3, "rough": 0.25})
	k.ring(0.118, 0.024, Vector3(0, 0.196, 0), GOLD.lightened(0.25), SHINE)
	k.cyl(0.099, 0.012, Vector3(0, 0.188, 0), GOLD.darkened(0.42), {"rough": 0.4})
	k.cyl(0.066, 0.012, Vector3(0, 0.19, 0.014), GOLD.darkened(0.72), {"rough": 0.4})
	for s: float in [1.0, -1.0]:
		for i in EAR.size() - 1:
			k.rod(Vector3(EAR[i].x * s, EAR[i].y, 0), Vector3(EAR[i + 1].x * s, EAR[i + 1].y, 0), 0.0125, GOLD, SHINE)
			k.ball(0.0125, Vector3(EAR[i + 1].x * s, EAR[i + 1].y, 0), GOLD, SHINE)
	# first prize
	k.cyl(0.045, 0.02, Vector3(0, 0.125, 0.088), RED, {"rot": Vector3(104, 0, 0)})
	k.box(Vector3(0.02, 0.055, 0.014), Vector3(0, 0.125, 0.098), GOLD.lightened(0.5), {"rot": Vector3(14, 0, 0), "bevel": 0.002})
	k.box(Vector3(0.03, 0.016, 0.014), Vector3(-0.008, 0.144, 0.102), GOLD.lightened(0.5), {"rot": Vector3(14, 0, 32), "bevel": 0.002})
	k.wear()
	# dents in the bowl, a piece out of the rim, a corner off the foot
	k.ball(0.04, Vector3(-0.055, 0.115, 0.06), GOLD.darkened(0.5), {"squash": Vector3(1, 1.3, 0.45), "rot": Vector3(0, -42, 0), "rough": 0.4})
	k.ball(0.03, Vector3(0.075, 0.09, 0.035), GOLD.darkened(0.5), {"squash": Vector3(0.45, 1.2, 1), "rot": Vector3(0, -25, 0), "rough": 0.4})
	for t: Array in [[52.0, 0.075], [120.0, 0.05], [-20.0, 0.045]]:
		k.box(Vector3(t[1], 0.03, 0.034), Vector3(0, 0.196, 0.107).rotated(Vector3.UP, deg_to_rad(t[0])), DEEP, {"rot": Vector3(16, t[0], 12)})
	k.box(Vector3(0.06, 0.022, 0.06), Vector3(-0.07, -0.193, 0.07), Color(0.62, 0.58, 0.52), {"rot": Vector3(0, 45, 14)})
	k.solid_cyl(0.11, 0.2, Vector3(0, 0.105, 0))
	k.solid_box(Vector3(0.34, 0.15, 0.03), Vector3(0, 0.11, 0))
	k.solid_box(Vector3(0.17, 0.08, 0.17), Vector3(0, -0.18, 0))
	k.solid_cyl(0.025, 0.16, Vector3(0, -0.07, 0))
	k.grip_a(Vector3(0, -0.065, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.17, 0.05, 0.17), Vector3(0, -0.2, 0), BLACK, {"rough": 0.3})
	k.piece(Vector3(0.05, 0.12, 0.05), Vector3(0.02, -0.07, 0), GOLD, {"rot": Vector3(0, 0, 18), "metal": 0.3})
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.12, 0.16, 0.016), Vector3(sin(a) * 0.09, 0.1, cos(a) * 0.09), [GOLD, GOLD.lightened(0.2)][i % 2], {"rot": Vector3(-12, rad_to_deg(a), 8), "metal": 0.3})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.09, 0.025, 0.025), Vector3(0.17 * s, 0.17, 0), GOLD, {"rot": Vector3(0, 0, 10), "metal": 0.3})
		k.piece(Vector3(0.025, 0.1, 0.025), Vector3(0.2 * s, 0.1, 0), GOLD, {"rot": Vector3(0, 0, 14 * s), "metal": 0.3})
