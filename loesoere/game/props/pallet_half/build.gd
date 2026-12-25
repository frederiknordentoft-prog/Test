extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.WOOD
const DATA := {"navn": "Pallestump", "kg": 4.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 11.0, "traek": "STUN+DISARM", "pris_kr": 30}
const Pallet := preload("res://props/pallet/build.gd")

## Two boards still nailed to their crosspiece and its blocks. The long one is the handle.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.1, 0.72, 0.022), Vector3(-0.05, -0.01, 0.03), Pallet.WOOD, {"bevel": 0.004})
	k.box(Vector3(0.1, 0.36, 0.022), Vector3(0.08, 0.17, 0.03), Pallet.WOOD.lightened(0.18), {"bevel": 0.004})
	k.box(Vector3(0.32, 0.13, 0.022), Vector3(0.01, 0.24, 0.008), Pallet.WOOD.darkened(0.22), {"bevel": 0.004})
	for x: float in [-0.08, 0.1]:
		k.box(Vector3(0.1, 0.13, 0.075), Vector3(x, 0.24, -0.04), Pallet.BLOCK, {"bevel": 0.006})
	for i in 4:
		k.cyl(0.0115, 0.006, Vector3(-0.065 + 0.13 * (i % 2) + 0.01 * i, 0.21 + 0.06 * (i / 2), 0.042), Pallet.NAIL, {"rot": Vector3(90, 0, 0)})
	for s: Array in [[0.045, 0.1], [0.08, 0.06], [0.112, 0.13]]:
		k.rod(Vector3(s[0], 0.0, 0.03), Vector3(s[0] + 0.006, -0.01 - s[1], 0.032), 0.015, Pallet.RAW, {"top": 0.002})
	k.wear()
	k.box(Vector3(0.12, 0.022, 0.03), Vector3(-0.05, 0.03, 0.03), Pallet.RAW, {"rot": Vector3(0, 0, 25), "bevel": 0.002})
	k.box(Vector3(0.12, 0.018, 0.032), Vector3(-0.05, -0.01, 0.03), Pallet.NAIL, {"rot": Vector3(0, 0, -20), "bevel": 0.002})
	k.solid_box(Vector3(0.1, 0.72, 0.035), Vector3(-0.05, -0.01, 0.03))
	k.solid_box(Vector3(0.3, 0.2, 0.11), Vector3(0.01, 0.25, -0.02))
	k.center_of_mass(Vector3(0, 0.14, 0))
	k.grip_a(Vector3(-0.05, -0.27, 0.03), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.1, 0.34, 0.022), Vector3(-0.05, -0.2, 0.03), Pallet.WOOD)
	k.piece(Vector3(0.1, 0.3, 0.022), Vector3(-0.06, 0.18, 0.03), Pallet.WOOD, {"rot": Vector3(0, 0, 12)})
	k.piece(Vector3(0.1, 0.32, 0.022), Vector3(0.09, 0.16, 0.03), Pallet.WOOD.lightened(0.18), {"rot": Vector3(0, 0, -9)})
	k.piece(Vector3(0.1, 0.13, 0.075), Vector3(-0.08, 0.26, -0.04), Pallet.BLOCK)
	k.piece(Vector3(0.1, 0.13, 0.075), Vector3(0.1, 0.26, -0.04), Pallet.BLOCK, {"rot": Vector3(0, 0, 20)})
