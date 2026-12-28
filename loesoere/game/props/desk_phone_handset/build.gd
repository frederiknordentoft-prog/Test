extends RefCounted
const BITE := 0.6
const SHOVE := 1.2
const MAT := Defs.Mat.PLASTIC
const DATA := {"navn": "Telefonrør", "kg": 0.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 14, "traek": "FAST+TETHER", "pris_kr": 60}
const PHONE := preload("res://props/desk_phone/build.gd")

## Stands on its mouthpiece, the caps to +Z and the torn cord out of the lower one.
static func build(k: PropKit) -> void:
	PHONE.cord(k, Vector3(0, -0.14, 0), Vector3(0.0, -0.17, 0.03), Vector3(0.05, -0.15, 0.09))      # first: the rest of it trails in this colour
	k.box(Vector3(0.042, 0.2, 0.034), Vector3(0, 0, -0.012), PHONE.RED, {"bevel": 0.012, "rough": 0.3})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.046, 0.075, 0.036), Vector3(0, 0.108 * s, -0.004), PHONE.RED, {"rot": Vector3(20 * s, 0, 0), "bevel": 0.013, "rough": 0.3})
		k.cyl(0.036, 0.035, Vector3(0, 0.122 * s, 0.022), PHONE.DARK, {"rot": Vector3(90, 0, 0), "top": 0.028})
	k.wear()
	k.box(Vector3(0.05, 0.022, 0.04), Vector3(0, 0.05, -0.013), PHONE.CREAM, {"rot": Vector3(0, 0, 30)})
	k.solid_box(Vector3(0.06, 0.31, 0.07), Vector3(0, 0, 0.005))
	k.grip_a(Vector3(0, -0.04, -0.01), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.042, 0.09, 0.034), Vector3(0.02 * s, 0.05 * s, 0), PHONE.RED, {"rot": Vector3(0, 0, 14)})
		k.piece(Vector3(0.05, 0.05, 0.035), Vector3(0, 0.12 * s, 0.02), PHONE.DARK)
	k.piece(Vector3(0.022, 0.1, 0.022), Vector3(0.06, -0.12, 0.04), PHONE.DARK, {"rot": Vector3(0, 0, 50)})
