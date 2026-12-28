extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.WOOD
const DATA := {"navn": "Halv planke", "kg": 3.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 12.0, "traek": "STUN+DISARM", "pris_kr": 40}
const Plank := preload("res://props/plank/build.gd")

## The near half of a plank, broken off in long splinters.
static func build(k: PropKit) -> void:
	Plank.board(k, -0.45, 0.27, 0.15)
	k.box(Vector3(Plank.T + 0.002, 0.02, 0.152), Vector3(0, -0.442, 0), Plank.GRAIN.darkened(0.25), {"bevel": 0.004})
	for s: Array in [[-0.052, 0.13, 0.022], [-0.015, 0.21, 0.024], [0.025, 0.09, 0.022], [0.057, 0.16, 0.018]]:
		k.rod(Vector3(0, 0.25, s[0]), Vector3(0.004, 0.27 + s[1], s[0] * 1.1), s[2], Plank.RAW, {"top": 0.002})
	k.wear()
	k.box(Vector3(Plank.T + 0.012, 0.022, 0.15), Vector3(0, 0.1, 0), Plank.RAW, {"rot": Vector3(24, 0, 0), "bevel": 0.003})
	k.box(Vector3(Plank.T + 0.014, 0.016, 0.12), Vector3(0, 0.06, 0.01), Plank.KNOT, {"rot": Vector3(-18, 0, 0), "bevel": 0.002})
	k.solid_box(Vector3(Plank.T, 0.86, 0.15), Vector3(0, -0.02, 0))
	k.grip_a(Vector3(0, -0.34, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(Plank.T, 0.3, 0.15), Vector3(0, -0.2, 0), Plank.PINE, {"rot": Vector3(0, 65, 5)})
	k.piece(Vector3(Plank.T, 0.3, 0.08), Vector3(-0.05, 0.13, 0), Plank.PINE, {"rot": Vector3(0, 65, -8)})
	k.piece(Vector3(Plank.T, 0.26, 0.06), Vector3(0.06, 0.1, 0), Plank.GRAIN, {"rot": Vector3(0, 65, 7)})
	for i in 3:
		k.piece(Vector3(0.02, 0.15, 0.03), Vector3(-0.07 + 0.07 * i, 0.33, 0), Plank.RAW, {"rot": Vector3(0, 65, 14 * i - 14)})
