extends RefCounted
const BITE := 0.3
const SHOVE := 0.8
const MAT := Defs.Mat.SOIL
const DATA := {"navn": "Æble", "kg": 0.3, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 15.0, "traek": "FAST+BOUNCE", "pris_kr": 4}
const RED := Color(0.78, 0.04, 0.05)
const LEAF := Color(0.2, 0.5, 0.1)

static func build(k: PropKit) -> void:
	apple(k, Vector3.ZERO, 0.0)
	k.wear()
	k.ball(0.03, Vector3(0.015, 0.012, 0.026), Color(0.95, 0.88, 0.62))
	k.solid_ball(0.045)
	k.grip_a(Vector3(-0.045, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func apple(k: PropKit, at: Vector3, lean: float) -> void:
	k.ball(0.046, at, RED, {"squash": Vector3(1, 0.92, 1), "rough": 0.35})
	k.cyl(0.02, 0.008, at + Vector3(0, 0.04, 0), RED.darkened(0.55))
	k.rod(at + Vector3(0, 0.035, 0), at + Vector3(0.02 * lean, 0.07, 0.01), 0.005, Color(0.25, 0.15, 0.07))
	k.leaf(at + Vector3(0, 0.05, 0), at + Vector3(0.05, 0.066, 0.02), 0.03, LEAF)

static func build_broken(k: PropKit) -> void:
	for i in 4:
		k.piece(Vector3(0.04, 0.035, 0.035), Vector3(0.03 * (i - 1.5), 0, 0.02 * (i % 2)), RED if i % 2 == 0 else Color(0.95, 0.88, 0.62), {"rot": Vector3(20 * i, 30 * i, 0)})
