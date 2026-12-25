extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.METAL
const RED := Color(0.86, 0.07, 0.05)
const BLACK := Color(0.07, 0.07, 0.08)
const STEEL := Color(0.82, 0.84, 0.86)
const WATER := Color(0.25, 0.7, 0.95)

## An electric one: on its round base, a short wide beak at the rim to +X, a big handle to -X, a window that shows the water.
static func build(k: PropKit) -> void:
	k.cyl(0.122, 0.022, Vector3(0, -0.119, 0), BLACK, {"top": 0.114, "sides": 24})
	k.cyl(0.103, 0.016, Vector3(0, -0.1, 0), STEEL, {"metal": 0.6, "rough": 0.25, "sides": 24})
	k.cyl(0.1, 0.15, Vector3(0, -0.02, 0), RED, {"top": 0.074, "sides": 24, "rough": 0.25})
	k.ball(0.074, Vector3(0, 0.055, 0), RED, {"squash": Vector3(1, 0.5, 1), "rough": 0.25})
	k.ring(0.066, 0.016, Vector3(0, 0.077, 0), STEEL, {"metal": 0.6, "rough": 0.25})
	k.cyl(0.054, 0.02, Vector3(0, 0.086, 0), BLACK, {"top": 0.042})
	k.cyl(0.01, 0.02, Vector3(0, 0.102, 0), STEEL, {"metal": 0.6})
	k.ball(0.02, Vector3(0, 0.12, 0), BLACK)
	# the spout
	k.rod(Vector3(0.035, 0.0, 0), Vector3(0.118, 0.074, 0), 0.056, RED, {"top": 0.024, "rough": 0.25})
	k.rod(Vector3(0.055, 0.052, 0), Vector3(0.122, 0.085, 0), 0.034, BLACK, {"top": 0.016})
	# the handle
	var way: Array[Vector3] = [Vector3(-0.05, 0.075, 0), Vector3(-0.115, 0.105, 0), Vector3(-0.16, 0.08, 0), Vector3(-0.168, -0.02, 0), Vector3(-0.15, -0.065, 0), Vector3(-0.09, -0.075, 0)]
	for i in 5:
		k.rod(way[i], way[i + 1], 0.018, BLACK, {"rough": 0.4})
		k.ball(0.018, way[i + 1], BLACK, {"rough": 0.4})
	k.box(Vector3(0.03, 0.022, 0.03), Vector3(-0.125, 0.123, 0), WATER, {"rot": Vector3(0, 0, -10), "glow": 0.6})
	# the window
	k.box(Vector3(0.034, 0.12, 0.014), Vector3(-0.01, -0.02, 0.087), STEEL, {"rot": Vector3(-10, -6, 0), "bevel": 0.005})
	k.box(Vector3(0.022, 0.07, 0.014), Vector3(-0.01, -0.038, 0.093), WATER, {"rot": Vector3(-10, -6, 0), "bevel": 0.003})
	k.wear()
	k.ball(0.036, Vector3(0.052, -0.01, 0.064), RED.darkened(0.65), {"squash": Vector3(1.1, 1.3, 0.35), "rot": Vector3(-10, 40, 24)})
	k.ball(0.03, Vector3(-0.045, 0.058, 0.04), RED.darkened(0.65), {"squash": Vector3(1.3, 0.35, 0.9), "rot": Vector3(40, -45, 0)})
	for i in 2:
		k.box(Vector3(0.07 - 0.02 * i, 0.012, 0.012), Vector3(-0.056 + 0.006 * i, -0.012 - 0.028 * i, 0.069 + 0.004 * i), STEEL, {"rot": Vector3(-10, -38, 38)})
	k.solid_cyl(0.104, 0.1, Vector3(0, -0.08, 0))
	k.solid_cyl(0.084, 0.13, Vector3(0, 0.03, 0))
	k.solid_box(Vector3(0.09, 0.2, 0.036), Vector3(-0.13, 0.01, 0))
	k.solid_box(Vector3(0.08, 0.06, 0.05), Vector3(0.085, 0.05, 0), Vector3(0, 0, 42))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-0.165, 0.02, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var a := TAU * i / 6.0
		k.piece(Vector3(0.09, 0.1 + 0.02 * (i % 3), 0.01), Vector3(sin(a) * 0.11, 0.01 * (i % 3), cos(a) * 0.11), RED, {"rot": Vector3(-60, rad_to_deg(a), 12 * i), "rough": 0.25})
	k.piece(Vector3(0.06, 0.08, 0.05), Vector3(0.22, 0.0, 0.03), RED, {"rot": Vector3(75, -40, 0), "rough": 0.25})
	k.piece(Vector3(0.036, 0.18, 0.036), Vector3(-0.21, 0.0, 0.02), BLACK, {"rot": Vector3(75, 25, 0)})
	k.piece(Vector3(0.09, 0.025, 0.09), Vector3(0.0, 0.07, 0.01), BLACK, {"rot": Vector3(15, 20, 0)})
	k.piece(Vector3(0.17, 0.024, 0.17), Vector3(0, -0.04, -0.01), STEEL, {"rot": Vector3(0, 15, 0), "metal": 0.6, "rough": 0.25})
	k.piece(Vector3(0.024, 0.09, 0.016), Vector3(0.06, 0.03, 0.17), WATER, {"rot": Vector3(70, 40, 0)})
