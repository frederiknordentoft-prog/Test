extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.METAL
const Pot := preload("res://props/stock_pot/build.gd")
const IRON := Color(0.06, 0.06, 0.07)
const STEEL := Color(0.8, 0.81, 0.83)
const WOOD := Color(0.66, 0.33, 0.14)
const SHINE := {"metal": 0.5, "rough": 0.3}
const PAN := Vector3(-0.14, 0, 0)

## Lies on its bottom with the handle to +X. The bottom goes ahead when he strikes.
static func build(k: PropKit) -> void:
	k.cyl(0.118, 0.014, PAN + Vector3(0, -0.03, 0), STEEL, {"metal": 0.7, "rough": 0.3, "sides": 28})
	k.ring(0.085, 0.02, PAN + Vector3(0, -0.033, 0), STEEL.darkened(0.45), SHINE)
	Pot.wall(k, 28, Vector2(0.116, -0.032), Vector2(0.155, 0.026), 0.01, STEEL, SHINE, PAN)
	Pot.wall(k, 28, Vector2(0.108, -0.024), Vector2(0.148, 0.027), 0.006, IRON.lightened(0.06), {"rough": 0.45}, PAN)
	k.cyl(0.115, 0.008, PAN + Vector3(0, -0.02, 0), IRON, {"rough": 0.4, "sides": 28})
	k.ring(0.162, 0.016, PAN + Vector3(0, 0.028, 0), STEEL.lightened(0.3), SHINE)
	# the bracket, the riveted neck and the handle, which slants up
	k.box(Vector3(0.02, 0.035, 0.07), Vector3(0.017, 0.008, 0), STEEL.darkened(0.2), {"rot": Vector3(0, 0, -30), "metal": 0.6, "rough": 0.74})
	k.rod(Vector3(0.016, 0.008, 0), Vector3(0.09, 0.028, 0), 0.016, STEEL, {"top": 0.013, "metal": 0.7, "rough": 0.3})
	k.rod(Vector3(0.075, 0.024, 0), Vector3(0.1, 0.031, 0), 0.02, IRON)
	k.rod(Vector3(0.095, 0.03, 0), Vector3(0.2, 0.055, 0), 0.016, WOOD, {"top": 0.02, "rough": 0.5})
	k.rod(Vector3(0.195, 0.054, 0), Vector3(0.29, 0.074, 0), 0.02, WOOD, {"top": 0.017, "rough": 0.5})
	k.ball(0.019, Vector3(0.29, 0.074, 0), WOOD, {"rough": 0.5})
	k.ring(0.026, 0.012, Vector3(0.325, 0.08, 0), STEEL, {"metal": 0.7, "rough": 0.3, "rot": Vector3(0, 0, 12)})
	k.wear()
	for c: Array in [[Vector3(0.01, -0.014, 0.03), 0.16, 35.0], [Vector3(-0.03, -0.0135, -0.03), 0.12, 22.0], [Vector3(0.05, -0.013, -0.02), 0.09, 48.0]]:
		k.box(Vector3(c[1], 0.004, 0.014), PAN + (c[0] as Vector3), STEEL.darkened(0.45), {"rot": Vector3(0, c[2], 0), "rough": 0.74})
	k.box(Vector3(0.07, 0.035, 0.03), PAN + Vector3(-0.098, 0.022, 0.12), STEEL.darkened(0.6), {"rot": Vector3(20, -39, 8), "metal": 0.5, "rough": 0.74})
	k.box(Vector3(0.05, 0.016, 0.02), Vector3(0.17, 0.066, 0), IRON, {"rot": Vector3(0, 30, 13), "rough": 0.74})
	k.solid_cyl(0.15, 0.065, PAN + Vector3(0, -0.004, 0))
	k.solid_box(Vector3(0.34, 0.035, 0.035), Vector3(0.17, 0.045, 0), Vector3(0, 0, 13))
	k.center_of_mass(Vector3(-0.08, 0, 0))
	k.grip_a(Vector3(0.2, 0.054, 0), Vector3(-1, -0.22, 0), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.12, 0.014, 0.2), PAN + Vector3(-0.065, 0, 0), IRON, {"rot": Vector3(0, 8, 6), "rough": 0.4})
	k.piece(Vector3(0.1, 0.014, 0.17), PAN + Vector3(0.06, 0.01, 0.01), IRON, {"rot": Vector3(5, -12, -8), "rough": 0.4})
	for i in 5:
		var a := TAU * (i + 0.5) / 5.0
		k.piece(Vector3(0.13, 0.05, 0.014), PAN + Vector3(sin(a) * 0.155, 0.01 * (i % 3), cos(a) * 0.155), STEEL, {"rot": Vector3(-20, rad_to_deg(a) + 8 * (i % 2), 6), "metal": 0.4, "rough": 0.3})
	k.piece(Vector3(0.1, 0.03, 0.03), Vector3(0.05, 0.02, 0), STEEL, {"metal": 0.7, "rough": 0.3})
	k.piece(Vector3(0.21, 0.036, 0.036), Vector3(0.22, 0.05, 0.02), WOOD, {"rot": Vector3(0, 14, 10), "rough": 0.5})
