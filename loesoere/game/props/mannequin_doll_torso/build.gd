extends RefCounted
const BITE := 0.6
const SHOVE := 0.8
const MAT := Defs.Mat.PLASTIC
const DATA := {"navn": "Halv mannequin (foroven)", "kg": 4.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 10.8, "traek": "BAIT+STUN", "pris_kr": 300}
const Doll := preload("res://props/mannequin_doll/build.gd")
const AT := Vector3(0, -0.4, 0)

## He has it by the pin that went down into the hips.
static func build(k: PropKit) -> void:
	Doll.upper(k, AT)
	k.cyl(0.1, 0.02, AT + Vector3(0, 0.15, 0), Doll.JOINT)
	k.cyl(0.02, 0.2, AT + Vector3(0, 0.05, 0), Doll.STEEL, {"metal": 0.7, "rough": 0.3})
	k.wear()
	k.box(Vector3(0.18, 0.02, 0.02), Vector3(0.03, 0.04, 0.128), Doll.JOINT, {"rot": Vector3(0, 0, 38), "rough": 0.74})
	k.box(Vector3(0.09, 0.08, 0.05), Vector3(0.05, 0.42, 0.055), Doll.JOINT, {"rot": Vector3(-30, 25, 20), "rough": 0.74})
	k.solid_box(Vector3(0.36, 0.42, 0.2), Vector3(0, -0.03, 0))
	k.solid_ball(0.11, Vector3(0, 0.36, 0.01))
	k.solid_cyl(0.025, 0.18, Vector3(0, -0.34, 0))
	k.grip_a(Vector3(0, -0.35, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.15, 0.2, 0.17), Vector3(0, 0.37, 0), Doll.SKIN, {"rough": 0.22})
	k.piece(Vector3(0.2, 0.26, 0.07), Vector3(-0.08, 0, 0.05), Doll.SKIN, {"rot": Vector3(0, 10, 12), "rough": 0.22})
	k.piece(Vector3(0.18, 0.22, 0.07), Vector3(0.1, 0.02, -0.04), Doll.SKIN, {"rot": Vector3(0, -14, -9), "rough": 0.22})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.07, 0.3, 0.07), Vector3(s * 0.28, 0, 0), Doll.SKIN, {"rot": Vector3(20, 0, 24 * s), "rough": 0.22})
	k.piece(Vector3(0.1, 0.14, 0.012), Vector3(0, 0.05, 0.16), Doll.TAG)
