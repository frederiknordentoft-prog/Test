extends RefCounted
const BITE := 0.95
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"soup_kettle_ladle"]
const LADLE := preload("res://props/soup_kettle_ladle/build.gd")
const BLACK := Color(0.09, 0.09, 0.1)
const STEEL := Color(0.78, 0.79, 0.8)
const SOUP := Color(0.95, 0.4, 0.05)
const CREAM := Color(0.98, 0.94, 0.82)
const PARSLEY := Color(0.2, 0.5, 0.12)
const LABEL := Color(0.96, 0.9, 0.74)
const RED := Color(0.8, 0.12, 0.08)

## The black electric kettle of the lunch buffet, its lid tipped back and the ladle in the soup.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.cyl(0.135, 0.045, Vector3(0, -0.225, 0), Color(0.3, 0.31, 0.33))
	k.cyl(0.14, 0.09, Vector3(0, -0.16, 0), BLACK, {"top": 0.185, "rough": 0.4})
	k.cyl(0.185, 0.09, Vector3(0, -0.07, 0), BLACK, {"rough": 0.4})
	k.cyl(0.185, 0.06, Vector3(0, 0.005, 0), BLACK, {"top": 0.17, "rough": 0.4})
	k.cyl(0.176, 0.03, Vector3(0, 0.035, 0), STEEL, {"metal": 0.6, "rough": 0.3})
	k.ring(0.188, 0.034, Vector3(0, 0.05, 0), STEEL, {"metal": 0.6, "rough": 0.3})
	k.cyl(0.156, 0.01, Vector3(0, 0.05, 0), SOUP, {"rough": 0.35})
	# cream, parsley and carrot on top of it
	k.ring(0.075, 0.022, Vector3(-0.045, 0.052, 0.03), CREAM)
	k.ball(0.02, Vector3(-0.045, 0.054, 0.03), CREAM, {"squash": Vector3(1, 0.4, 1)})
	for i in 5:
		var a := 1.1 + i * 1.3
		k.box(Vector3(0.03, 0.012, 0.022), Vector3(sin(a) * 0.115, 0.058, cos(a) * 0.115), PARSLEY, {"rot": Vector3(0, 55 * i, 0), "rough": 0.8})
	LADLE.ladle(k, Vector3(0.05, 0.03, 0.0), Vector3(0.17, 0.27, 0.05))
	# the lid
	k.cyl(0.172, 0.02, Vector3(0, 0.205, -0.213), STEEL, {"rot": Vector3(-104, 0, 0), "metal": 0.6, "rough": 0.3})
	k.cyl(0.15, 0.035, Vector3(0, 0.21, -0.236), STEEL.darkened(0.12), {"rot": Vector3(-104, 0, 0), "top": 0.07, "metal": 0.6, "rough": 0.3})
	k.cyl(0.125, 0.006, Vector3(0, 0.205, -0.202), STEEL.darkened(0.25), {"rot": Vector3(-104, 0, 0), "metal": 0.6, "rough": 0.3})
	k.box(Vector3(0.13, 0.05, 0.05), Vector3(0, 0.045, -0.195), BLACK, {"rough": 0.8})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.034, 0.1), Vector3(s * 0.205, -0.02, 0), BLACK, {"bevel": 0.012, "rough": 0.8})
		k.box(Vector3(0.03, 0.03, 0.12), Vector3(s * 0.232, -0.02, 0), RED, {"bevel": 0.01, "rough": 0.8})
	# a bowl that steams, on the label
	k.box(Vector3(0.17, 0.13, 0.02), Vector3(-0.02, -0.075, 0.18), LABEL, {"bevel": 0.006, "rough": 0.8})
	k.box(Vector3(0.1, 0.026, 0.02), Vector3(-0.02, -0.09, 0.185), RED, {"bevel": 0.004, "rough": 0.8})
	k.box(Vector3(0.06, 0.024, 0.02), Vector3(-0.02, -0.112, 0.185), RED, {"bevel": 0.004, "rough": 0.8})
	for i in 3:
		k.box(Vector3(0.016, 0.04, 0.02), Vector3(-0.052 + 0.032 * i, -0.045, 0.185), RED, {"rot": Vector3(0, 0, -16), "bevel": 0.004, "rough": 0.8})
	k.cyl(0.026, 0.03, Vector3(0.105, -0.075, 0.155), STEEL, {"rot": Vector3(90, 34, 0), "metal": 0.6, "rough": 0.3})
	k.wear()
	k.box(Vector3(0.05, 0.1, 0.02), Vector3(0.1, -0.05, 0.155), Color(0.5, 0.5, 0.52), {"rot": Vector3(0, 33, 28), "rough": 0.8})
	k.box(Vector3(0.05, 0.13, 0.02), Vector3(-0.12, -0.02, 0.137), SOUP, {"rot": Vector3(-4, -42, 0), "rough": 0.8})
	k.box(Vector3(0.2, 0.026, 0.01), Vector3(-0.02, 0.22, -0.196), Color(0.2, 0.2, 0.22), {"rot": Vector3(-14, 0, 34), "rough": 0.8})
	k.box(Vector3(0.1, 0.022, 0.05), Vector3(0.1, 0.066, 0.13), Color(0.2, 0.2, 0.22), {"rot": Vector3(0, 38, 10), "rough": 0.8})
	k.solid_cyl(0.18, 0.31, Vector3(0, -0.09, 0))
	k.solid_box(Vector3(0.3, 0.3, 0.05), Vector3(0, 0.22, -0.22), Vector3(-14, 0, 0))
	k.solid_box(Vector3(0.48, 0.05, 0.12), Vector3(0, -0.02, 0))
	k.center_of_mass(Vector3(0, -0.08, 0))
	k.grip_a(Vector3(-0.225, -0.02, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.225, -0.02, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))
	k.part(1, Vector3(0.12, 0.15, 0.04), Vector3(0, 0, -28))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.17, 0.17 + 0.03 * (i % 2), 0.018), Vector3(sin(a) * 0.17, -0.08, cos(a) * 0.17), BLACK, {"rot": Vector3(12, rad_to_deg(a), 10 * (i % 3) - 10), "rough": 0.4})
	k.piece(Vector3(0.28, 0.02, 0.26), Vector3(0.02, 0.2, -0.24), STEEL, {"rot": Vector3(40, 20, 0), "metal": 0.6, "rough": 0.3})
	k.piece(Vector3(0.16, 0.12, 0.02), Vector3(-0.04, -0.05, 0.26), LABEL, {"rot": Vector3(-50, 12, 0)})
	k.piece(Vector3(0.2, 0.03, 0.17), Vector3(0, -0.02, 0.02), SOUP, {"rot": Vector3(0, 25, 0)})
	k.piece(Vector3(0.03, 0.03, 0.12), Vector3(0.27, -0.05, 0.1), RED)
