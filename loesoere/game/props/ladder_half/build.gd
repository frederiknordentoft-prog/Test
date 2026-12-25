extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Halv stige", "kg": 5.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 10.0, "traek": "SWEEP+STUN", "pris_kr": 150}
const Whole := preload("res://props/ladder/build.gd")

## Broken off between two rungs, one rail longer than the other. He has it by the sound end of a rail.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		var top := 0.42 + 0.08 * s
		Whole.rail(k, s, -0.5, top)
		k.box(Vector3(0.045, 0.09, 0.1), Whole.at(s * Whole.W * 0.5, -0.48), Whole.DARK, {"rot": Vector3(0, Whole.TURN, 0)})
		for z: float in [-0.024, 0.0, 0.024]:
			k.rod(Whole.at(s * Whole.W * 0.5, top - 0.02, z), Whole.at(s * Whole.W * 0.5 + z * 0.5, top + 0.06 + 1.6 * absf(z - 0.01), z * 1.3), 0.015, Whole.RAW, {"top": 0.002})
	for i in 3:
		Whole.rung(k, -0.32 + Whole.STEP * i)
	k.wear()
	k.box(Vector3(0.05, 0.08, 0.09), Whole.at(Whole.W * 0.5, 0.1), Whole.RAW, {"rot": Vector3(0, Whole.TURN, 16)})
	k.box(Vector3(0.048, 0.06, 0.088), Whole.at(-Whole.W * 0.5, 0.12), Whole.RAW, {"rot": Vector3(0, Whole.TURN, -14)})
	k.solid_box(Vector3(0.44, 1.0, 0.07), Vector3.ZERO, Vector3(0, Whole.TURN, 0))
	k.grip_a(Whole.at(-Whole.W * 0.5, -0.17), Vector3(0, 1, 0), Whole.at(1, 0))

static func build_broken(k: PropKit) -> void:
	for i in 4:
		k.piece(Vector3(0.034, 0.3, 0.075), Vector3(-0.2 if i % 2 == 0 else 0.2, -0.2 + 0.35 * (i / 2), 0), Whole.RAIL, {"rot": Vector3(0, 0, 9 * (i - 1.5))})
	for i in 3:
		k.piece(Vector3(0.36, 0.036, 0.036), Vector3(0.02 * i, -0.3 + 0.28 * i, 0.03), Whole.ALU, {"rot": Vector3(0, 0, 8 * (i - 1))})
