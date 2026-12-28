extends RefCounted
const BITE := 0.95
const SHOVE := 1.1
const MAT := Defs.Mat.CERAMIC
const ROUND := true
const DATA := {"navn": "Tallerken", "kg": 0.8, "greb": "ONE_HAND", "faeste": "NONE", "slag": 1, "kast_ms": 14.0, "traek": "SHATTER+FAST", "pris_kr": 65}
const Stack := preload("res://props/plate_stack/build.gd")

static func build(k: PropKit) -> void:
	Stack.plate(k, Vector3.ZERO, Vector3.ZERO, 0.135)
	k.solid_cyl(0.135, 0.035)
	k.grip_a(Vector3(-0.12, 0, 0), Vector3(1, 0, 0), Vector3(0, 1, 0))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var a := TAU * i / 6.0
		k.piece(Vector3(0.09, 0.012, 0.075), Vector3(sin(a) * 0.08, 0.013 * (i % 2), cos(a) * 0.08), Stack.WHITE if i % 3 else Stack.BLUE, {"rot": Vector3(0, rad_to_deg(a), 0), "rough": 0.3})
