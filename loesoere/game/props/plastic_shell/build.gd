extends RefCounted
const BITE := 0.4
const SHOVE := 0.9
const MAT := Defs.Mat.PLASTIC
const DATA := {"navn": "Stykke kabinet", "kg": 1.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 13.8, "traek": "FAST+SLIDE", "pris_kr": 20}
const SHELL := Color(0.78, 0.77, 0.72)
const INSIDE := Color(0.2, 0.42, 0.28)

static func build(k: PropKit) -> void:
	k.box(Vector3(0.26, 0.4, 0.02), Vector3(0, 0.03, 0), SHELL)
	k.box(Vector3(0.02, 0.34, 0.1), Vector3(-0.12, 0.0, 0.05), SHELL.darkened(0.12))
	k.box(Vector3(0.16, 0.2, 0.012), Vector3(0.02, 0.04, 0.02), INSIDE)
	k.rod(Vector3(0.05, 0.1, 0.03), Vector3(0.12, 0.28, 0.06), 0.008, Color(0.75, 0.2, 0.15))
	k.box(Vector3(0.1, 0.12, 0.02), Vector3(0.09, 0.25, 0.005), SHELL.darkened(0.05), {"rot": Vector3(18, 0, 38)})
	k.wear()
	k.box(Vector3(0.2, 0.016, 0.03), Vector3(0, 0.02, 0.012), Color(0.12, 0.12, 0.12), {"rot": Vector3(0, 0, 34)})
	k.solid_box(Vector3(0.27, 0.46, 0.06), Vector3(0, 0.03, 0.02))
	k.grip_a(Vector3(0, -0.15, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.08 + 0.02 * (i % 3), 0.09, 0.02), Vector3(0.07 * (i % 3 - 1), 0.12 * (i / 3), 0), [SHELL, INSIDE, SHELL.darkened(0.15)][i % 3])
