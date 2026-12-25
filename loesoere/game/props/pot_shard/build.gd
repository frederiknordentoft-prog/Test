extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.CERAMIC
const DATA := {"navn": "Potteskår", "kg": 0.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 14.0, "traek": "FAST+STUN", "pris_kr": 20}
const Plant := preload("res://props/potted_plant/build.gd")

static func build(k: PropKit) -> void:
	for i in 4:
		var a := -0.6 + 0.4 * i
		k.box(Vector3(0.05, 0.16 - 0.03 * absf(i - 1.5), 0.016), Vector3(sin(a) * 0.12, 0, cos(a) * 0.12 - 0.1), Plant.CLAY, {"rot": Vector3(8, rad_to_deg(a), 0), "rough": 0.9})
	k.solid_box(Vector3(0.18, 0.15, 0.05))
	k.grip_a(Vector3(0, -0.05, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 4:
		k.piece(Vector3(0.05, 0.014, 0.05), Vector3(0.03 * i, 0, 0), Plant.CLAY)
