extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.PLASTIC
const RED := Color(0.86, 0.07, 0.09)
const WHITE := Color(0.97, 0.97, 0.95)
const CLIP := Color(0.2, 0.21, 0.23)
const SIDE := 0.5                      ## three squares of this on top of one another make the star
const WALL := -0.055

## A red star with twelve points and -50% on both sides, 78 cm across.
static func build(k: PropKit) -> void:
	for i in 3:
		k.box(Vector3(SIDE + 0.05, SIDE + 0.05, 0.02), Vector3.ZERO, WHITE, {"rot": Vector3(0, 0, 30 * i), "bevel": 0.004})
		k.box(Vector3(SIDE, SIDE, 0.028), Vector3.ZERO, RED, {"rot": Vector3(0, 0, 30 * i), "bevel": 0.004, "rough": 0.5})
	for s: float in [1.0, -1.0]:
		_text(k, s)
	k.wear()
	for s: float in [1.0, -1.0]:
		for c: Array in [[-0.17, 0.17, 0.2, 38.0], [-0.06, 0.13, 0.13, -30.0], [0.2, -0.17, 0.2, 52.0], [0.12, -0.15, 0.12, -20.0]]:
			k.box(Vector3(c[2], 0.018, 0.006), Vector3(s * float(c[0]), c[1], s * 0.0165), Color(0.2, 0.03, 0.04), {"rot": Vector3(0, 0, s * float(c[3])), "bevel": 0.001})
	k.box(Vector3(0.14, 0.15, 0.03), Vector3(0.22, 0.225, 0.008), WHITE.darkened(0.12), {"rot": Vector3(12, -12, 14)})
	k.mount()
	for at: Vector3 in [Vector3(-0.19, 0.33, 0), Vector3(0.19, 0.33, 0)]:
		k.box(Vector3(0.07, 0.1, 0.03), at + Vector3(0, 0.03, WALL + 0.015), CLIP, {"bevel": 0.006})
		k.box(Vector3(0.05, 0.03, 0.07), at + Vector3(0, 0.035, -0.01), CLIP.lightened(0.15), {"bevel": 0.006})
		k.box(Vector3(0.05, 0.07, 0.016), at + Vector3(0, 0.005, 0.028), CLIP.lightened(0.15), {"bevel": 0.005})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.06, 0.06, 0.05), Vector3(s * 0.4, -0.11, WALL + 0.025), CLIP, {"bevel": 0.006})
	k.solid_box(Vector3(0.6, 0.6, 0.034))
	k.solid_box(Vector3(0.44, 0.44, 0.034), Vector3.ZERO, Vector3(0, 0, 45))
	k.solid_box(Vector3(0.1, 0.1, 0.11))
	k.grip_a(Vector3(-0.29, -0.01, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.29, -0.01, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func _text(k: PropKit, s: float) -> void:
	const T := 0.034
	const X5 := -0.105
	const X0 := 0.025
	for b: Array in [[-0.205, 0, 0.06, T],
			[X5, 0.078, 0.1, T], [X5 - 0.033, 0.045, T, 0.09], [X5, 0.008, 0.1, T], [X5 + 0.033, -0.035, T, 0.11], [X5, -0.078, 0.1, T],
			[X0 - 0.033, 0, T, 0.19], [X0 + 0.033, 0, T, 0.19], [X0, 0.078, 0.1, T], [X0, -0.078, 0.1, T]]:
		k.box(Vector3(b[2], b[3], 0.012), Vector3(s * float(b[0]), b[1], s * 0.013), WHITE, {"bevel": 0.002})
	k.box(Vector3(0.028, 0.21, 0.012), Vector3(s * 0.165, 0, s * 0.013), WHITE, {"rot": Vector3(0, 0, -s * 30), "bevel": 0.002})
	for d: Vector2 in [Vector2(0.122, 0.055), Vector2(0.208, -0.055)]:
		k.ring(0.037, 0.024, Vector3(s * d.x, d.y, s * 0.014), WHITE, {"rot": Vector3(90, 0, 0), "rough": 0.76})     # in a surface of its own, or the boxes are lost

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var a := TAU * i / 6.0
		k.piece(Vector3(0.2, 0.19, 0.024), Vector3(sin(a) * 0.2, cos(a) * 0.2, 0), RED, {"rot": Vector3(10 * (i % 3) - 10, 0, -rad_to_deg(a) + 40)})
	for i in 5:
		k.piece(Vector3(0.034, 0.12 + 0.03 * (i % 2), 0.02), Vector3(-0.16 + 0.08 * i, 0.03 * (i % 3) - 0.03, 0.03), WHITE, {"rot": Vector3(0, 0, 40 * i)})
