extends RefCounted
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"food_trolley_dish"]
const STEEL := Color(0.86, 0.88, 0.9)
const DECK := Color(0.16, 0.15, 0.17)
const RUBBER := Color(0.05, 0.05, 0.05)
const HANDLE := Color(0.85, 0.2, 0.1)
const SHINY := {"metal": 0.25, "rough": 0.3}
const SHEET := {"metal": 0.25, "rough": 0.35}
const Dish := preload("res://props/food_trolley_dish/build.gd")
const FLOOR := -0.5
const TOP := 0.33                      ## upper side of the two decks
const LOW := -0.17

## Two decks on castors, 55 by 86 cm, the handle towards whoever pushes it (+Z). One covered dish below, four on top.
static func build(k: PropKit) -> void:
	for y: float in [TOP, LOW]:
		k.box(Vector3(0.52, 0.03, 0.84), Vector3(0, y - 0.015, 0), DECK)
		for s: float in [1.0, -1.0]:
			k.box(Vector3(0.025, 0.055, 0.86), Vector3(0.262 * s, y + 0.002, 0), STEEL, SHEET)
			k.box(Vector3(0.52, 0.055, 0.025), Vector3(0, y + 0.002, 0.42 * s), STEEL, SHEET)
	for x: float in [0.25, -0.25]:
		for z: float in [0.4, -0.4]:
			k.rod(Vector3(x, FLOOR + 0.1, z), Vector3(x, TOP, z), 0.017, STEEL, SHINY)
			k.box(Vector3(0.04, 0.05, 0.05), Vector3(x, FLOOR + 0.1, z), STEEL, SHEET)
			k.cyl(0.05, 0.034, Vector3(x, FLOOR + 0.05, z + 0.015), RUBBER, {"rot": Vector3(0, 0, 90)})
		k.rod(Vector3(x, TOP, 0.4), Vector3(x, 0.44, 0.5), 0.017, STEEL, SHINY)
		k.ball(0.022, Vector3(x, 0.44, 0.5), STEEL, SHINY)
	k.rod(Vector3(-0.25, 0.44, 0.5), Vector3(0.25, 0.44, 0.5), 0.017, STEEL, SHINY)
	k.rod(Vector3(-0.2, 0.44, 0.5), Vector3(0.2, 0.44, 0.5), 0.024, HANDLE)
	# what goes with it: rolls in a basket, ketchup and mustard; and a pan of peas and carrots below
	k.box(Vector3(0.25, 0.05, 0.17), Vector3(-0.1, TOP + 0.025, 0.29), Color(0.62, 0.4, 0.2), {"rough": 0.95})
	for i in 5:
		k.ball(0.046, Vector3(-0.18 + 0.08 * (i % 3) + 0.04 * (i / 3), TOP + 0.06, 0.25 if i < 3 else 0.32), Color(0.88, 0.62, 0.3), {"squash": Vector3(1, 0.75, 1)})
	for i in 2:
		k.cyl(0.03, 0.12, Vector3(0.1 + 0.085 * i, TOP + 0.06, 0.29), [Color(0.8, 0.08, 0.06), Color(0.95, 0.72, 0.1)][i])
		k.cyl(0.026, 0.05, Vector3(0.1 + 0.085 * i, TOP + 0.145, 0.29), [Color(0.8, 0.08, 0.06), Color(0.95, 0.72, 0.1)][i], {"top": 0.01})
	k.box(Vector3(0.4, 0.09, 0.42), Vector3(0, LOW + 0.045, -0.16), STEEL, SHEET)
	k.box(Vector3(0.17, 0.02, 0.37), Vector3(-0.095, LOW + 0.088, -0.16), Color(0.3, 0.6, 0.15))
	k.box(Vector3(0.17, 0.02, 0.37), Vector3(0.095, LOW + 0.088, -0.16), Color(0.95, 0.45, 0.08))
	var at: Array[Vector3] = [Vector3(0.05, LOW, 0.24), Vector3(0.127, TOP, -0.01), Vector3(-0.127, TOP, -0.01), Vector3(0.127, TOP, -0.27), Vector3(-0.127, TOP, -0.27)]
	for i in 5:
		k.stack(i + 1)
		Dish.dish(k, at[i])
	k.wear()
	# gravy where the dishes were, and the rim knocked out of line
	for i in 6:
		k.ball(0.05 + 0.014 * ((i * 3) % 4), Vector3(0.13 - 0.05 * i, TOP + 0.002, -0.28 + 0.045 * ((i * 2) % 5)), Color(0.75, 0.13, 0.05), {"squash": Vector3(1.2, 0.09, 0.8), "rot": Vector3(0, 40 * i, 0), "rough": 0.25})
	k.ball(0.035, Vector3(-0.14, TOP + 0.01, -0.3), Color(0.35, 0.65, 0.2), {"squash": Vector3(1.4, 0.5, 1)})
	k.box(Vector3(0.03, 0.06, 0.22), Vector3(0.285, TOP + 0.0, 0.1), STEEL.darkened(0.45), {"rot": Vector3(8, 14, -24)})
	k.box(Vector3(0.03, 0.06, 0.2), Vector3(-0.28, TOP + 0.0, -0.05), STEEL.darkened(0.45), {"rot": Vector3(-7, -12, 20)})
	k.solid_box(Vector3(0.55, 0.05, 0.86), Vector3(0, TOP - 0.01, 0))
	k.solid_box(Vector3(0.52, 0.12, 0.84), Vector3(0, LOW + 0.03, 0))
	k.solid_box(Vector3(0.54, 0.1, 0.86), Vector3(0, FLOOR + 0.05, 0))
	k.solid_box(Vector3(0.48, 0.15, 0.5), Vector3(0, TOP + 0.08, -0.14))
	k.solid_box(Vector3(0.52, 0.05, 0.05), Vector3(0, 0.44, 0.5))
	k.center_of_mass(Vector3(0, -0.15, 0))
	# both hands down on the handle, the thumbs inwards and a little up
	k.grip_a(Vector3(0.17, 0.44, 0.52), Vector3(-1, 0.35, 0), Vector3(0, -0.4, -1))
	k.grip_b(Vector3(-0.17, 0.44, 0.52), Vector3(1, 0.35, 0), Vector3(0, -0.4, -1))
	k.part(1, Vector3(0, TOP + 0.1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.5, 0.03, 0.42), Vector3(0, 0.3, -0.2), DECK, {"rot": Vector3(8, 6, 0)})
	k.piece(Vector3(0.5, 0.03, 0.42), Vector3(0.05, -0.15, 0.22), DECK, {"rot": Vector3(-6, 14, 0)})
	for i in 4:
		k.piece(Vector3(0.03, 0.6, 0.03), Vector3(0.32 * (1 if i % 2 else -1), 0.05, 0.25 * (1 if i < 2 else -1)), STEEL, {"rot": Vector3(12 * i, 0, 14 * (i - 2))})
	k.piece(Vector3(0.42, 0.045, 0.045), Vector3(0, 0.42, 0.48), HANDLE)
	for i in 3:
		k.piece(Vector3(0.04, 0.1, 0.1), Vector3(-0.2 + 0.2 * i, -0.4, 0.4), RUBBER)
	k.piece(Vector3(0.2, 0.016, 0.2), Vector3(0.14, 0.42, -0.1), Dish.PLATE, {"rot": Vector3(14, 30, 8)})
	k.piece(Vector3(0.12, 0.06, 0.1), Vector3(-0.1, 0.45, 0.2), Color(0.88, 0.62, 0.3))
