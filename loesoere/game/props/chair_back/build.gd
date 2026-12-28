extends RefCounted
const BITE := 0.45
const SHOVE := 0.7
const MAT := Defs.Mat.PLASTIC
const DATA := {"navn": "Ryglæn", "kg": 3.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 11.6, "traek": "SHIELD+STUN", "pris_kr": 250}
const Chair := preload("res://props/office_chair/build.gd")

static func build(k: PropKit) -> void:
	Chair.back(k, Vector3(0, 0.05, 0), 0.0)
	k.solid_box(Vector3(0.44, 0.48, 0.08), Vector3(0, 0.05, 0))
	k.solid_cyl(0.03, 0.3, Vector3(0, -0.24, 0.02))
	k.grip_a(Vector3(0, -0.24, 0.06), Vector3(0, 1, 0.1), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 4:
		k.piece(Vector3(0.16, 0.04, 0.12), Vector3(0.08 * (i - 2), 0.05 * i, 0), Chair.FABRIC)
