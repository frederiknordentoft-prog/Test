extends RefCounted
const BITE := 0.6
const MAT := Defs.Mat.FABRIC
const RED := Color(0.62, 0.07, 0.08)
const CREAM := Color(0.94, 0.85, 0.65)
const DARK := Color(0.12, 0.09, 0.16)
const GOLD := Color(0.88, 0.5, 0.12)
const BACK := Color(0.66, 0.5, 0.36)
const W := 0.8
const Y := -0.055                      ## its underside

## A small Persian rug, not quite rolled out: a frame, a star in the middle and a fringe at the end.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, 0.02, 1.0), Vector3(0, Y + 0.01, 0.06), RED, {"rough": 1.0})
	_frame(k, W - 0.07, 0.93, 0.06, CREAM, 0.045)
	_frame(k, W - 0.2, 0.8, 0.06, DARK, 0.05)
	_star(k, Vector3(0, Y + 0.024, 0.06), 0.36, CREAM)
	_star(k, Vector3(0, Y + 0.029, 0.06), 0.27, DARK)
	_star(k, Vector3(0, Y + 0.034, 0.06), 0.19, GOLD)
	_star(k, Vector3(0, Y + 0.039, 0.06), 0.09, CREAM)
	for x: float in [0.19, -0.19]:
		for z: float in [0.31, -0.19]:
			k.box(Vector3(0.085, 0.01, 0.085), Vector3(x, Y + 0.022, z), GOLD, {"rot": Vector3(0, 45, 0)})
	for i in 14:
		k.box(Vector3(0.032, 0.014, 0.09), Vector3(-0.364 + 0.056 * i, Y + 0.009, 0.6), CREAM, {"rot": Vector3(0, 9 * (i % 3) - 9, 0)})
	# the end that is still rolled up shows its back
	k.cyl(0.06, W, Vector3(0, Y + 0.06, -0.47), BACK, {"rot": Vector3(0, 0, 90), "rough": 1.0})
	for s: float in [1.0, -1.0]:
		k.cyl(0.047, 0.006, Vector3(s * (W * 0.5 + 0.001), Y + 0.06, -0.47), RED, {"rot": Vector3(0, 0, 90)})
		k.cyl(0.03, 0.008, Vector3(s * (W * 0.5 + 0.002), Y + 0.06, -0.47), CREAM, {"rough": 0.9, "rot": Vector3(0, 0, 90)})
	k.wear()
	# worn through to the threads
	for r: Array in [[Vector3(0.17, Y + 0.038, 0.33), 25.0, 1.0], [Vector3(-0.2, Y + 0.038, -0.03), -40.0, 0.75]]:
		k.ball(0.1, r[0], BACK, {"rot": Vector3(0, r[1], 0), "squash": Vector3(1.5, 0.08, 0.9) * float(r[2])})
		k.ball(0.06, (r[0] as Vector3) + Vector3(0.01, 0.004, 0), DARK, {"rot": Vector3(0, r[1], 0), "squash": Vector3(1.5, 0.12, 0.8) * float(r[2])})
		for i in 5:
			var along := Vector3(0.05 * (i - 2), 0.008, 0).rotated(Vector3.UP, deg_to_rad(r[1])) * float(r[2])
			k.rod((r[0] as Vector3) + along + Vector3(0.01, 0, -0.07), (r[0] as Vector3) + along + Vector3(-0.01, 0, 0.07), 0.01, BACK)
	k.rod(Vector3(0.4, Y + 0.02, 0.2), Vector3(0.52, Y + 0.012, 0.3), 0.01, CREAM)
	k.rod(Vector3(-0.4, Y + 0.02, 0.05), Vector3(-0.5, Y + 0.012, -0.04), 0.01, CREAM)
	k.solid_box(Vector3(W, 0.03, 1.1), Vector3(0, Y + 0.015, 0.09))
	k.solid_cyl(0.06, W, Vector3(0, Y + 0.06, -0.47), Vector3(0, 0, 90))
	# held up before him by its edges, the roll under his chin
	k.grip_a(Vector3(-W * 0.5 + 0.02, Y + 0.01, -0.2), Vector3(0, 0.97, -0.27), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5 - 0.02, Y + 0.01, -0.2), Vector3(0, 0.97, -0.27), Vector3(-1, 0, 0))

static func _frame(k: PropKit, w: float, l: float, z: float, c: Color, thick: float) -> void:
	for s: float in [1.0, -1.0]:
		k.box(Vector3(thick, 0.01, l), Vector3(s * (w - thick) * 0.5, Y + 0.021, z), c, {"bevel": 0.002})
		k.box(Vector3(w - 0.01, 0.01, thick), Vector3(0, Y + 0.0205, z + s * (l - thick) * 0.5), c, {"bevel": 0.002})

static func _star(k: PropKit, at: Vector3, r: float, c: Color) -> void:
	k.box(Vector3(r, 0.01, r), at, c, {"rot": Vector3(0, 45, 0), "bevel": 0.002})
	k.box(Vector3(r * 0.93, 0.0096, r * 0.93), at, c, {"bevel": 0.002})

static func build_broken(k: PropKit) -> void:
	for i in 8:
		k.piece(Vector3(0.24, 0.02, 0.26), Vector3(-0.36 + 0.24 * (i % 4), 0.03 * (i % 3), 0.17 if i < 4 else -0.17), [RED, CREAM, RED, DARK, GOLD][i % 5], {"rot": Vector3(6 * (i % 3), 17 * i, 0), "rough": 1.0})
	k.piece(Vector3(0.4, 0.09, 0.09), Vector3(0, 0.05, -0.42), BACK, {"rough": 1.0})
