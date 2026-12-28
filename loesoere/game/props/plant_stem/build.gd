extends RefCounted
const BITE := 0.15
const SHOVE := 0.6
const MAT := Defs.Mat.SOIL
const DATA := {"navn": "Stængel", "kg": 0.8, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 13.0, "traek": "FAST+BLIND", "pris_kr": 60}
const Plant := preload("res://props/potted_plant/build.gd")

static func build(k: PropKit) -> void:
	k.ball(0.075, Vector3(0, -0.14, 0), Plant.EARTH, {"squash": Vector3(1, 0.8, 1), "rough": 1.0})
	Plant.foliage(k, Vector3(0, -0.1, 0))
	k.solid_cyl(0.08, 0.14, Vector3(0, -0.13, 0))
	k.solid_cyl(0.1, 0.34, Vector3(0, 0.11, 0))
	k.grip_a(Vector3(0, -0.05, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.09, 0.006, 0.05), Vector3(0.03 * i, 0.03 * i, 0), Plant.GREEN)
