extends RefCounted
const BITE := 1.4
const MAT := Defs.Mat.GLASS
const DATA := {"navn": "Flaskehals", "kg": 0.4, "greb": "ONE_HAND", "faeste": "NONE", "slag": 1, "kast_ms": 14, "traek": "SHATTER+FAST", "pris_kr": 5}
const GLASS := Color(0.16, 0.4, 0.24)

static func build(k: PropKit) -> void:
	k.cyl(0.017, 0.12, Vector3(0, -0.07, 0), GLASS, {"rough": 0.1})
	k.cyl(0.02, 0.02, Vector3(0, -0.13, 0), GLASS.darkened(0.3), {"rough": 0.1})
	k.cyl(0.018, 0.05, Vector3(0, 0.01, 0), GLASS, {"top": 0.045, "rough": 0.1})
	for i in 6:
		var a := TAU * i / 6.0
		k.rod(Vector3(sin(a) * 0.042, 0.03, cos(a) * 0.042), Vector3(sin(a) * 0.055, 0.09 + 0.035 * (i % 3), cos(a) * 0.055), 0.022, GLASS.lightened(0.12 * (i % 2)), {"top": 0.003, "rough": 0.1})
	k.solid_cyl(0.045, 0.28, Vector3(0, -0.01, 0))
	k.grip_a(Vector3(0, -0.07, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 7:
		k.piece(Vector3(0.04, 0.012, 0.03 + 0.01 * (i % 3)), Vector3(0.03 * (i - 3), 0.02 * (i % 2), 0.02 * (i % 3)), GLASS.lightened(0.1 * (i % 3)), {"rough": 0.1})
