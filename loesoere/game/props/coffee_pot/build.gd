extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.GLASS
const COFFEE := Color(0.24, 0.1, 0.04)
const GLASS := Color(0.85, 0.94, 0.96)
const BLACK := Color(0.07, 0.07, 0.08)
const STEEL := Color(0.8, 0.82, 0.84)

## The glass one from under a coffee machine: round belly, half full, black collar with the handle on it.
static func build(k: PropKit) -> void:
	k.cyl(0.074, 0.012, Vector3(0, -0.104, 0), BLACK, {"sides": 24})
	k.cyl(0.076, 0.03, Vector3(0, -0.085, 0), COFFEE, {"top": 0.09, "sides": 24, "rough": 0.15})
	k.cyl(0.09, 0.05, Vector3(0, -0.045, 0), COFFEE, {"sides": 24, "rough": 0.15})
	k.cyl(0.09, 0.012, Vector3(0, -0.014, 0), Color(0.42, 0.21, 0.09), {"sides": 24, "top": 0.087, "rough": 0.2})
	k.cyl(0.094, 0.07, Vector3(0, 0.035, 0), GLASS, {"top": 0.062, "alpha": 0.3, "sides": 24, "rough": 0.05})
	for i in 3:
		k.box(Vector3(0.03 - 0.006 * i, 0.008, 0.006), Vector3(0.02, -0.07 + 0.028 * i, 0.092), Color.WHITE, {"bevel": 0.002, "rot": Vector3(0, 12, 0)})
	k.cyl(0.066, 0.026, Vector3(0, 0.078, 0), STEEL, {"metal": 0.6, "rough": 0.25, "sides": 24})
	k.cyl(0.062, 0.02, Vector3(0, 0.098, 0), GLASS, {"alpha": 0.5, "sides": 24})
	# the lip
	k.rod(Vector3(0.045, 0.075, 0), Vector3(0.1, 0.112, 0), 0.032, GLASS, {"top": 0.013, "alpha": 0.75, "rough": 0.05})
	k.cyl(0.052, 0.02, Vector3(-0.004, 0.108, 0), BLACK, {"top": 0.045})
	k.box(Vector3(0.045, 0.018, 0.03), Vector3(-0.055, 0.115, 0), BLACK, {"rot": Vector3(0, 0, -12), "rough": 0.6})
	# the handle
	var way: Array[Vector3] = [Vector3(-0.06, 0.08, 0), Vector3(-0.125, 0.09, 0), Vector3(-0.155, 0.06, 0), Vector3(-0.15, -0.04, 0), Vector3(-0.125, -0.07, 0)]
	for i in 4:
		k.rod(way[i], way[i + 1], 0.017, BLACK, {"rough": 0.4})
		k.ball(0.017, way[i + 1], BLACK, {"rough": 0.4})
	k.solid_cyl(0.092, 0.11, Vector3(0, -0.055, 0))
	k.solid_cyl(0.07, 0.12, Vector3(0, 0.06, 0))
	k.solid_box(Vector3(0.08, 0.19, 0.036), Vector3(-0.125, 0.01, 0))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-0.152, 0.01, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 9:
		var a := TAU * i / 9.0
		k.piece(Vector3(0.06 + 0.012 * (i % 3), 0.05 + 0.014 * (i % 2), 0.007), Vector3(sin(a) * 0.1, 0.01 * (i % 3), cos(a) * 0.1), GLASS.darkened(0.05) if i % 3 else COFFEE, {"rot": Vector3(-60, rad_to_deg(a), 25 * i), "rough": 0.05})
	k.piece(Vector3(0.13, 0.014, 0.13), Vector3(0, -0.03, 0), COFFEE, {"rough": 0.15})
	k.piece(Vector3(0.09, 0.02, 0.09), Vector3(0.02, 0.05, -0.03), BLACK, {"rot": Vector3(20, 20, 0)})
	k.piece(Vector3(0.034, 0.16, 0.034), Vector3(-0.19, 0.0, 0.02), BLACK, {"rot": Vector3(75, 25, 0)})
	k.piece(Vector3(0.12, 0.024, 0.02), Vector3(0.05, 0.02, 0.17), STEEL, {"rot": Vector3(0, 20, 0), "metal": 0.6, "rough": 0.25})
