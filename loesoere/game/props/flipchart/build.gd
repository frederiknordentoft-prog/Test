extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.PAPER
const BREAKS: Array[StringName] = [&"flipchart_board", &"metal_tube"]
const DARK := Color(0.13, 0.13, 0.15)
const TUBE := Color(0.2, 0.21, 0.23)
const PAPER := Color(0.98, 0.98, 0.96)
const RED := Color(0.85, 0.1, 0.08)
const BLUE := Color(0.08, 0.2, 0.75)
const GREEN := Color(0.1, 0.55, 0.22)
const TOP := Vector3(0, 0.86, 0)                ## where the three legs meet
const FOOT := Vector3(0, -0.9, -0.68)           ## of the leg at the back, the one he has it by
const LEAN := -11.4

## A big pad on three legs, leaning back, one sheet thrown over the top. +Z is what the meeting sees.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.06 * s, 0.86, 0), Vector3(0.42 * s, -0.9, 0.355), 0.018, TUBE)
		k.cyl(0.025, 0.04, Vector3(0.42 * s, -0.9, 0.355), RED)
	k.rod(FOOT, TOP, 0.018, TUBE)
	k.cyl(0.025, 0.04, FOOT, RED)
	k.box(Vector3(0.18, 0.06, 0.07), TOP + Vector3(0, 0.0, 0.0), DARK, {"bevel": 0.015})
	board(k, spot(0, 0, 0), LEAN, 1.0)
	# the sheet that has been turned: up over the clamp and down behind
	k.box(Vector3(0.62, 0.05, 0.012), spot(0, 0.525, 0.01), PAPER, {"rot": Vector3(LEAN - 45, 0, 0), "bevel": 0.003})
	k.box(Vector3(0.62, 0.11, 0.012), spot(0, 0.54, -0.055), PAPER, {"rot": Vector3(LEAN - 88, 0, 0), "bevel": 0.003})
	k.box(Vector3(0.62, 0.55, 0.012), spot(0, 0.28, -0.13), PAPER.darkened(0.06), {"rot": Vector3(LEAN + 5, 0, 0), "bevel": 0.003})
	k.wear()
	for t: Array in [[-0.1, 0.02, 0.4, 62.0], [-0.16, -0.12, 0.24, 28.0], [0.2, 0.26, 0.22, -50.0]]:
		k.box(Vector3(t[2], 0.035, 0.014), spot(t[0], t[1], 0.05), DARK, {"rot": Vector3(LEAN, 0, t[3]), "bevel": 0.003})
	k.box(Vector3(0.2, 0.24, 0.014), spot(0.24, -0.34, 0.1), PAPER, {"rot": Vector3(LEAN - 32, 0, 24), "bevel": 0.003})
	k.box(Vector3(0.2, 0.17, 0.05), spot(-0.28, -0.43, 0.022), DARK, {"rot": Vector3(LEAN, 0, 33)})
	k.solid_box(Vector3(0.74, 1.04, 0.07), spot(0, 0, 0), Vector3(LEAN, 0, 0))
	k.solid_cyl(0.025, 1.8, (TOP + FOOT) * 0.5, Vector3(21.1, 0, 0))
	for s: float in [1.0, -1.0]:
		k.solid_cyl(0.025, 0.85, Vector3(0.34 * s, -0.51, 0.277), Vector3(-11.4, 0, 11.5 * s))
	k.center_of_mass(Vector3(0, 0.15, 0.05))
	# by the leg at the back, low down: board and front legs are beyond his fingers, clear of him
	var up := (TOP - FOOT).normalized()
	k.grip_a(FOOT + up * 0.6, up, Vector3(0, 0, 1))
	k.grip_b(FOOT + up * 0.28, up, Vector3(0, 0, 1))
	k.part(1, Vector3(0, 0.1, 0.05))
	k.part(2, Vector3(0, -0.5, -0.2))

## A place on the board: across, up along it, out from it.
static func spot(x: float, y: float, z: float) -> Vector3:
	return Vector3(0, 0.36, 0.145) + Basis.from_euler(Vector3(deg_to_rad(LEAN), 0, 0)) * Vector3(x, y, z)

## The back plate with the pad on it, the clamp and what was drawn; `tall` of its whole height.
static func board(k: PropKit, at: Vector3, lean: float, tall: float) -> void:
	var b := Basis.from_euler(Vector3(deg_to_rad(lean), 0, 0))
	var r := Vector3(lean, 0, 0)
	k.box(Vector3(0.74, 1.04 * tall, 0.024), at, DARK, {"rot": r, "bevel": 0.006})
	k.box(Vector3(0.66, 0.92 * tall, 0.03), at + b * Vector3(0, -0.02, 0.024), PAPER, {"rot": r, "bevel": 0.004})
	k.box(Vector3(0.7, 0.06, 0.05), at + b * Vector3(0, 0.49 * tall, 0.03), RED, {"rough": 0.5, "rot": r, "bevel": 0.012})
	if tall < 1.0:
		return
	k.box(Vector3(0.7, 0.03, 0.08), at + b * Vector3(0, -0.51, 0.05), DARK, {"rot": r})
	for i in 3:
		k.cyl(0.013, 0.13, at + b * Vector3(-0.2 + 0.17 * i, -0.485, 0.06), [BLUE, RED, GREEN][i], {"rot": Vector3(0, 0, 90)})
	# a heading, columns that grow, and the arrow over them
	var ink := func(x: float, y: float, w: float, h: float, turn: float, c: Color) -> void:
		k.box(Vector3(w, h, 0.012), at + b * Vector3(x, y, 0.038), c, {"rough": 0.9, "rot": Vector3(lean, 0, turn), "bevel": 0.002})
	ink.call(-0.06, 0.37, 0.4, 0.034, 0.0, BLUE)
	for i in 4:
		ink.call(-0.19 + 0.13 * i, -0.33 + 0.05 * (i + 1), 0.08, 0.1 * (i + 1), 0.0, [GREEN, BLUE, GREEN, BLUE][i])
	ink.call(0.0, -0.36, 0.56, 0.024, 0.0, DARK)
	ink.call(-0.05, 0.12, 0.42, 0.03, 33.0, RED)
	ink.call(0.1, 0.25, 0.12, 0.03, 0.0, RED)
	ink.call(0.145, 0.2, 0.03, 0.12, 0.0, RED)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.34, 0.45, 0.024), spot(0.16, -0.24, 0), DARK, {"rot": Vector3(LEAN, 0, 12)})
	k.piece(Vector3(0.62, 0.03, 0.08), spot(0, -0.5, 0.05), DARK)
	k.piece(Vector3(0.66, 0.06, 0.05), spot(0.02, 0.62, 0.1), RED, {"rot": Vector3(0, 0, 8)})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.034, 0.8, 0.034), Vector3(0.3 * s, -0.5, 0.28), TUBE, {"rot": Vector3(-11, 0, 10 * s)})
	for i in 7:
		k.piece(Vector3(0.28, 0.36, 0.008), spot(-0.22 + 0.15 * (i % 4), 0.3 - 0.13 * i, 0.06 + 0.03 * (i % 3)), PAPER, {"rot": Vector3(LEAN - 25 * (i % 3), 0, 23 * i)})
	for i in 3:
		k.piece(Vector3(0.13, 0.024, 0.024), spot(-0.2 + 0.17 * i, -0.45, 0.12), [BLUE, RED, GREEN][i])
