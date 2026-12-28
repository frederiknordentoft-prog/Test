extends RefCounted
const BITE := 1.05
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"pallet_half", &"pallet_half"]
const WOOD := Color(0.84, 0.62, 0.36)
const BLOCK := Color(0.55, 0.35, 0.18)
const NAIL := Color(0.25, 0.22, 0.2)
const RAW := Color(0.97, 0.87, 0.64)
const W := 1.2
const H := 0.8
## The boards of the deck from below: middle, breadth.
const DECK := [[-0.3275, 0.145], [-0.164, 0.1], [0.0, 0.145], [0.164, 0.1], [0.3275, 0.145]]

## A euro pallet on its long edge, the deck to the front: five boards, three across, nine blocks, three runners.
static func build(k: PropKit) -> void:
	for i in 5:
		k.box(Vector3(W, DECK[i][1], 0.022), Vector3(0, DECK[i][0], 0.061), WOOD.lightened(0.09 * ((i * 2) % 3)), {"bevel": 0.004, "rough": 0.9})
	for x: float in [-0.5275, 0.0, 0.5275]:
		k.box(Vector3(0.145, H, 0.022), Vector3(x, 0, 0.039), WOOD.darkened(0.22), {"bevel": 0.004, "rough": 0.9})
		for y: float in [-0.35, 0.0, 0.35]:
			k.box(Vector3(0.145, 0.1 if y != 0.0 else 0.145, 0.078), Vector3(x, y, -0.011), BLOCK, {"bevel": 0.006, "rough": 0.95})
		for i in 5:
			for s: float in [1.0, -1.0]:
				k.cyl(0.0115, 0.006, Vector3(x + s * 0.035, DECK[i][0] + s * 0.02, 0.072), NAIL, {"rot": Vector3(90, 0, 0)})
	for y: float in [-0.35, 0.0, 0.35]:
		k.box(Vector3(W, 0.1 if y != 0.0 else 0.145, 0.022), Vector3(0, y, -0.061), WOOD.darkened(0.08), {"bevel": 0.004, "rough": 0.9})
	k.wear()
	for s: Array in [[Vector3(0.24, 0.3275, 0.065), 0.16, 62.0], [Vector3(-0.27, 0.0, 0.065), 0.17, 105.0], [Vector3(0.3, -0.3275, 0.065), 0.16, 74.0]]:
		k.box(Vector3(s[1], 0.032, 0.026), s[0], NAIL, {"rot": Vector3(0, 0, s[2]), "bevel": 0.002})
		k.box(Vector3(s[1] * 0.9, 0.03, 0.03), s[0] + Vector3(0.026, 0, 0), RAW, {"rot": Vector3(0, 0, s[2] + 9.0), "bevel": 0.002})
	k.box(Vector3(0.36, 0.1, 0.022), Vector3(0.36, 0.164, 0.092), WOOD.lightened(0.2), {"rot": Vector3(0, -9, 7)})
	k.solid_box(Vector3(W, H, 0.144))
	# from behind, over the topmost board: his fingers show on it
	k.grip_a(Vector3(-0.27, 0.385, -0.03), Vector3(1, 0.5, 0), Vector3(0, -0.4, 1))
	k.grip_b(Vector3(0.27, 0.385, -0.03), Vector3(-1, 0.5, 0), Vector3(0, -0.4, 1))
	k.part(1, Vector3(-0.32, 0, 0))
	k.part(2, Vector3(0.32, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var s := 1.0 if i % 2 == 0 else -1.0
		k.piece(Vector3(0.55 + 0.06 * (i % 3), DECK[i][1], 0.022), Vector3(0.28 * s, DECK[i][0], 0.06), WOOD.lightened(0.09 * ((i * 2) % 3)), {"rot": Vector3(0, 0, 7 * s - 3 * i)})
		k.piece(Vector3(0.38, DECK[i][1] * 0.9, 0.022), Vector3(-0.36 * s, DECK[i][0], 0.03), WOOD.darkened(0.15), {"rot": Vector3(0, 0, 5 - 4 * i)})
	for i in 5:
		k.piece(Vector3(0.14, 0.1, 0.078), Vector3(-0.5 + 0.25 * i, 0.3 * (i % 2) - 0.12, -0.04), BLOCK, {"rot": Vector3(0, 15 * i, 20 * i)})
