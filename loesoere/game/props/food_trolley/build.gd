extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"food_trolley_dish"]
const Bits := preload("res://props/stand_mixer/build.gd")
const STEEL := Color(0.86, 0.88, 0.9)
const DECK := Color(0.16, 0.15, 0.17)
const RUBBER := Color(0.05, 0.05, 0.05)
const HANDLE := Color(0.85, 0.2, 0.1)
const SHINY := {"metal": 0.25, "rough": 0.3}
const SHEET := {"metal": 0.25, "rough": 0.35}
const Dish := preload("res://props/food_trolley_dish/build.gd")
const KETCHUP := Color(0.8, 0.08, 0.06)
const MUSTARD := Color(0.95, 0.72, 0.1)
const SAUCE := Color(0.86, 0.52, 0.1)
const FLOOR := -0.5
const TOP := 0.33                      ## upper side of the two decks
const LOW := -0.17

## Two decks on castors, 55 by 86 cm, the handle towards whoever pushes it (+Z). One covered dish below, four on top.
static func build(k: PropKit) -> void:
	for y: float in [TOP, LOW]:
		k.box(Vector3(0.52, 0.03, 0.84), Vector3(0, y - 0.015, 0), DECK)
		for s: float in [1.0, -1.0]:
			if y == LOW or s < 0.0:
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
	for i: int in [0, 3]:
		bun(k, roll(i))
	bottle(k, Vector3(0.1, TOP, 0.29), Vector3.UP, KETCHUP)
	k.box(Vector3(0.4, 0.09, 0.42), Vector3(0, LOW + 0.045, -0.16), STEEL, SHEET)
	k.box(Vector3(0.17, 0.02, 0.37), Vector3(-0.095, LOW + 0.088, -0.16), Color(0.3, 0.6, 0.15))
	k.box(Vector3(0.17, 0.02, 0.37), Vector3(0.095, LOW + 0.088, -0.16), Color(0.95, 0.45, 0.08))
	var at: Array[Vector3] = [Vector3(0.05, LOW, 0.24), Vector3(0.127, TOP, -0.01), Vector3(-0.127, TOP, -0.01), Vector3(0.127, TOP, -0.27), Vector3(-0.127, TOP, -0.27)]
	for i in 5:
		k.stack(i + 1)
		Dish.dish(k, at[i])
	# stands and is straight until the last blow
	k.stack(2)
	for i: int in [1, 2, 4]:
		bun(k, roll(i))
	bottle(k, Vector3(0.185, TOP, 0.29), Vector3.UP, MUSTARD)
	k.box(Vector3(0.025, 0.055, 0.86), Vector3(0.262, TOP + 0.002, 0), STEEL, SHEET)
	k.wear()
	# the side of the frame is bent out; what was on top is spilt, with a cover and the broken plate lying in it
	var side := [Vector3(0.262, TOP + 0.002, -0.42), Vector3(0.268, TOP, -0.2), Vector3(0.325, TOP - 0.035, -0.03), Vector3(0.3, TOP - 0.015, 0.1), Vector3(0.262, TOP + 0.002, 0.24), Vector3(0.262, TOP + 0.002, 0.42)]
	for i in 5:
		var a: Vector3 = side[i]
		var b: Vector3 = side[i + 1]
		k.box(Vector3(0.025, 0.055, a.distance_to(b) + 0.012), (a + b) * 0.5, STEEL if i in [0, 4] else STEEL.darkened(0.12), {"rot": Vector3(rad_to_deg(-asin((b - a).normalized().y)), rad_to_deg(atan2(b.x - a.x, b.z - a.z)), 0)}.merged(SHEET))
	var deck := Bits.lathe(Transform3D(Basis.IDENTITY, Vector3(0, TOP + 0.002, 0)), [])
	Bits.sheet(k, Bits.blob(0.15, 0.4, 7, Vector2(-0.05, -0.22), Vector2(1.15, 0.9)), deck, SAUCE, {"rough": 0.2}, 0.05)
	Bits.sheet(k, Bits.blob(0.07, 0.4, 3, Vector2(0.14, -0.03), Vector2(1.0, 1.3)), deck, SAUCE, {"rough": 0.2}, 0.05)
	for i in 13:
		k.ball(0.013, Vector3(-0.07 + 0.026 * sqrt(i) * sin(i * 2.4) * 1.3, TOP + 0.01, -0.2 + 0.03 * sqrt(i) * cos(i * 2.4)), Dish.SALAD if i % 3 else Color(0.95, 0.45, 0.08))
	cover(k, Transform3D(Basis(Vector3(1, 0, 0.5).normalized(), 1.9), Vector3(0.12, TOP + 0.075, -0.27)))
	for p: Array in [[-0.15, -0.06, 0.4], [-0.02, -0.07, 2.6], [-0.18, -0.37, 0.7]]:
		Bits.slab(k, Bits.pie(0.1, -0.6, 0.6), 0.0, 0.014, Dish.PLATE, {"rough": 0.3}, Transform3D(Basis(Vector3.UP, p[2]) * Basis(Vector3.RIGHT, 0.12), Vector3(p[0], TOP + 0.006, p[1])))
	bottle(k, Vector3(0.21, TOP + 0.03, 0.16), Vector3(-0.8, 0, 0.35), MUSTARD)
	Bits.sheet(k, Bits.blob(0.035, 0.35, 5, Vector2(0.03, 0.2), Vector2(1.4, 0.7)), deck, MUSTARD, {"rough": 0.3})
	bun(k, Vector3(-0.17, TOP + 0.035, 0.08))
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

static func roll(i: int) -> Vector3:
	return Vector3(-0.18 + 0.08 * (i % 3) + 0.04 * (i / 3), TOP + 0.06, 0.25 if i < 3 else 0.32)

static func bun(k: PropKit, at: Vector3) -> void:
	k.ball(0.046, at, Color(0.88, 0.62, 0.3), {"squash": Vector3(1, 0.75, 1)})

static func bottle(k: PropKit, at: Vector3, way: Vector3, color: Color) -> void:
	way = way.normalized()
	k.rod(at, at + way * 0.12, 0.03, color)
	k.rod(at + way * 0.12, at + way * 0.17, 0.026, color, {"top": 0.01})

## The steel cover of a dish without the dish: hollow.
static func cover(k: PropKit, xf: Transform3D) -> void:
	var cut := PackedVector2Array()
	for r: float in [0.095, 0.087]:
		for i in 8:
			var a := PI * 0.5 * (i if r > 0.09 else 7 - i) / 7.0
			cut.append(Vector2(cos(a) * r, sin(a) * r * 0.85))
	Bits.turned(k, cut, 0.0, TAU, Dish.DOME, {"metal": 0.35, "rough": 0.2}, xf)
	k.ball(0.021, xf * Vector3(0, 0.1, 0), Color(0.08, 0.08, 0.09))

static func build_broken(k: PropKit) -> void:
	# the decks with their frame, legs with the wheels on, the handle, and everything that stood on it
	for i in 2:
		Bits.chunk(k, Vector3(0.52, 0.05, 0.42), Vector3(0.05 - 0.1 * i, 0.02 * i, -0.3 + 0.5 * i), Vector3(0, 8 - 20 * i, 4), func(c: PropKit) -> void:
			c.box(Vector3(0.52, 0.03, 0.42), Vector3.ZERO, DECK)
			for s: float in [1.0, -1.0]:
				c.box(Vector3(0.025, 0.055, 0.43), Vector3(0.262 * s, 0.01, 0), STEEL, SHEET)
			c.box(Vector3(0.52, 0.055, 0.025), Vector3(0, 0.01, -0.21 if i == 0 else 0.21), STEEL, SHEET))
	for i in 4:
		Bits.chunk(k, Vector3(0.05, 0.05, 0.42), Vector3([-0.42, 0.42, -0.4, 0.4][i], 0, [-0.25, -0.2, 0.25, 0.3][i]), Vector3(0, [12, -16, 170, 200][i], 0), func(c: PropKit) -> void:
			c.rod(Vector3(0, 0, -0.22), Vector3(0, 0, 0.15), 0.017, STEEL, SHINY)
			c.box(Vector3(0.04, 0.05, 0.05), Vector3(0, 0, 0.15), STEEL, SHEET)
			c.cyl(0.05, 0.034, Vector3(0, 0.01, 0.2), RUBBER, {"rot": Vector3(0, 0, 90)})
			c.cyl(0.02, 0.038, Vector3(0, 0.01, 0.2), STEEL, {"rot": Vector3(0, 0, 90)}))
	Bits.chunk(k, Vector3(0.5, 0.05, 0.08), Vector3(0.02, 0.02, 0.52), Vector3(0, -8, 0), func(c: PropKit) -> void:
		c.rod(Vector3(-0.25, 0, 0), Vector3(0.25, 0, 0), 0.017, STEEL, SHINY)
		c.rod(Vector3(-0.2, 0, 0), Vector3(0.2, 0, 0), 0.024, HANDLE)
		for s: float in [1.0, -1.0]:
			c.ball(0.022, Vector3(0.25 * s, 0, 0), STEEL, SHINY)
			c.rod(Vector3(0.25 * s, 0, 0), Vector3(0.25 * s, 0, -0.1), 0.017, STEEL, SHINY))
	for i in 3:
		Bits.chunk(k, Vector3(0.18, 0.09, 0.18), Vector3([-0.12, 0.17, -0.14][i], 0.09, [-0.38, 0.22, 0.12][i]), Vector3([0, 115, 20][i], 40 * i, 0), func(c: PropKit) -> void: cover(c, Transform3D(Basis.IDENTITY, Vector3(0, -0.04, 0))))
		Bits.chunk(k, Vector3(0.2, 0.02, 0.2), Vector3([0.14, -0.02, 0.2][i], 0.06, [-0.3, 0.32, 0.0][i]), Vector3(8 * i, 50 * i, 0), func(c: PropKit) -> void:
			if i == 0:
				c.cyl(0.08, 0.018, Vector3.ZERO, Dish.PLATE, {"top": 0.124, "rough": 0.3})
				c.cyl(0.085, 0.004, Vector3(0, 0.009, 0), SAUCE, {"rough": 0.2})
				for j in 4:
					c.ball(0.022, Vector3(sin(j * 1.6) * 0.04, 0.018, cos(j * 1.6) * 0.04), Dish.TOMATO if j % 2 else Dish.SALAD, {"squash": Vector3(1, 0.7, 1)})
			else:
				Bits.slab(c, Bits.pie(0.12, -1.4, 1.4), -0.007, 0.007, Dish.PLATE, {"rough": 0.3}))
	for i in 4:
		Bits.chunk(k, Vector3(0.09, 0.06, 0.09), Vector3([-0.05, 0.06, -0.24, 0.3][i], 0.09, [0.02, -0.1, 0.3, 0.42][i]), Vector3.ZERO, func(c: PropKit) -> void: bun(c, Vector3.ZERO))
	for i in 2:
		Bits.chunk(k, Vector3(0.17, 0.06, 0.06), Vector3(-0.15 + 0.33 * i, 0.08, -0.12 - 0.05 * i), Vector3(0, 30 + 100 * i, 0), func(c: PropKit) -> void: bottle(c, Vector3(-0.08, 0, 0), Vector3.RIGHT, [KETCHUP, MUSTARD][i]))
