extends RefCounted
const BITE := 0.06
const SHOVE := 0.6
const MAT := Defs.Mat.PAPER
const BREAKS: Array[StringName] = [&"dummy_tv_screen"]
const CARD := Color(0.72, 0.5, 0.28)
const EDGE := Color(0.88, 0.7, 0.46)
const DARK := Color(0.4, 0.26, 0.13)
const INK := Color(0.07, 0.07, 0.08)
const TAPE := Color(0.95, 0.88, 0.7)
const BARS: Array[Color] = [Color(0.95, 0.95, 0.95), Color(0.95, 0.85, 0.1), Color(0.1, 0.8, 0.85), Color(0.15, 0.75, 0.2), Color(0.85, 0.15, 0.75), Color(0.88, 0.12, 0.1), Color(0.1, 0.2, 0.85)]
const W := 0.64
const H := 0.46
const D := 0.36

## A box without a bottom, a test picture printed on the front, and aerials of the same cardboard.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.02, H, D), Vector3(s * (W * 0.5 - 0.01), 0, 0), CARD.darkened(0.08), {"rough": 0.95})
		k.box(Vector3(0.024, 0.014, D + 0.01), Vector3(s * (W * 0.5 - 0.01), H * 0.5 - 0.004, 0), EDGE, {"rough": 0.95})
		k.box(Vector3(W, 0.014, 0.024), Vector3(0, H * 0.5 - 0.004, s * (D * 0.5 - 0.01)), EDGE, {"rough": 0.95})
	k.box(Vector3(W, H, 0.02), Vector3(0, 0, -D * 0.5 + 0.01), CARD, {"rough": 0.95})
	k.box(Vector3(W, 0.02, D), Vector3(0, H * 0.5 - 0.012, 0), CARD, {"rough": 0.95})
	# the two flaps on top and the tape over them
	k.box(Vector3(W - 0.05, 0.006, 0.014), Vector3(0, H * 0.5, 0), DARK, {"rough": 0.95})
	k.box(Vector3(0.15, 0.008, 0.08), Vector3(-0.24, H * 0.5 + 0.001, 0), TAPE, {"rough": 0.3})
	k.box(Vector3(0.15, 0.008, 0.08), Vector3(0.24, H * 0.5 + 0.001, 0), TAPE, {"rough": 0.3})
	# the tube sticks out behind
	k.box(Vector3(0.42, 0.3, 0.09), Vector3(0, 0.03, -D * 0.5 - 0.045), CARD.darkened(0.12), {"rough": 0.95, "bevel": 0.03})
	front(k, Vector3(0, 0, D * 0.5 - 0.01))
	k.cyl(0.07, 0.035, Vector3(0, H * 0.5 + 0.017, -0.03), DARK, {"top": 0.05})
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.02 * s, H * 0.5 + 0.03, -0.03), Vector3(0.24 * s, H * 0.5 + 0.3, -0.07), 0.013, INK)
		k.ball(0.032, Vector3(0.24 * s, H * 0.5 + 0.3, -0.07), Color(0.88, 0.12, 0.1))
	k.solid_box(Vector3(W, H, D))
	k.opening(Vector3(0, -H * 0.5, 0), Vector3.DOWN)
	# far back on the sides, thumbs halfway forward: the picture is seen while he carries it, and goes first when he shoves
	k.grip_a(Vector3(-W * 0.5, -0.06, -0.15), Vector3(0, 0.87, 0.5), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, -0.06, -0.15), Vector3(0, 0.87, 0.5), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, 0, D * 0.5))

static func front(k: PropKit, at: Vector3) -> void:
	k.box(Vector3(W, H, 0.02), at, CARD, {"rough": 0.95})
	k.box(Vector3(0.47, 0.38, 0.014), at + Vector3(-0.06, 0, 0.012), INK, {"rough": 0.4})
	for i in 7:
		k.box(Vector3(0.058, 0.31, 0.01), at + Vector3(-0.234 + 0.058 * i, 0, 0.02), BARS[i], {"rough": 0.4, "bevel": 0.002})
	for y: float in [0.13, 0.03]:
		k.cyl(0.036, 0.03, at + Vector3(0.247, y, 0.022), INK, {"rot": Vector3(90, 0, 0)})
		k.box(Vector3(0.014, 0.05, 0.012), at + Vector3(0.247, y, 0.04), TAPE, {"rot": Vector3(0, 0, 35 if y > 0.1 else -50)})
	for i in 3:
		k.box(Vector3(0.08, 0.02, 0.01), at + Vector3(0.247, -0.06 - 0.045 * i, 0.012), DARK, {"rough": 0.95})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.3, 0.02, 0.32), Vector3(-0.2, 0.24, 0), CARD, {"rot": Vector3(0, 10, 12)})
	k.piece(Vector3(0.02, 0.4, 0.32), Vector3(-0.36, 0, 0), CARD.darkened(0.08), {"rot": Vector3(0, 0, 14)})
	k.piece(Vector3(0.02, 0.4, 0.32), Vector3(0.36, 0, 0), CARD.darkened(0.08), {"rot": Vector3(0, 0, -18)})
	k.piece(Vector3(0.4, 0.3, 0.02), Vector3(0.1, 0, -0.2), CARD, {"rot": Vector3(-14, 0, 6)})
	for i in 3:
		k.piece(Vector3(0.12, 0.28, 0.02), Vector3(-0.16 + 0.15 * i, 0, 0.2), BARS[[1, 3, 5][i]], {"rot": Vector3(0, 0, 10 * i - 12)})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.026, 0.3, 0.026), Vector3(0.15 * s, 0.38, -0.05), INK, {"rot": Vector3(0, 0, -40 * s)})
