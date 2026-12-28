extends RefCounted
const BITE := 1.15
const MAT := Defs.Mat.WOOD
const DATA := {"navn": "Halvt sofabord", "kg": 6.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 9.8, "traek": "STUN+DISARM", "pris_kr": 200}
const Table := preload("res://props/coffee_table/build.gd")

## One end of the table with its two legs; the other side is torn wood. He has it by a leg.
static func build(k: PropKit) -> void:
	Table.half(k, 1.0, -Table.MID)
	for i in 8:
		k.box(Vector3(0.07 + 0.04 * (i * 3 % 4), 0.03, 0.06), Vector3(-Table.MID - 0.01, 0.186, 0.068 * (i - 3.5)), Table.RAW, {"rot": Vector3(0, 28 - 19 * (i % 4), 0), "bevel": 0.003})
	for i in 5:
		k.box(Vector3(0.05 + 0.03 * (i * 2 % 3), 0.014, 0.04), Vector3(-Table.MID - 0.01, -0.046, 0.075 * (i - 2)), Table.RAW, {"rot": Vector3(0, 20 - 17 * (i % 3), 0), "bevel": 0.002})
	k.wear()
	for i in 3:
		k.box(Vector3(0.2, 0.012, 0.022), Vector3(-0.05 + 0.08 * i, 0.208, 0.12 * (i - 1)), Table.RAW, {"rot": Vector3(0, 35 + 30 * i, 0), "bevel": 0.002})
	k.solid_box(Vector3(0.48, 0.04, 0.55), Vector3(0.035, 0.19, 0))
	k.solid_box(Vector3(0.38, 0.04, 0.36), Vector3(-0.01, -0.05, 0))
	k.solid_box(Vector3(0.05, 0.38, 0.46), Vector3(0.185, -0.02, 0))
	k.center_of_mass(Vector3(0.03, 0.08, 0))
	var foot := Vector3(0.215, -0.208, -0.255)
	var top := Vector3(0.13, 0.17, -0.18)
	k.grip_a(foot.lerp(top, 0.2), top - foot, Vector3(0, 0, 1))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.15, 0.034, 0.12 + 0.03 * (i % 2)), Vector3(0.16 * (i % 3 - 1), 0.17, 0.15 * (i / 3) - 0.08), [Table.WALNUT, Table.OAK][i % 2], {"rot": Vector3(0, 17 * i, 0)})
	for t: float in [1.0, -1.0]:
		k.piece(Vector3(0.035, 0.34, 0.035), Vector3(0.17, -0.04, t * 0.2), Table.WALNUT)
		k.piece(Vector3(0.03, 0.012, 0.13), Vector3(-0.1, 0.0, t * 0.1), Table.RAW)
