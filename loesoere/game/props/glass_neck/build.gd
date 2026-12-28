extends RefCounted
const BITE := 1.5
const MAT := Defs.Mat.GLASS
const DATA := {"navn": "Flaskehals", "kg": 0.4, "greb": "ONE_HAND", "faeste": "NONE", "slag": 1, "kast_ms": 14, "traek": "SHATTER+FAST", "pris_kr": 5}
const Pot := preload("res://props/stock_pot/build.gd")
const GLASS := Color(0.16, 0.4, 0.24)

static func build(k: PropKit) -> void:
	k.cyl(0.017, 0.12, Vector3(0, -0.07, 0), GLASS, {"rough": 0.1})
	k.cyl(0.02, 0.02, Vector3(0, -0.13, 0), GLASS.darkened(0.3), {"rough": 0.1})
	# the shoulder and a good part of the belly came with it: small and dark it was lost in his hand
	Pot.turned(k, [Vector2(0.0175, -0.02), Vector2(0.022, 0.0), Vector2(0.038, 0.02), Vector2(0.0415, 0.035), Vector2(0.0415, 0.1)], Vector2(0, 360), 0.004, GLASS.lightened(0.15), {"rough": 0.1, "sub": 3}, Vector2(0.25, 0))
	for i in 7:
		var a := TAU * i / 7.0
		k.rod(Vector3(sin(a) * 0.041, 0.07, cos(a) * 0.041), Vector3(sin(a) * 0.05, 0.15 + 0.035 * (i * 2 % 3), cos(a) * 0.05), 0.022, GLASS.lightened(0.55 if i % 2 else 0.35), {"top": 0.003, "rough": 0.1})
	k.solid_cyl(0.045, 0.34, Vector3(0, 0.02, 0))
	k.grip_a(Vector3(0, -0.07, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 7:
		k.piece(Vector3(0.04, 0.012, 0.03 + 0.01 * (i % 3)), Vector3(0.03 * (i - 3), 0.02 * (i % 2), 0.02 * (i % 3)), GLASS.lightened(0.1 * (i % 3)), {"rough": 0.1})
