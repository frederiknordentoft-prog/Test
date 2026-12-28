extends RefCounted
const BITE := 0.95
const SHOVE := 1.1
const MAT := Defs.Mat.WOOD
const DATA := {"navn": "Knækket kæp", "kg": 0.6, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 13.8, "traek": "FAST+DISARM", "pris_kr": 40}
const WOOD := Color(0.8, 0.6, 0.36)
const RAW := Color(0.95, 0.85, 0.66)

## Half a broomstick, broken off at a slant.
static func build(k: PropKit) -> void:
	k.cyl(0.016, 0.6, Vector3(0, -0.04, 0), WOOD, {"rough": 0.6})
	k.ball(0.017, Vector3(0, -0.34, 0), Color(0.75, 0.15, 0.12))
	k.rod(Vector3(0.004, 0.24, 0), Vector3(-0.006, 0.36, 0.002), 0.012, RAW, {"top": 0.001})
	k.rod(Vector3(-0.007, 0.24, 0.005), Vector3(-0.012, 0.31, 0.008), 0.008, RAW, {"top": 0.001})
	k.rod(Vector3(0.002, 0.24, -0.009), Vector3(0.012, 0.29, -0.012), 0.007, RAW, {"top": 0.001})
	k.wear()
	k.cyl(0.018, 0.05, Vector3(0, 0.08, 0), RAW, {"rot": Vector3(7, 0, 8)})
	k.solid_cyl(0.024, 0.7)
	k.grip_a(Vector3(0, -0.24, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.028, 0.3, 0.028), Vector3(0, 0.17, 0), WOOD)
	k.piece(Vector3(0.028, 0.3, 0.028), Vector3(0, -0.17, 0), WOOD)
	k.piece(Vector3(0.012, 0.1, 0.01), Vector3(0.01, 0, 0), RAW)
