extends RefCounted
const BITE := 0.65
const SHOVE := 0.9
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.PAPER
const BREAKS: Array[StringName] = [&"flipchart_board", &"metal_tube"]
const DARK := Color(0.13, 0.13, 0.15)
const TUBE := Color(0.2, 0.21, 0.23)
const PAPER := Color(0.98, 0.98, 0.96)
const RED := Color(0.85, 0.1, 0.08)
const BLUE := Color(0.08, 0.2, 0.75)
const GREEN := Color(0.1, 0.55, 0.22)
const LEAN := -8.0
const HUB := Vector3(0, -0.8, 0.045)           ## where the three feet meet, under the post
const REACH := 0.4                             ## how far out they go

## A big pad on a post with three feet, leaning back, one sheet thrown over the top. +Z is what the meeting sees.
static func build(k: PropKit) -> void:
	k.rod(HUB, spot(0, 0.5, -0.04), 0.02, TUBE)
	foot(k)
	k.cyl(0.03, 0.1, spot(0, -0.62, -0.04), DARK, {"rot": Vector3(LEAN, 0, 0)})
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
	k.solid_cyl(0.025, 0.64, spot(0, -0.84, -0.04), Vector3(LEAN, 0, 0))
	k.solid_cyl(0.25, 0.05, HUB + Vector3(0, -0.025, 0))      # not all the way out: thrown, it turns and would catch him
	k.center_of_mass(Vector3(0, 0.08, 0))
	# by the post under the board, as one carries a placard: what is drawn on it to the sky, no foot of it towards him
	var up := (spot(0, 0, 0) - spot(0, -1, 0)).normalized()
	k.grip_a(spot(0, -0.75, -0.04), up, Vector3(-0.87, 0, -0.5))
	k.grip_b(spot(0, -1.03, -0.04), up, Vector3(-0.87, 0, -0.5))
	k.part(1, Vector3(0, 0.1, 0.0))
	k.part(2, Vector3(0, -0.5, 0.0))

static func foot(k: PropKit) -> void:
	k.cyl(0.045, 0.05, HUB, DARK, {"top": 0.035})
	for a: float in [60.0, 180.0, 300.0]:
		var tip := HUB + Vector3(0, -0.03, REACH).rotated(Vector3.UP, deg_to_rad(a))
		k.rod(HUB, tip, 0.022, TUBE)
		k.cyl(0.028, 0.04, tip, RED)

## A place on the board: across, up along it, out from it.
static func spot(x: float, y: float, z: float) -> Vector3:
	return Vector3(0, 0.36, -0.08) + Basis.from_euler(Vector3(deg_to_rad(LEAN), 0, 0)) * Vector3(x, y, z)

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

## The lower half of the board and the foot, and sheets with what each had of the drawing. The upper half is a leftover of its own.
static func build_broken(k: PropKit) -> void:
	Torn.lump(k, Vector3(0.74, 0.48, 0.05), Vector3(0, -0.28, 0.01), Vector3(0.05, -0.76, -0.04), Vector3(-70, 9, 0), func(o: PropKit) -> void:
		Torn.slab(o, Transform3D.IDENTITY, [Vector2(-0.37, -0.52), Vector2(0.37, -0.52), Vector2(0.37, -0.1), Vector2(0.22, -0.04), Vector2(0.12, -0.12), Vector2(-0.05, -0.03), Vector2(-0.2, -0.13), Vector2(-0.37, -0.05)], 0.024, DARK)
		Torn.slab(o, Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.024)), [Vector2(-0.33, -0.48), Vector2(0.33, -0.48), Vector2(0.33, -0.16), Vector2(0.2, -0.08), Vector2(0.1, -0.17), Vector2(-0.06, -0.08), Vector2(-0.2, -0.18), Vector2(-0.33, -0.12)], 0.03, PAPER)
		o.box(Vector3(0.56, 0.024, 0.012), Vector3(0, -0.4, 0.038), DARK, {"bevel": 0.002})
		for i in 4:
			o.box(Vector3(0.08, 0.07 + 0.045 * i, 0.012), Vector3(-0.19 + 0.13 * i, -0.35 + 0.0225 * i, 0.038), [GREEN, BLUE, GREEN, BLUE][i], {"bevel": 0.002}))
	Torn.lump(k, Vector3(0.6, 0.12, 0.6), HUB, Vector3(-0.2, -0.8, 0.12), Vector3(0, 20, 9), func(o: PropKit) -> void:
		foot(o)
		o.rod(HUB, HUB + Vector3(0, 0.22, -0.03), 0.02, TUBE))
	Torn.lump(k, Vector3(0.7, 0.05, 0.08), Vector3.ZERO, Vector3(0.06, -0.86, 0.36), Vector3(0, -7, 0), func(o: PropKit) -> void:
		o.box(Vector3(0.7, 0.03, 0.08), Vector3.ZERO, DARK)
		for i in 3:
			o.cyl(0.013, 0.13, Vector3(-0.2 + 0.17 * i, 0.025, 0.01), [BLUE, RED, GREEN][i], {"rot": Vector3(0, 0, 90)}))
	for i in 4:
		Torn.lump(k, Vector3(0.4, 0.03, 0.4), Vector3.ZERO, [Vector3(-0.3, -0.66, -0.1), Vector3(0.36, -0.72, 0.16), Vector3(-0.1, -0.84, 0.46), Vector3(0.25, -0.6, -0.24)][i], Vector3([9, -8, 0, 12][i], [35, -28, 14, 62][i], [-7, 6, 0, -5][i]), sheet.bind(i))
	Torn.lump(k, Vector3(0.12, 0.1, 0.12), Vector3.ZERO, Vector3(0.4, -0.84, 0.4), Vector3(20, 0, 10), func(o: PropKit) -> void:      # one he had thrown away
		for i in 4:
			o.box(Vector3(0.1, 0.07, 0.09), Vector3.ZERO, PAPER.darkened(0.06 * i), {"rot": Vector3(35 * i, 50 * i, 25 * i), "bevel": 0.012}))

## A sheet torn across, bent up along one side, with its own bit of the meeting on it.
static func sheet(k: PropKit, i: int) -> void:
	var white := PAPER.darkened([0.0, 0.08, 0.04, 0.12][i])
	Torn.slab(k, Transform3D(Torn.UPWARD, Vector3.ZERO), [Vector2(-0.18, -0.2), Vector2(0.1, -0.2), Vector2(0.1, 0.2), Vector2(0.02, 0.15), Vector2(-0.05, 0.21), Vector2(-0.12, 0.14), Vector2(-0.18, 0.18)], 0.008, white)
	Torn.slab(k, Transform3D(Basis(Vector3.BACK, 0.5) * Torn.UPWARD, Vector3(0.098, 0, 0)), [Vector2(0, -0.2), Vector2(0.1, -0.19), Vector2(0.11, 0.17), Vector2(0, 0.2)], 0.008, white.darkened(0.1))
	var ink := func(x: float, z: float, w: float, d: float, turn: float, c: Color) -> void:
		k.box(Vector3(w, 0.008, d), Vector3(x, 0.005, z), c, {"rot": Vector3(0, turn, 0), "rough": 0.9, "bevel": 0.002})
	match i:
		0:
			ink.call(-0.04, 0.0, 0.26, 0.03, 40.0, RED)
			ink.call(0.02, -0.1, 0.1, 0.03, 0.0, RED)
			ink.call(0.055, -0.06, 0.03, 0.1, 0.0, RED)
		1:
			ink.call(-0.04, -0.09, 0.22, 0.034, 0.0, BLUE)
			ink.call(-0.07, 0.0, 0.14, 0.022, 0.0, DARK)
			ink.call(-0.05, 0.06, 0.18, 0.022, 0.0, DARK)
		2:
			ink.call(-0.11, 0.06, 0.07, 0.12, 0.0, GREEN)
			ink.call(0.0, 0.02, 0.07, 0.2, 0.0, BLUE)
		3:
			ink.call(-0.05, -0.03, 0.2, 0.03, -35.0, GREEN)
