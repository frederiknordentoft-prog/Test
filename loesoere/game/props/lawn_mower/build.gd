extends RefCounted
const BITE := 1.3
const TEARS := 1.5
const MAT := Defs.Mat.METAL
const Cone := preload("res://props/traffic_cone/build.gd")
const GREEN := Color(0.12, 0.62, 0.14)
const DARK := Color(0.11, 0.12, 0.13)
const YELLOW := Color(0.98, 0.82, 0.08)
const STEEL := Color(0.68, 0.7, 0.74)
const RED := Color(0.86, 0.12, 0.07)
const G := -0.47                       ## the floor under it
const PAINT := {"rough": 0.4}

## Its front to -Z: a green deck on four wheels with a motor on it, a bag behind, and a long handle back up to whoever shoves it.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.52, 0.13, 0.56), Vector3(0, G + 0.17, -0.12), GREEN, {"bevel": 0.045}.merged(PAINT))
	k.box(Vector3(0.46, 0.05, 0.03), Vector3(0, G + 0.14, -0.405), YELLOW, {"bevel": 0.01})
	for i in 5:                        # teeth in front, so it is seen which way it goes
		k.box(Vector3(0.05, 0.05, 0.05), Vector3(-0.18 + 0.09 * i, G + 0.09, -0.4), STEEL, {"rot": Vector3(45, 0, 0), "bevel": 0.004, "metal": 0.3})
	k.box(Vector3(0.26, 0.15, 0.28), Vector3(0, G + 0.3, -0.14), DARK, {"bevel": 0.03})
	k.cyl(0.1, 0.05, Vector3(0, G + 0.4, -0.14), RED, {"top": 0.085, "rough": 0.4})
	k.cyl(0.03, 0.03, Vector3(0, G + 0.435, -0.14), DARK)
	k.rod(Vector3(0.13, G + 0.28, -0.16), Vector3(0.2, G + 0.28, -0.16), 0.035, STEEL, {"metal": 0.3})
	k.box(Vector3(0.36, 0.22, 0.24), Vector3(0, G + 0.27, 0.26), YELLOW.darkened(0.1), {"rot": Vector3(-12, 0, 0), "bevel": 0.04, "rough": 0.9})
	for x: float in [-0.29, 0.29]:
		for z: float in [-0.32, 0.12]:
			k.cyl(0.095, 0.055, Vector3(x, G + 0.095, z), DARK, {"rot": Vector3(0, 0, 90), "rough": 0.9})
			k.cyl(0.05, 0.062, Vector3(x, G + 0.095, z), YELLOW, {"rot": Vector3(0, 0, 90)})
	for x: float in [-0.2, 0.2]:
		k.rod(Vector3(x, G + 0.2, 0.12), Vector3(x, 0.4, 0.5), 0.015, DARK)
	k.rod(Vector3(-0.22, 0.4, 0.5), Vector3(0.22, 0.4, 0.5), 0.02, RED)
	k.rod(Vector3(-0.2, 0.15, 0.32), Vector3(0.2, 0.15, 0.32), 0.012, DARK)
	k.motor("motor", Vector3(0.21, G + 0.28, -0.16), Vector3(1, 0.3, 0))
	k.wear()
	k.box(Vector3(0.14, 0.012, 0.1), Vector3(-0.17, G + 0.238, -0.28), GREEN.darkened(0.55), {"rot": Vector3(0, 25, 0)})
	k.box(Vector3(0.1, 0.012, 0.12), Vector3(0.18, G + 0.238, 0.02), GREEN.darkened(0.55), {"rot": Vector3(0, -15, 0)})
	k.solid_box(Vector3(0.6, 0.21, 0.6), Vector3(0, G + 0.13, -0.11))
	k.solid_box(Vector3(0.3, 0.2, 0.55), Vector3(0, G + 0.33, 0.02))
	k.solid_box(Vector3(0.44, 0.05, 0.62), Vector3(0, 0.11, 0.33), Vector3(-52, 0, 0))
	k.center_of_mass(Vector3(0, G + 0.12, -0.1))
	k.grip_a(Vector3(0.17, 0.4, 0.5), Vector3(-1, 0.35, 0), Vector3(0, -0.4, -1))
	k.grip_b(Vector3(-0.17, 0.4, 0.5), Vector3(1, 0.35, 0), Vector3(0, -0.4, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.3, 0.12, 0.5), Vector3(-0.16, G + 0.12, -0.12), GREEN, PAINT)
	k.piece(Vector3(0.22, 0.1, 0.4), Vector3(0.18, G + 0.12, -0.1), GREEN.darkened(0.15), PAINT)
	k.piece(Vector3(0.22, 0.14, 0.24), Vector3(0.0, G + 0.3, -0.14), DARK)
	k.piece(Vector3(0.3, 0.14, 0.2), Vector3(0, G + 0.2, 0.3), YELLOW.darkened(0.1))
	k.piece(Vector3(0.44, 0.03, 0.03), Vector3(0, 0.3, 0.45), RED)
	for i in 4:
		Cone.chunk(k, Vector3(-0.35 + 0.23 * i, G + 0.05, 0.1 - 0.12 * (i % 2)), Vector3(0, 30 * i, 0), func(o: PropKit) -> void:
			o.cyl(0.095, 0.055, Vector3.ZERO, DARK, {"rough": 0.9})
			o.cyl(0.05, 0.062, Vector3.ZERO, YELLOW))
