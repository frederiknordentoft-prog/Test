extends RefCounted
const BITE := 0.03
const SHOVE := 0.5
const MAT := Defs.Mat.PAPER
const DATA := {"navn": "Stykke kage", "kg": 0.3, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 13.0, "traek": "FAST+BAIT", "pris_kr": 35}
const Cake := preload("res://props/anniversary_cake/build.gd")

## A piece with its layers to be seen, on a bit of the board.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.17, 0.012, 0.13), Vector3(0, -0.056, 0), Cake.GOLD, {"rough": 0.4})
	for i in 5:
		k.box(Vector3(0.14, 0.02, 0.1) if i < 4 else Vector3(0.146, 0.022, 0.106), Vector3(0, -0.04 + 0.02 * i, 0), [Cake.SPONGE, Cake.CREAM, Cake.SPONGE, Cake.CREAM, Cake.PINK][i], {"bevel": 0.003})
	for i in 3:
		k.box(Vector3(0.02, 0.03 + 0.01 * (i % 2), 0.01), Vector3(-0.045 + 0.04 * i, 0.03, 0.052), Cake.PINK)
	k.cyl(0.026, 0.038, Vector3(-0.03, 0.068, 0), Cake.BERRY, {"top": 0.007, "rough": 0.4})
	k.ball(0.022, Vector3(0.035, 0.056, 0), Cake.CREAM, {"rough": 0.9})
	k.wear()
	k.box(Vector3(0.05, 0.07, 0.07), Vector3(0.058, 0.02, 0.03), Cake.SPONGE.darkened(0.25), {"rot": Vector3(12, 24, 9)})
	k.box(Vector3(0.018, 0.02, 0.09), Vector3(-0.002, 0.046, 0), Cake.SPONGE.darkened(0.25), {"rot": Vector3(0, 24, 0)})
	k.solid_box(Vector3(0.16, 0.12, 0.12))
	k.grip_a(Vector3(-0.085, -0.04, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.05, 0.03, 0.04), Vector3(0.035 * (i % 3 - 1), 0.03 * (i / 3) - 0.02, 0.03 * (i % 2)), [Cake.SPONGE, Cake.CREAM, Cake.PINK][i % 3], {"rot": Vector3(20 * i, 35 * i, 0), "rough": 1.0})
