extends RefCounted
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"shelf_board", &"shelf_board"]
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
	k.mount()
	k.box(Vector3(0.05, 0.05, 0.16), Vector3(-0.47, 0.8, 0), Color(0.55, 0.56, 0.58), {"metal": 0.7})
	k.box(Vector3(0.12, 0.012, 0.05), Vector3(-0.42, 0.97, 0), Color(0.55, 0.56, 0.58), {"metal": 0.7})
	k.solid_box(Vector3(0.9, 1.9, 0.3))
	k.center_of_mass(Vector3(0, -0.1, 0))
	# flat palms against the front, fingers up and a little out
	k.grip_a(Vector3(0.27, 0.3, 0.15), Vector3(-1, 0.5, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.27, 0.3, 0.15), Vector3(1, 0.5, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0.43, 0, 0))
	k.part(2, Vector3(-0.43, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.4, 0.028, 0.28), Vector3(0.21 if i % 2 == 0 else -0.21, -0.8 + 0.36 * i, 0), WOOD)
	for i in 28:
		k.piece(Vector3(0.035, 0.22, 0.15), Vector3(-0.33 + 0.05 * (i % 14), -0.7 + 0.33 * (i % 5), 0.05 if i < 14 else -0.1), BOOKS[i % 6])
