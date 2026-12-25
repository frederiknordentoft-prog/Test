extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Rørstump", "kg": 1.2, "greb": "ONE_HAND", "faeste": "NONE", "slag": 5, "kast_ms": 13.5, "traek": "FAST+STUN", "pris_kr": 40}
const STEEL := Color(0.68, 0.69, 0.71)

static func build(k: PropKit) -> void:
	k.cyl(0.02, 0.62, Vector3.ZERO, STEEL, {"metal": 0.9, "rough": 0.3})
	k.cyl(0.026, 0.05, Vector3(0, -0.28, 0), Color(0.15, 0.15, 0.16))
	k.cyl(0.021, 0.09, Vector3(0.012, 0.33, 0), STEEL.darkened(0.25), {"rot": Vector3(0, 0, -22), "top": 0.014, "metal": 0.8})
	k.wear()
	k.cyl(0.026, 0.05, Vector3(0, 0.12, 0), Color(0.35, 0.24, 0.16), {"rot": Vector3(5, 0, 9)})
	k.solid_cyl(0.03, 0.7, Vector3(0, 0.02, 0))
	k.grip_a(Vector3(0, -0.18, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.04, 0.1 + 0.03 * (i % 3), 0.035), Vector3(0.02 * (i % 2), -0.24 + 0.12 * i, 0), STEEL.darkened(0.1 * (i % 3)), {"metal": 0.8, "rough": 0.4})
