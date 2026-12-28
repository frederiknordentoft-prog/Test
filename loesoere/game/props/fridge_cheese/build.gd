extends RefCounted
const BITE := 0.3
const SHOVE := 0.8
const MAT := Defs.Mat.SOIL
const DATA := {"navn": "Stykke ost", "kg": 1.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 13.0, "traek": "BAIT+FAST", "pris_kr": 89}
const CHEESE := Color(1.0, 0.76, 0.16)
const HOLE := Color(0.72, 0.46, 0.05)
const RIND := Color(0.8, 0.14, 0.08)

## A wedge standing on its side: the point up, the red rind in the hand.
static func build(k: PropKit) -> void:
	k.cyl(0.15, 0.09, Vector3(0, 0, 0), CHEESE, {"sides": 3, "rot": Vector3(-90, 0, 0), "rough": 0.755})
	k.box(Vector3(0.266, 0.02, 0.096), Vector3(0, -0.076, 0), RIND, {"bevel": 0.005})
	for z: float in [1.0, -1.0]:
		for h: Array in [[-0.06, -0.035, 0.026], [0.05, -0.025, 0.02], [0.0, 0.03, 0.022], [0.0, 0.09, 0.013]]:
			k.cyl(h[2], 0.006, Vector3(h[0] * z, h[1], 0.045 * z), HOLE, {"rot": Vector3(90, 0, 0), "rough": 0.755})
	k.wear()
	k.box(Vector3(0.07, 0.07, 0.1), Vector3(0.05, 0.06, 0), CHEESE.lightened(0.45), {"rot": Vector3(0, 0, 35)})
	k.solid_box(Vector3(0.24, 0.09, 0.09), Vector3(0, -0.04, 0))
	k.solid_box(Vector3(0.1, 0.13, 0.09), Vector3(0, 0.06, 0))
	k.grip_a(Vector3(0, -0.07, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.07, 0.05, 0.06), Vector3(0.06 * (i % 3 - 1), 0.06 * (i / 3), 0.02 * (i % 2)), CHEESE if i % 3 else RIND, {"rot": Vector3(0, 40 * i, 20)})
