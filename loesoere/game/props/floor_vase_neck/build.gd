extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.CERAMIC
const DATA := {"navn": "Vasehals", "kg": 1.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 13.1, "traek": "STUN+DISARM", "pris_kr": 30}
const Vase := preload("res://props/floor_vase/build.gd")
const DOWN := -0.27

## The neck with its lip, and jagged shoulder round it: he has it by the neck.
static func build(k: PropKit) -> void:
	Vase.turn(k, Vase.NECK, DOWN)
	Vase.turn(k, Vase.BELLY.slice(9), DOWN)
	Vase.turn(k, [[0.056, 0.32, 0], [0.07, 0.26, 0], [0.093, 0.23, 0], [0.131, 0.2, 0]], DOWN)      # seen from below, in his hand
	for i in 9:
		var a := TAU * i / 9.0
		var long := 0.07 + 0.045 * (i * 2 % 3)
		var r := 0.129 + long * 0.28
		k.box(Vector3(0.1, long, 0.014), Vector3(sin(a) * r, -0.057 - long * 0.415, cos(a) * r), [Vase.WHITE, Vase.WHITE, Vase.COBALT][i % 3], {"rot": Vector3(-34, rad_to_deg(a), 12 - 12 * (i % 3)), "rough": 0.3, "bevel": 0.003})
	k.wear()
	k.rod(Vector3(0.0, -0.06, 0.145), Vector3(0.05, 0.05, 0.068), 0.01, Vase.INSIDE)
	k.rod(Vector3(0.05, 0.05, 0.068), Vector3(0.02, 0.125, 0.1), 0.01, Vase.INSIDE)
	k.solid_cyl(0.1, 0.12, Vector3(0, 0.08, 0))
	k.solid_cyl(0.15, 0.13, Vector3(0, -0.07, 0))
	k.grip_a(Vector3(0, 0.05, 0), Vector3(0, -1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 7:
		var a := TAU * i / 7.0
		k.piece(Vector3(0.08, 0.07 + 0.02 * (i % 3), 0.014), Vector3(sin(a) * 0.1, 0.04 * (i % 3) - 0.04, cos(a) * 0.1), Vase.COBALT if i % 3 == 1 else Vase.WHITE, {"rot": Vector3(-20, rad_to_deg(a), 12 * i), "rough": 0.25})
