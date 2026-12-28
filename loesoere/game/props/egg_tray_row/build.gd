extends RefCounted
const BITE := 0.08
const SHOVE := 0.7
const MAT := Defs.Mat.PAPER
const DATA := {"navn": "Række æg", "kg": 0.35, "greb": "ONE_HAND", "faeste": "NONE", "slag": 1, "kast_ms": 13.8, "traek": "WET+FAST", "pris_kr": 10}
const PULP := Color(0.36, 0.29, 0.27)
const WHITE := Color(0.97, 0.94, 0.87)
const BROWN := Color(0.78, 0.47, 0.28)
const YOLK := Color(1.0, 0.62, 0.05)
const PITCH := 0.056

static func build(k: PropKit) -> void:
	row(k, Vector3.ZERO, 1)
	k.solid_box(Vector3(PITCH * 5.0 + 0.01, 0.075, PITCH), Vector3(0, 0.004, 0))
	k.grip_a(Vector3(-PITCH * 2.5, -0.004, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

## Five eggs in their cups, along X. A whole tray is six of these.
static func row(k: PropKit, at: Vector3, n: int) -> void:
	k.box(Vector3(PITCH * 5.0 + 0.012, 0.02, PITCH), at + Vector3(0, -0.014, 0), PULP, {"bevel": 0.004, "rough": 1.0})
	for i in 5:
		var x := (i - 2) * PITCH
		k.cyl(0.018, 0.032, at + Vector3(x, -0.026, 0), PULP.darkened(0.15), {"top": 0.026, "rough": 1.0})
		k.ball(0.0245, at + Vector3(x, 0.006, 0), BROWN if (i * 2 + n * 3) % 7 < 2 else WHITE, {"squash": Vector3(1, 1.34, 1), "rough": 0.5})
	for i in 6:
		k.cyl(0.013, 0.036, at + Vector3((i - 2.5) * PITCH, 0.008, PITCH * 0.5), PULP.lightened(0.12), {"top": 0.006, "rough": 1.0, "sides": 8})

static func build_broken(k: PropKit) -> void:
	mess(k, 5, Vector3.ZERO)

static func mess(k: PropKit, n: int, at: Vector3) -> void:
	for i in n:
		var a := i * 2.4
		var r := 0.035 + 0.02 * i
		k.piece(Vector3(0.034, 0.014, 0.034), at + Vector3(sin(a) * r, 0.012, cos(a) * r), YOLK, {"rough": 0.15, "rot": Vector3(0, 40 * i, 0)})
		k.piece(Vector3(0.036, 0.022, 0.034), at + Vector3(sin(a + 0.8) * r, 0.03, cos(a + 0.8) * r), WHITE if i % 3 else BROWN, {"rot": Vector3(24, 50 * i, 12)})
	k.piece(Vector3(0.12, 0.014, PITCH), at + Vector3(-0.08, -0.01, 0.02), PULP, {"rot": Vector3(0, 24, 6), "rough": 1.0})
	k.piece(Vector3(0.09, 0.014, PITCH), at + Vector3(0.09, -0.01, -0.02), PULP, {"rot": Vector3(0, -30, -6), "rough": 1.0})
