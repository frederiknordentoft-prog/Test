extends RefCounted
const BITE := 0.5
const SHOVE := 0.8
const MAT := Defs.Mat.PAPER
const DATA := {"navn": "Halv flipover", "kg": 3.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 11.0, "traek": "SHIELD+PAPER", "pris_kr": 300}
const Chart := preload("res://props/flipchart/build.gd")

## The upper half of the board with what is left of the pad, on a stump of the leg.
static func build(k: PropKit) -> void:
	Chart.board(k, Vector3(0, 0.12, 0.03), 0.0, 0.5)
	k.rod(Vector3(0, -0.4, 0), Vector3(0, 0.3, 0), 0.018, Chart.TUBE)
	k.cyl(0.019, 0.03, Vector3(0, -0.4, 0), Color(0.75, 0.76, 0.78), {"rot": Vector3(0, 0, 20)})
	for i in 4:                                 # torn along the bottom
		k.box(Vector3(0.12, 0.1, 0.022), Vector3(-0.24 + 0.16 * i, -0.13 - 0.02 * (i % 2), 0.06), Chart.PAPER, {"rot": Vector3(-8, 0, 20 + 25 * i), "bevel": 0.003})
	k.box(Vector3(0.4, 0.034, 0.012), Vector3(-0.06, 0.24, 0.072), Chart.BLUE, {"bevel": 0.002})
	k.box(Vector3(0.3, 0.03, 0.012), Vector3(0.03, 0.09, 0.072), Chart.RED, {"rot": Vector3(0, 0, 33), "bevel": 0.002})
	k.wear()
	k.box(Vector3(0.36, 0.035, 0.012), Vector3(-0.1, 0.08, 0.074), Chart.DARK, {"rot": Vector3(0, 0, -48), "bevel": 0.002})
	k.box(Vector3(0.2, 0.03, 0.012), Vector3(0.2, 0.14, 0.074), Chart.DARK, {"rot": Vector3(0, 0, 70), "bevel": 0.002})
	k.solid_box(Vector3(0.74, 0.54, 0.07), Vector3(0, 0.12, 0.03))
	k.solid_cyl(0.025, 0.3, Vector3(0, -0.28, 0))
	k.grip_a(Vector3(0, -0.28, 0), Vector3(0, 1, 0), Vector3(0, 0, 1))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.22, 0.26, 0.008 + 0.014 * (i % 2)), Vector3(-0.26 + 0.13 * i, 0.12 + 0.05 * (i % 2), 0.03 * (i % 3)), Chart.DARK if i % 2 else Chart.PAPER, {"rot": Vector3(0, 0, 21 * i)})
	k.piece(Vector3(0.6, 0.06, 0.05), Vector3(0, 0.36, 0.05), Chart.RED)
	k.piece(Vector3(0.034, 0.4, 0.034), Vector3(0, -0.2, 0), Chart.TUBE)
