extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Hjulkryds", "kg": 4.0, "greb": "LONG", "faeste": "NONE", "slag": 4, "kast_ms": 10.8, "traek": "SWEEP+ROLL", "pris_kr": 300}
const Chair := preload("res://props/office_chair/build.gd")

static func build(k: PropKit) -> void:
	Chair.base(k, Vector3(0, -0.12, 0))
	k.solid_cyl(0.31, 0.1, Vector3(0, -0.11, 0))
	k.solid_cyl(0.05, 0.36, Vector3(0, 0.1, 0))
	k.center_of_mass(Vector3(0, -0.06, 0))
	k.grip_a(Vector3(0, 0.08, 0), Vector3(0, -1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0, 0.24, 0), Vector3(0, -1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.05, 0.03, 0.2), Vector3(0.1 * (i - 2), 0, 0), Chair.DARK)
