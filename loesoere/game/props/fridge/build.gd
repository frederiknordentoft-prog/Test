extends RefCounted
const BITE := 1.6
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"fridge_cheese", &"fridge_hatch"]
const WHITE := Color(0.84, 0.85, 0.85)
const SIDE := Color(0.7, 0.72, 0.73)
const DARK := Color(0.12, 0.12, 0.14)
const STEEL := Color(0.42, 0.44, 0.47)
const ICE := Color(0.25, 0.65, 0.95)
const FOOD: Array[Color] = [Color(0.85, 0.13, 0.1), Color(1.0, 0.76, 0.15), Color(0.25, 0.6, 0.25), Color(1.0, 0.5, 0.08), Color(0.95, 0.95, 0.92)]
const FRONT := 0.31

## 1.75 m, the freezer on top of the larder; what a family puts on a door sits on it.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.64, 1.7, 0.56), Vector3(0, 0.025, -0.035), SIDE, {"bevel": 0.03, "rough": 0.4})
	k.box(Vector3(0.6, 1.64, 0.02), Vector3(0, 0.03, 0.245), DARK)
	k.box(Vector3(0.6, 0.06, 0.5), Vector3(0, -0.845, -0.03), DARK)
	k.box(Vector3(0.64, 0.5, 0.065), Vector3(0, 0.62, FRONT - 0.035), WHITE, {"bevel": 0.025, "rough": 0.3})
	k.box(Vector3(0.64, 1.1, 0.065), Vector3(0, -0.205, FRONT - 0.035), WHITE, {"bevel": 0.025, "rough": 0.3})
	for h: Array in [[0.45, 0.72], [-0.2, 0.14]]:
		for y: float in [h[0] + 0.03, h[1] - 0.03]:
			k.rod(Vector3(-0.27, y, FRONT - 0.01), Vector3(-0.27, y, FRONT + 0.05), 0.013, STEEL, {"rough": 0.755})
		k.rod(Vector3(-0.27, h[0], FRONT + 0.05), Vector3(-0.27, h[1], FRONT + 0.05), 0.019, STEEL, {"metal": 0.5, "rough": 0.305})
	# frost on the freezer
	for i in 3:
		k.box(Vector3(0.17, 0.02, 0.008), Vector3(0.16, 0.72, FRONT), ICE, {"rot": Vector3(0, 0, 60 * i), "bevel": 0.002})
	# the grille and the hinges on top
	for i in 5:
		k.box(Vector3(0.34, 0.006, 0.02), Vector3(0, 0.876, -0.25 + 0.04 * i), DARK, {"bevel": 0.001})
	k.box(Vector3(0.09, 0.024, 0.09), Vector3(0.25, 0.882, 0.22), STEEL, {"bevel": 0.008})
	# a drawing, a list and magnets
	k.box(Vector3(0.2, 0.25, 0.006), Vector3(0.1, 0.03, FRONT), FOOD[1].lightened(0.45), {"rot": Vector3(0, 0, 5), "bevel": 0.001})
	k.box(Vector3(0.15, 0.05, 0.008), Vector3(0.11, -0.055, FRONT + 0.001), FOOD[2], {"rot": Vector3(0, 0, 5), "bevel": 0.001})
	k.box(Vector3(0.075, 0.07, 0.008), Vector3(0.09, 0.0, FRONT + 0.002), FOOD[0], {"rot": Vector3(0, 0, 5), "bevel": 0.001})
	k.cyl(0.024, 0.008, Vector3(0.15, 0.1, FRONT + 0.001), FOOD[3], {"rot": Vector3(90, 0, 0), "rough": 0.755})
	k.box(Vector3(0.12, 0.17, 0.006), Vector3(-0.1, -0.02, FRONT), Color.WHITE.darkened(0.15), {"rot": Vector3(0, 0, -6), "bevel": 0.001})
	for i in 3:
		k.box(Vector3(0.08, 0.014, 0.008), Vector3(-0.1, 0.02 - 0.04 * i, FRONT + 0.001), DARK, {"rot": Vector3(0, 0, -6), "bevel": 0.001})
	for m: Array in [[Vector3(0.09, 0.15, FRONT + 0.005), 0], [Vector3(-0.09, 0.06, FRONT + 0.005), 2], [Vector3(0.23, -0.18, FRONT + 0.005), 1], [Vector3(-0.02, 0.6, FRONT + 0.005), 0]]:
		k.cyl(0.022, 0.018, m[0], FOOD[m[1]], {"rot": Vector3(90, 0, 0), "rough": 0.755})
	# the cooling coil behind
	for i in 7:
		k.rod(Vector3(-0.24, -0.5 + 0.17 * i, -0.325), Vector3(0.24, -0.5 + 0.17 * i, -0.325), 0.011, DARK, {"rough": 0.755})
	for x: float in [-0.24, 0.24]:
		k.rod(Vector3(x, -0.52, -0.325), Vector3(x, 0.54, -0.325), 0.011, DARK, {"rough": 0.755})
	k.solid_box(Vector3(0.64, 1.75, 0.63))
	k.center_of_mass(Vector3(0, -0.12, 0))
	# flat palms against the front, one on each side of the gap
	k.grip_a(Vector3(0.22, 0.31, FRONT), Vector3(-1, 0.5, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.22, 0.31, FRONT), Vector3(1, 0.5, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0.05, -0.2, 0.1))
	k.part(2, Vector3(0, 0.6, 0.25))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.6, 0.95, 0.05), Vector3(0.32, -0.3, 0.38), WHITE, {"rot": Vector3(-25, 50, 4)})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.04, 0.9, 0.5), Vector3(0.32 * s, -0.35, -0.03), SIDE, {"rot": Vector3(0, 0, -5 * s)})
	k.piece(Vector3(0.6, 0.6, 0.04), Vector3(0, 0.5, -0.28), SIDE, {"rot": Vector3(10, 0, 0)})
	k.piece(Vector3(0.6, 0.04, 0.5), Vector3(0, 0.8, -0.05), SIDE, {"rot": Vector3(0, 6, 5)})
	k.piece(Vector3(0.04, 0.36, 0.04), Vector3(-0.3, -0.3, 0.4), STEEL, {"rot": Vector3(20, 0, 30)})
	for i in 3:
		k.piece(Vector3(0.5, 0.014, 0.4), Vector3(0, -0.5 + 0.35 * i, -0.02), Color(0.7, 0.88, 0.95), {"rot": Vector3(0, 7 * i, 4), "rough": 0.1})
	for i in 12:
		k.piece([Vector3(0.08, 0.2, 0.08), Vector3(0.09, 0.08, 0.09), Vector3(0.06, 0.16, 0.06), Vector3(0.14, 0.05, 0.09)][i % 4], Vector3(-0.2 + 0.13 * (i % 4), -0.45 + 0.35 * (i / 4), 0.08 * (i % 3)), FOOD[(i * 3 + i / 4) % 5])
