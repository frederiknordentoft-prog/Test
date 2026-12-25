extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.GLASS
const OIL := Color(0.62, 0.52, 0.03)
const GLASS := Color(0.86, 0.9, 0.68)
const CAP := Color(0.1, 0.34, 0.14)
const LABEL := Color(0.96, 0.95, 0.88)
const OLIVE := Color(0.36, 0.5, 0.1)
const LEAF := Color(0.12, 0.38, 0.16)

## Square and golden with olives on the label, where the wine is round and dark. He has it by the neck, the bottom out.
static func build(k: PropKit) -> void:
	k.cyl(0.054, 0.034, Vector3(0, 0.052, 0), OIL, {"top": 0.036, "rough": 0.13})          # a box and a round shape never share a surface: the boxes would be lost
	k.box(Vector3(0.106, 0.215, 0.106), Vector3(0, -0.068, 0), OIL, {"bevel": 0.02, "rough": 0.12})
	k.box(Vector3(0.112, 0.022, 0.112), Vector3(0, -0.155, 0), OIL.darkened(0.3), {"bevel": 0.01, "rough": 0.12})
	k.cyl(0.036, 0.022, Vector3(0, 0.08, 0), GLASS, {"top": 0.02, "rough": 0.1})
	k.cyl(0.018, 0.05, Vector3(0, 0.11, 0), GLASS, {"rough": 0.1})
	k.cyl(0.025, 0.044, Vector3(0, 0.148, 0), CAP)
	k.ring(0.029, 0.012, Vector3(0, 0.127, 0), CAP.lightened(0.15))
	k.cyl(0.015, 0.022, Vector3(0, 0.18, 0), CAP.lightened(0.15), {"top": 0.01})
	# the ear at the neck of a jug of oil
	var ear: Array[Vector3] = [Vector3(-0.016, 0.121, 0), Vector3(-0.052, 0.121, 0), Vector3(-0.07, 0.096, 0), Vector3(-0.064, 0.064, 0), Vector3(-0.04, 0.042, 0)]
	for i in 4:
		k.rod(ear[i], ear[i + 1], 0.0105, GLASS.darkened(0.08), {"rough": 0.1})
		k.ball(0.0105, ear[i + 1], GLASS.darkened(0.08), {"rough": 0.1})
	for turn: float in [0.0, 90.0, 180.0, 270.0]:
		var b := Basis(Vector3.UP, deg_to_rad(turn))
		k.box(Vector3(0.072, 0.105, 0.008), b * Vector3(0, -0.068, 0.052), LABEL, {"rot": Vector3(0, turn, 0), "bevel": 0.002})
		k.box(Vector3(0.072, 0.02, 0.01), b * Vector3(0, -0.114, 0.052), CAP, {"rough": 0.76, "rot": Vector3(0, turn, 0), "bevel": 0.002})
		k.ball(0.021, b * Vector3(-0.012, -0.08, 0.056), OLIVE, {"squash": Vector3(0.8, 1.15, 0.35), "rot": Vector3(0, turn, 20), "rough": 0.4})
		k.ball(0.021, b * Vector3(0.018, -0.068, 0.056), OLIVE.lightened(0.12), {"squash": Vector3(0.8, 1.15, 0.35), "rot": Vector3(0, turn, -18), "rough": 0.4})
		for s: float in [1.0, -1.0]:
			k.ball(0.022, b * Vector3(0.002 + s * 0.016, -0.034, 0.056), LEAF, {"squash": Vector3(1, 0.42, 0.25), "rot": Vector3(0, turn, s * 24)})
	k.solid_box(Vector3(0.108, 0.22, 0.108), Vector3(0, -0.068, 0))
	k.solid_cyl(0.026, 0.145, Vector3(0, 0.115, 0))
	k.center_of_mass(Vector3(0, -0.06, 0))
	k.grip_a(Vector3(0, 0.112, 0), Vector3(0, -1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var a := TAU * i / 6.0
		k.piece(Vector3(0.06, 0.07 + 0.02 * (i % 3), 0.01), Vector3(sin(a) * 0.055, -0.1 + 0.05 * (i % 3), cos(a) * 0.055), OIL if i % 3 else GLASS, {"rot": Vector3(14 * (i % 3), rad_to_deg(a), 16), "rough": 0.12})
	k.piece(Vector3(0.09, 0.1, 0.008), Vector3(0.01, -0.06, 0.075), LABEL, {"rot": Vector3(-12, 8, 9)})
	k.piece(Vector3(0.034, 0.046, 0.022), Vector3(0.0, -0.05, 0.09), OLIVE, {"rot": Vector3(-12, 8, 40)})
	k.piece(Vector3(0.05, 0.04, 0.05), Vector3(0.03, 0.14, 0), CAP, {"rot": Vector3(0, 0, 30)})
	k.piece(Vector3(0.034, 0.07, 0.034), Vector3(-0.02, 0.09, 0), GLASS, {"rot": Vector3(0, 0, 24), "rough": 0.1})
