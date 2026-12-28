extends RefCounted
const BITE := 1.1
const SHOVE := 1.3
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Paraplyskelet", "kg": 0.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 14, "traek": "FAST+STICK", "pris_kr": 10}
const WHOLE := preload("res://props/umbrella/build.gd")

## The stick with its point, the ribs folded back anyhow and a rag of red on them.
static func build(k: PropKit) -> void:
	k.rod(Vector3(0, -0.24, 0), Vector3(0, 0.42, 0), 0.011, WHOLE.STEEL, {"metal": 0.7, "rough": 0.35})
	k.rod(Vector3(0, 0.4, 0), Vector3(0, 0.5, 0), 0.018, WHOLE.WOOD, {"top": 0.005})
	k.rod(Vector3(0, -WHOLE.LOW, 0), Vector3(0, -0.22, 0), 0.02, WHOLE.WOOD, {"rough": 0.4})
	var was := Vector3(0, -WHOLE.LOW, 0)
	for i in range(1, 7):
		var p := Vector3(0.05 - 0.05 * cos(PI * i / 6.0), -WHOLE.LOW - 0.05 * sin(PI * i / 6.0), 0)
		k.rod(was, p, 0.02, WHOLE.WOOD, {"rough": 0.4})
		was = p
	for i in 6:
		var d := Vector3.RIGHT.rotated(Vector3.UP, TAU * i / 6.0)
		k.rod(Vector3(0, 0.4, 0), d * (0.12 + 0.05 * (i % 3)) + Vector3(0, 0.3 - 0.06 * (i % 2), 0), 0.009, WHOLE.STEEL, {"metal": 0.7, "rough": 0.35})
		k.rod(d * (0.12 + 0.05 * (i % 3)) + Vector3(0, 0.3 - 0.06 * (i % 2), 0), d * (0.17 + 0.03 * (i % 2)) + Vector3(0, 0.1, 0), 0.009, WHOLE.STEEL, {"metal": 0.7, "rough": 0.35})
	k.box(Vector3(0.12, 0.16, 0.012), Vector3(0.09, 0.27, 0.02), WHOLE.RED, {"rot": Vector3(0, 10, 30), "rough": 0.9})
	k.box(Vector3(0.1, 0.12, 0.012), Vector3(-0.08, 0.3, 0.01), WHOLE.WHITE, {"rot": Vector3(0, -15, -35), "rough": 0.9})
	k.wear()
	k.box(Vector3(0.04, 0.06, 0.03), Vector3(0, 0.02, 0), Color(0.35, 0.24, 0.16), {"rot": Vector3(0, 0, 20)})
	k.solid_cyl(0.025, 0.92, Vector3(0, 0.03, 0))
	k.solid_cyl(0.13, 0.14, Vector3(0, 0.3, 0))
	k.grip_a(Vector3(0, -0.3, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.022, 0.3, 0.022), Vector3(0, 0.2, 0), WHOLE.STEEL, {"metal": 0.7, "rot": Vector3(0, 0, 9)})
	k.piece(Vector3(0.04, 0.2, 0.04), Vector3(0.02, -0.3, 0), WHOLE.WOOD)
	for i in 4:
		k.piece(Vector3(0.02, 0.2, 0.02), Vector3(0.08 * (i - 1.5), 0.1, 0.05), WHOLE.STEEL, {"metal": 0.7, "rot": Vector3(0, 0, 35 * i)})
	k.piece(Vector3(0.12, 0.14, 0.012), Vector3(0.1, 0.3, 0), WHOLE.RED, {"rot": Vector3(0, 0, 30)})
