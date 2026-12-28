extends RefCounted
const BITE := 0.7
const SHOVE := 0.9
const MAT := Defs.Mat.PLASTIC
const DATA := {"navn": "Halv mannequin (forneden)", "kg": 5.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 10.2, "traek": "STUN+SWEEP", "pris_kr": 300}
const Doll := preload("res://props/mannequin_doll/build.gd")
const AT := Vector3(0, 0.38, 0)

## He has it by the ankle, the hips ahead.
static func build(k: PropKit) -> void:
	Doll.lower(k, AT)
	k.wear()
	k.box(Vector3(0.05, 0.12, 0.03), Vector3(-0.05, 0.22, 0.075), Doll.JOINT, {"rot": Vector3(0, 0, 18), "rough": 0.74})
	k.box(Vector3(0.14, 0.05, 0.03), Vector3(0.03, 0.4, 0.12), Doll.JOINT, {"rot": Vector3(0, 0, -20), "rough": 0.74})
	k.solid_box(Vector3(0.28, 0.55, 0.18), Vector3(0.02, 0.25, 0))
	k.solid_cyl(0.05, 0.45, Vector3(0, -0.25, 0))
	k.solid_cyl(0.145, 0.03, Vector3(0.06, -0.495, 0.02))
	k.grip_a(Vector3(-0.004, -0.38, -0.008), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.28, 0.17, 0.18), Vector3(0, 0.4, 0), Doll.SKIN, {"rough": 0.22})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.11, 0.34, 0.11), Vector3(s * 0.08, 0.12, 0.02), Doll.SKIN, {"rot": Vector3(8, 0, 9 * s), "rough": 0.22})
		k.piece(Vector3(0.08, 0.34, 0.08), Vector3(s * 0.09, -0.25, 0), Doll.SKIN, {"rot": Vector3(-8, 0, 6 * s), "rough": 0.22})
	k.piece(Vector3(0.28, 0.022, 0.28), Vector3(0.05, -0.49, 0), Doll.STEEL, {"metal": 0.7})
