extends RefCounted
const BITE := 1.4
const MAT := Defs.Mat.WOOD
const HOLD_S := 0.45
const BREAK_NS := 45.0
const BREAKS: Array[StringName] = [&"shelf_board", &"shelf_board"]
const Chair := preload("res://props/office_chair/build.gd")
const STEEL := Color(0.55, 0.56, 0.58)
const WOOD := Color(0.66, 0.5, 0.33)
const BOOKS: Array[Color] = [Color(0.62, 0.15, 0.13), Color(0.15, 0.3, 0.5), Color(0.86, 0.72, 0.3), Color(0.2, 0.42, 0.3), Color(0.85, 0.84, 0.8), Color(0.25, 0.22, 0.28)]

static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.03, 1.9, 0.3), Vector3(0.435 * s, 0, 0), WOOD, {"bevel": 0.006})
	for i in 6:
		k.box(Vector3(0.84, 0.028, 0.29), Vector3(0, -0.92 + 0.366 * i, 0), WOOD, {"bevel": 0.005})
	k.box(Vector3(0.84, 1.86, 0.008), Vector3(0, 0, -0.0), WOOD.darkened(0.25), {"bevel": 0.002})
	for i in 5:
		var x := -0.39
		var n := i * 7
		while x < 0.33:
			var w := 0.032 + 0.009 * ((n * 5) % 4)
			var h := 0.2 + 0.022 * ((n * 3) % 5)
			if (n * 11) % 9 != 4:
				k.box(Vector3(w - 0.004, h, 0.12), Vector3(x + w * 0.5, -0.905 + 0.366 * i + h * 0.5, 0.07 if (n + i) % 2 == 0 else -0.07), BOOKS[(n * 7 + i) % 6], {"bevel": 0.004})
				k.box(Vector3(w - 0.004, h * 0.95, 0.12), Vector3(x + w * 0.5, -0.905 + 0.366 * i + h * 0.48, -0.07 if (n + i) % 2 == 0 else 0.07), BOOKS[(n * 5 + i + 2) % 6], {"bevel": 0.004})
			x += w
			n += 1
	# an angle over each upper corner: one leg screwed to the wall above it, the other to its top
	k.mount()
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.09, 0.16, 0.014), Vector3(0.33 * s, 1.03, -0.143), STEEL, {"metal": 0.5, "rough": 0.4})
		k.box(Vector3(0.09, 0.014, 0.2), Vector3(0.33 * s, 0.957, -0.05), STEEL, {"metal": 0.5, "rough": 0.4})
		for at: Vector3 in [Vector3(0.33 * s, 1.065, -0.134), Vector3(0.33 * s, 0.966, 0.01)]:
			k.ball(0.016, at, STEEL.darkened(0.6))
	k.solid_box(Vector3(0.9, 1.9, 0.3))
	k.center_of_mass(Vector3(0, -0.1, 0))
	# flat palms against the front, fingers up and a little out
	k.grip_a(Vector3(0.27, 0.3, 0.15), Vector3(-1, 0.5, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.27, 0.3, 0.15), Vector3(1, 0.5, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0.43, 0, 0))
	k.part(2, Vector3(-0.43, 0, 0))

## Two long boards are left as things: here the other side, the top, what is left of the back, short shelves, and the books.
static func build_broken(k: PropKit) -> void:
	Chair.loose(k, Vector3(0.12, 1.3, 0.3), Vector3(-0.42, 0.05, -0.06), Vector3(6, 14, 9), func(p: PropKit) -> void:
		p.box(Vector3(0.03, 1.3, 0.3), Vector3.ZERO, WOOD, {"bevel": 0.006})
		for i in 3:
			p.box(Vector3(0.09 + 0.05 * (i % 2), 0.028, 0.28), Vector3(0.06, -0.42 + 0.4 * i, 0), WOOD.darkened(0.1), {"rot": Vector3(0, 0, 8 * i - 8), "bevel": 0.005}))
	k.piece(Vector3(0.9, 0.03, 0.3), Vector3(0.06, 0.88, 0), WOOD, {"rot": Vector3(12, -10, -16)})
	k.piece(Vector3(0.46, 1.0, 0.012), Vector3(0.12, 0.2, -0.14), WOOD.darkened(0.25), {"rot": Vector3(-6, 0, -13)})
	k.piece(Vector3(0.3, 0.5, 0.012), Vector3(-0.12, -0.6, -0.14), WOOD.darkened(0.25), {"rot": Vector3(-14, 0, 24)})
	for i in 4:
		k.piece(Vector3(0.42 + 0.2 * (i % 2), 0.028, 0.28), Vector3(0.24 - 0.3 * (i % 2), -0.8 + 0.4 * i, 0.04), WOOD, {"rot": Vector3(14 * (i % 3) - 10, 22 * i - 30, 24 - 17 * i)})
	for i in 24:
		var at := Vector3(-0.38 + 0.19 * (i * 3 % 5), -0.86 + 0.07 * i, 0.12 + 0.1 * (i % 3))
		Chair.loose(k, Vector3(0.05, 0.22, 0.16), at, Vector3(47 * i, 71 * i, 90 if i % 3 else 20), func(p: PropKit) -> void:
			var color := BOOKS[i % 6]
			if i % 4 == 0:                                     # fallen open
				for s: float in [1.0, -1.0]:
					p.box(Vector3(0.15, 0.012, 0.22), Vector3(0.075 * s, 0, 0), color, {"rot": Vector3(0, 0, 14 * s), "bevel": 0.003})
					p.box(Vector3(0.135, 0.02, 0.2), Vector3(0.07 * s, 0.014, 0), BOOKS[4].lightened(0.4), {"rot": Vector3(0, 0, 14 * s), "bevel": 0.004})
			else:
				p.box(Vector3(0.036, 0.2, 0.145), Vector3(0, 0, 0.006), BOOKS[4].lightened(0.4), {"bevel": 0.003})
				p.box(Vector3(0.012, 0.22, 0.155), Vector3(0.022, 0, 0), color, {"bevel": 0.003})
				p.box(Vector3(0.012, 0.22, 0.155), Vector3(-0.022, 0, 0), color, {"bevel": 0.003})
				p.box(Vector3(0.05, 0.22, 0.012), Vector3(0, 0, -0.075), color, {"bevel": 0.003}))
