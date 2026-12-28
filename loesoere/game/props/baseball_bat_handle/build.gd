extends RefCounted
const BITE := 1.35
const MAT := Defs.Mat.WOOD
const DATA := {"navn": "Knækket bat", "kg": 0.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 14.0, "traek": "STICK+FAST", "pris_kr": 40}
const Bat := preload("res://props/baseball_bat/build.gd")

## The taped end, broken off in long splinters.
static func build(k: PropKit) -> void:
	Bat.handle(k, 0.2)
	k.cyl(0.0185, 0.07, Vector3(0, 0.145, 0), Bat.WOOD, {"top": 0.024, "rough": 0.45})
	k.rod(Vector3(0.006, 0.15, 0), Vector3(0.016, 0.29, 0.0), 0.018, Bat.RAW, {"top": 0.001})
	k.rod(Vector3(-0.01, 0.15, 0.006), Vector3(-0.022, 0.24, 0.01), 0.014, Bat.RAW, {"top": 0.001})
	k.rod(Vector3(0.0, 0.15, -0.01), Vector3(0.004, 0.22, -0.02), 0.013, Bat.WOOD, {"top": 0.001})
	k.wear()
	k.cyl(0.023, 0.05, Vector3(0, 0.04, 0), Bat.RAW, {"rot": Vector3(6, 0, 10)})
	k.solid_cyl(0.026, 0.52, Vector3(0, 0.02, 0))
	k.grip_a(Vector3(0, -0.1, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.036, 0.18, 0.036), Vector3(0, -0.13, 0), Bat.TAPE)
	k.piece(Vector3(0.036, 0.12, 0.036), Vector3(0.01, 0.03, 0), Bat.TAPE, {"rot": Vector3(0, 0, 12)})
	k.piece(Vector3(0.03, 0.14, 0.024), Vector3(0, 0.18, 0), Bat.RAW)
	k.piece(Vector3(0.05, 0.026, 0.05), Vector3(0, -0.24, 0), Bat.WOOD)
