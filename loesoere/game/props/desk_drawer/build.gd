extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.WOOD
const WALNUT := Color(0.42, 0.24, 0.13)       ## the front, as the desk it came out of
const PLY := Color(0.86, 0.74, 0.55)
const STEEL := Color(0.74, 0.76, 0.8)
const RED := Color(0.86, 0.1, 0.08)
const YELLOW := Color(0.98, 0.85, 0.25)
const GREEN := Color(0.15, 0.6, 0.3)
const DARK := Color(0.12, 0.12, 0.14)

## Pulled right out of the desk with everything in it: the high front with its handle to +Z, the runners on its sides.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.42, 0.016, 0.48), Vector3(0, -0.07, -0.02), PLY.darkened(0.12), {"bevel": 0.003})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.02, 0.13, 0.48), Vector3(0.21 * s, -0.015, -0.02), PLY, {"bevel": 0.004})
		k.box(Vector3(0.018, 0.034, 0.54), Vector3(0.228 * s, -0.03, -0.05), STEEL, {"metal": 0.3, "rough": 0.35, "bevel": 0.004})
		k.cyl(0.02, 0.018, Vector3(0.228 * s, -0.03, -0.32), DARK, {"rot": Vector3(0, 0, 90)})
	k.box(Vector3(0.42, 0.13, 0.02), Vector3(0, -0.015, -0.25), PLY, {"bevel": 0.004})
	k.box(Vector3(0.54, 0.21, 0.03), Vector3(0, 0, 0.235), WALNUT, {"bevel": 0.008, "rough": 0.5})
	k.box(Vector3(0.47, 0.14, 0.008), Vector3(0, 0, 0.252), WALNUT.lightened(0.12), {"bevel": 0.003, "rough": 0.5})
	# the bow handle and the lock
	k.rod(Vector3(-0.1, 0.0, 0.295), Vector3(0.1, 0.0, 0.295), 0.013, STEEL, {"metal": 0.3, "rough": 0.3})
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.1 * s, 0.0, 0.25), Vector3(0.1 * s, 0.0, 0.3), 0.013, STEEL, {"metal": 0.3, "rough": 0.3})
	k.cyl(0.016, 0.01, Vector3(0, 0.065, 0.257), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.3})
	# the pen tray, and what lies about in the rest
	k.box(Vector3(0.4, 0.05, 0.012), Vector3(0, -0.035, -0.02), PLY.darkened(0.25), {"bevel": 0.003})
	k.box(Vector3(0.012, 0.05, 0.22), Vector3(0.05, -0.035, -0.13), PLY.darkened(0.25), {"bevel": 0.003})
	for i in 5:
		k.rod(Vector3(-0.17 + 0.012 * i, -0.045, 0.04 + 0.03 * i), Vector3(0.02 + 0.02 * (i % 3), -0.045, 0.03 + 0.03 * i), 0.01, [RED, YELLOW, GREEN, RED, DARK][i])
	k.cyl(0.036, 0.024, Vector3(0.14, -0.045, 0.08), DARK)
	k.cyl(0.02, 0.028, Vector3(0.14, -0.045, 0.08), Color(0.95, 0.95, 0.93))
	k.box(Vector3(0.085, 0.035, 0.085), Vector3(0.13, -0.043, -0.08), YELLOW, {"rough": 0.9, "rot": Vector3(0, 14, 0), "bevel": 0.003})
	k.box(Vector3(0.075, 0.03, 0.075), Vector3(0.125, -0.045, -0.185), Color(0.95, 0.4, 0.6), {"rot": Vector3(0, -10, 0), "bevel": 0.003})
	k.box(Vector3(0.14, 0.012, 0.19), Vector3(-0.1, -0.056, -0.135), Color(0.96, 0.96, 0.94), {"rot": Vector3(0, 8, 0), "bevel": 0.002})
	# scissors on the paper: two red eyes and two blades
	for s: float in [1.0, -1.0]:
		k.ring(0.032, 0.012, Vector3(-0.1 + 0.03 * s, -0.04, -0.08), RED)
		k.rod(Vector3(-0.1 + 0.018 * s, -0.04, -0.105), Vector3(-0.1 - 0.02 * s, -0.04, -0.22), 0.009, STEEL, {"top": 0.003})
	k.wear()
	k.box(Vector3(0.1, 0.07, 0.034), Vector3(0.238, 0.079, 0.236), PLY, {"rot": Vector3(0, 0, -42), "bevel": 0.004})
	for c: Array in [[Vector3(-0.12, 0.02, 0.255), 0.24, 62.0], [Vector3(-0.17, -0.02, 0.255), 0.13, -20.0], [Vector3(0.14, -0.03, 0.255), 0.2, -48.0]]:
		k.box(Vector3(c[1], 0.02, 0.012), c[0], PLY, {"rot": Vector3(0, 0, c[2]), "bevel": 0.002})
	k.box(Vector3(0.12, 0.012, 0.036), Vector3(-0.17, 0.106, 0.235), PLY, {"rot": Vector3(0, 0, 4), "bevel": 0.002})
	k.box(Vector3(0.028, 0.02, 0.13), Vector3(-0.21, 0.046, -0.12), DARK, {"rot": Vector3(9, 0, 0)})
	k.solid_box(Vector3(0.46, 0.13, 0.52), Vector3(0, -0.02, -0.03))
	k.solid_box(Vector3(0.54, 0.21, 0.05), Vector3(0, 0, 0.24))
	k.grip_a(Vector3(-0.238, -0.03, -0.2), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.238, -0.03, -0.2), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.3, 0.2, 0.03), Vector3(-0.13, 0, 0.24), WALNUT, {"rot": Vector3(0, 0, 6)})
	k.piece(Vector3(0.22, 0.18, 0.03), Vector3(0.16, -0.01, 0.26), WALNUT, {"rot": Vector3(0, 14, -10)})
	k.piece(Vector3(0.02, 0.13, 0.46), Vector3(-0.22, 0, -0.03), PLY)
	k.piece(Vector3(0.02, 0.13, 0.44), Vector3(0.23, 0, -0.04), PLY, {"rot": Vector3(0, 10, 0)})
	k.piece(Vector3(0.2, 0.016, 0.42), Vector3(-0.09, -0.06, -0.03), PLY.darkened(0.12), {"rot": Vector3(0, 5, 0)})
	k.piece(Vector3(0.18, 0.016, 0.4), Vector3(0.11, -0.05, -0.05), PLY.darkened(0.12), {"rot": Vector3(0, -8, 5)})
	k.piece(Vector3(0.4, 0.12, 0.02), Vector3(0, 0, -0.29), PLY)
	for i in 4:
		k.piece(Vector3(0.18, 0.02, 0.02), Vector3(-0.1 + 0.06 * i, 0.03, 0.05 * i - 0.08), [RED, YELLOW, GREEN, DARK][i], {"rot": Vector3(0, 40 * i, 0)})
