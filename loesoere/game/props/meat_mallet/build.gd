extends RefCounted
const BITE := 1.35
const MAT := Defs.Mat.METAL
const Bits := preload("res://props/stand_mixer/build.gd")
const STEEL := Color(0.84, 0.85, 0.87)
const GAP := Color(0.24, 0.25, 0.28)
const WOOD := Color(0.72, 0.38, 0.14)
const DARK := Color(0.35, 0.17, 0.07)
const GRIP_THUMB := Vector3(1, 1.0, 0)
const GRIP_PALM := Vector3(1, -1, 0)
const HEAD := Vector3(0.115, 0, 0)

## Lies on its side, the head to +X and a field of points at both ends of it.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.box(Vector3(0.1, 0.1, 0.085), HEAD, STEEL, {"metal": 0.45, "rough": 0.37, "bevel": 0.016})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.112, 0.112, 0.022), HEAD + Vector3(0, 0, s * 0.048), GAP, {"bevel": 0.004, "rough": 0.8})
	k.stack(1)
	for i in 6:
		tip(k, HEAD, [0, 3, 4, 6, 7, 8][i], 1.0)
		tip(k, HEAD, i + 3, -1.0)
	# there until the last blow
	k.stack(2)
	for i in 3:
		tip(k, HEAD, [2, 5, 1][i], 1.0)
		tip(k, HEAD, [0, 1, 2][i], -1.0)
	k.main()
	k.cyl(0.026, 0.02, HEAD + Vector3(0.056, 0, 0), WOOD, {"rot": Vector3(0, 0, 90)})
	k.rod(Vector3(0.075, 0, 0), Vector3(0.03, 0, 0), 0.028, GAP, {"top": 0.02})
	k.rod(Vector3(0.035, 0, 0), Vector3(-0.09, 0, 0), 0.016, WOOD, {"top": 0.022})
	k.rod(Vector3(-0.09, 0, 0), Vector3(-0.19, 0, 0), 0.022, WOOD, {"top": 0.019})
	k.rod(Vector3(-0.165, 0, 0), Vector3(-0.19, 0, 0), 0.023, DARK)
	k.ball(0.024, Vector3(-0.193, 0, 0), DARK)
	k.wear()
	# points gone from both faces, the block split from the shaft to the corner, and the handle about to go
	for i in 3:
		stump(k, HEAD, [2, 5, 1][i], 1.0)
		stump(k, HEAD, [0, 1, 2][i], -1.0)
	for c: Array in [[Vector3(0, 0.0495, 0), [Vector2(-0.05, 0.01), Vector2(0.0, -0.01), Vector2(0.05, 0.035)]], [Vector3(0, 0.0495, 0), [Vector2(0.0, -0.01), Vector2(0.03, -0.035)]]]:
		Bits.crack(k, Bits.lathe(Transform3D(Basis.IDENTITY, HEAD + (c[0] as Vector3)), []), c[1], 0.0042, Color(0.08, 0.08, 0.1))
	var shaft := Bits.lathe(Transform3D(Basis(Vector3.BACK, PI * -0.5), Vector3(0.03, 0, 0)), [Vector2(0.0165, 0.0), Vector2(0.022, -0.12)])
	Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(-0.045, 0.03), Vector2(-0.008, 0.02), Vector2(-0.012, 0.06), Vector2(-0.028, 0.09), Vector2(-0.04, 0.06)]), 0.003, 3, 0.012), shaft, WOOD.lightened(0.55), {"rough": 0.9}, 0.012)
	Bits.crack(k, shaft, [Vector2(-0.04, 0.0), Vector2(-0.028, 0.05), Vector2(-0.012, 0.12)], 0.0036, DARK.darkened(0.4))
	k.solid_box(Vector3(0.11, 0.11, 0.17), HEAD)
	k.solid_cyl(0.024, 0.27, Vector3(-0.07, 0, 0), Vector3(0, 0, 90))
	k.center_of_mass(Vector3(0.08, 0, 0))
	# by the very end, and the head out to the side of the fist
	k.grip_a(Vector3(-0.15, 0, 0), GRIP_THUMB, GRIP_PALM)

## One of the nine points on the face at `s`, and what is left when it has snapped off.
static func tip(k: PropKit, head: Vector3, i: int, s: float) -> void:
	k.cyl(0.0235, 0.028, head + Vector3(0.036 * (i % 3 - 1), 0.036 * (i / 3 - 1), s * 0.072), STEEL.lightened(0.3), {"sides": 4, "top": 0.005, "rot": Vector3(90.0 * s, 0, 0), "rough": 0.35})

static func stump(k: PropKit, head: Vector3, i: int, s: float) -> void:
	k.cyl(0.0235, 0.007, head + Vector3(0.036 * (i % 3 - 1), 0.036 * (i / 3 - 1), s * 0.0615), STEEL.darkened(0.35), {"sides": 4, "top": 0.018, "rot": Vector3(90.0 * s, 0, 8), "rough": 0.6})

static func build_broken(k: PropKit) -> void:
	# both faces with their points up, the block in two, the handle in two
	for s: float in [1.0, -1.0]:
		Bits.chunk(k, Vector3(0.112, 0.112, 0.05), Vector3(0.09 + 0.06 * s, -0.02, 0.09 * s), Vector3(-90 * s + 18, 25 * s, 0), func(c: PropKit) -> void:
			c.box(Vector3(0.112, 0.112, 0.022), Vector3.ZERO, GAP, {"bevel": 0.004, "rough": 0.8})
			for i in 9:
				if i != 2 and (s > 0.0 or i % 4 != 1):
					tip(c, Vector3(0, 0, -0.048 * s), i, s)
				else:
					stump(c, Vector3(0, 0, -0.048 * s), i, s))
	Bits.chunk(k, Vector3(0.1, 0.07, 0.085), Vector3(0.0, -0.02, -0.03), Vector3(10, 30, 0), func(c: PropKit) -> void:
		c.box(Vector3(0.09, 0.07, 0.085), Vector3.ZERO, STEEL, {"metal": 0.45, "rough": 0.37, "bevel": 0.016})
		c.rod(Vector3(-0.04, 0, 0), Vector3(-0.075, 0, 0), 0.028, GAP, {"top": 0.02})
		Bits.splinters(c, Vector3(-0.075, 0, 0), Vector3.LEFT, 0.016, WOOD.lightened(0.55), 4, 1.6))
	Bits.chunk(k, Vector3(0.16, 0.04, 0.04), Vector3(-0.16, -0.03, 0.05), Vector3(0, 24, 0), func(c: PropKit) -> void:
		c.rod(Vector3(0.07, 0, 0), Vector3(-0.07, 0, 0), 0.018, WOOD, {"top": 0.021})
		c.rod(Vector3(-0.05, 0, 0), Vector3(-0.075, 0, 0), 0.023, DARK)
		c.ball(0.024, Vector3(-0.078, 0, 0), DARK)
		Bits.splinters(c, Vector3(0.07, 0, 0), Vector3.RIGHT, 0.018, WOOD.lightened(0.55), 2, 1.8))
	for i in 3:
		Bits.chunk(k, Vector3.ONE * 0.035, Vector3(-0.02 + 0.05 * i, -0.04, 0.17 - 0.02 * i), Vector3(-60, 40 * i, 0), func(c: PropKit) -> void: tip(c, Vector3(0, 0, -0.072), 4, 1.0))
