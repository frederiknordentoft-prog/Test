extends RefCounted
const BITE := 1.0
const SHOVE := 1.15
const MAT := Defs.Mat.METAL
const Fridge := preload("res://props/fridge/build.gd")
const LINER := Color(0.68, 0.78, 0.83)
const RAIL := Color(0.35, 0.62, 0.76)
const Bits := preload("res://props/plate_stack/build.gd")
const W := 0.62
const H := 1.06
const WALL := -0.097                     ## the face of the wall it hangs on, wide open

## Its inside to +Z, with all that stands in the shelves; the handle is on the back.
static func build(k: PropKit) -> void:
	k.stack(1)
	for y: float in [-0.46, -0.08, 0.26]:
		k.box(Vector3(0.48, 0.02, 0.12), Vector3(0, y, 0.075), LINER, {"bevel": 0.005, "rough": 0.4})
	for y: float in [-0.46, 0.26]:
		_rail(k, Vector3(0, y + 0.03, 0.137), 0.5, 0.0)
	# the top corner is bent back and the slab dented; the middle rail has snapped
	Bits.worn(k, _slab, Bits.dents([[Vector3(0.32, 0.54, 0.0), 0.3, Vector3(-0.07, -0.1, -0.09)], [Vector3(-0.31, -0.25, 0.0), 0.16, Vector3(0.025, 0, -0.01)], [Vector3(-0.05, 0.05, -0.05), 0.2, Vector3(0, 0, 0.03)]]), 0.05)
	k.stack(2)
	_rail(k, Vector3(0, -0.05, 0.137), 0.5, 0.0)
	k.main()
	# milk, juice and a bottle at the bottom
	carton(k, Vector3(-0.17, -0.335, 0.078), Fridge.FOOD[2])
	carton(k, Vector3(-0.075, -0.335, 0.078), Fridge.FOOD[0])
	k.cyl(0.042, 0.19, Vector3(0.03, -0.355, 0.078), Fridge.FOOD[3], {"rough": 0.305})
	k.cyl(0.042, 0.05, Vector3(0.03, -0.235, 0.078), Fridge.FOOD[3], {"top": 0.02, "rough": 0.305})
	k.cyl(0.024, 0.026, Vector3(0.03, -0.2, 0.078), Color(0.86, 0.86, 0.84), {"rough": 0.755})
	k.cyl(0.036, 0.17, Vector3(0.15, -0.365, 0.078), Color(0.1, 0.35, 0.18), {"rough": 0.155})
	k.cyl(0.036, 0.06, Vector3(0.15, -0.25, 0.078), Color(0.1, 0.35, 0.18), {"top": 0.014, "rough": 0.155})
	k.cyl(0.015, 0.06, Vector3(0.15, -0.195, 0.078), Color(0.85, 0.7, 0.3), {"rough": 0.755})
	# ketchup, mustard and jam in the middle
	for b: Array in [[-0.17, 0], [-0.075, 1]]:
		k.cyl(0.036, 0.13, Vector3(b[0], 0.0, 0.078), Fridge.FOOD[b[1]], {"top": 0.028, "rough": 0.305})
		k.cyl(0.026, 0.045, Vector3(b[0], 0.085, 0.078), Color(0.86, 0.86, 0.84), {"top": 0.012, "rough": 0.755})
	k.cyl(0.044, 0.09, Vector3(0.04, -0.02, 0.078), Color(0.5, 0.05, 0.2), {"rough": 0.205})
	k.cyl(0.046, 0.024, Vector3(0.04, 0.035, 0.078), Color(0.95, 0.85, 0.5), {"rough": 0.755})
	k.box(Vector3(0.1, 0.07, 0.075), Vector3(0.155, -0.035, 0.078), Fridge.FOOD[1], {"bevel": 0.006})
	# eggs on top
	for i in 6:
		k.ball(0.032, Vector3(-0.19 + 0.076 * i, 0.31, 0.078), Color(0.86, 0.6, 0.4) if i % 2 else Color(0.96, 0.9, 0.8), {"squash": Vector3(0.9, 1.25, 0.9), "rough": 0.755})
	for y: float in [-0.1, 0.18]:
		k.rod(Vector3(0.25, y, -0.04), Vector3(0.25, y, -0.08), 0.012, Fridge.STEEL, {"rough": 0.755})
	k.rod(Vector3(0.25, -0.13, -0.08), Vector3(0.25, 0.21, -0.08), 0.016, Fridge.STEEL, {"metal": 0.5, "rough": 0.755})
	k.wear()
	_rail(k, Vector3(-0.115, -0.056, 0.14), 0.26, -7.0)
	_rail(k, Vector3(0.15, -0.09, 0.15), 0.21, 33.0)
	for way: Array in [[[0.12, 0.44], [0.05, 0.4], [0.03, 0.43], [-0.07, 0.38], [-0.12, 0.4], [-0.21, 0.35]], [[0.03, 0.43], [0.0, 0.47], [-0.06, 0.475]], [[-0.22, 0.22], [-0.12, 0.17], [-0.09, 0.2], [0.04, 0.13], [0.1, 0.15], [0.2, 0.1]]]:
		Bits.crack(k, way.map(func(p: Array) -> Vector3: return Vector3(p[0], p[1], 0.025)), Vector3.BACK, 0.02, Fridge.DARK)
	k.mount()
	for y: float in [-0.4, 0.4]:
		k.box(Vector3(0.18, 0.17, 0.024), Vector3(-0.43, y, WALL + 0.012), Fridge.STEEL.darkened(0.3), {"bevel": 0.005})
		k.cyl(0.018, 0.12, Vector3(-0.335, y, WALL + 0.04), Fridge.DARK, {"rough": 0.755})
		k.box(Vector3(0.06, 0.06, 0.05), Vector3(-0.31, y, WALL + 0.035), Fridge.STEEL.darkened(0.3), {"bevel": 0.005})
		for s: float in [1.0, -1.0]:
			k.cyl(0.016, 0.012, Vector3(-0.46, y + 0.05 * s, WALL + 0.026), Fridge.DARK, {"rot": Vector3(90, 0, 0), "rough": 0.755})
	k.torn()
	for y: float in [-0.4, 0.4]:
		k.hole(0.085, Vector3(-0.43, y, WALL + 0.002), 21 + int(y * 10.0))
	k.box(Vector3(0.18, 0.17, 0.024), Vector3(-0.43, 0.34, WALL + 0.02), Fridge.STEEL.darkened(0.3), {"rot": Vector3(0, 0, 35)})
	k.solid_box(Vector3(W, H, 0.06), Vector3(0, 0, -0.02))
	k.solid_box(Vector3(0.5, 0.86, 0.12), Vector3(0, -0.06, 0.08))
	k.solid_box(Vector3(0.05, 0.36, 0.05), Vector3(0.25, 0.04, -0.072))
	k.grip_a(Vector3(-W * 0.5 + 0.024, -0.02, -0.03), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5 - 0.024, -0.02, -0.03), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func _slab(k: PropKit) -> void:
	k.box(Vector3(W, H, 0.06), Vector3(0, 0, -0.02), Fridge.WHITE, {"bevel": 0.02, "rough": 0.3})
	k.box(Vector3(W - 0.05, H - 0.05, 0.016), Vector3(0, 0, 0.01), Fridge.DARK, {"bevel": 0.004})
	k.box(Vector3(W - 0.11, H - 0.11, 0.016), Vector3(0, 0, 0.016), LINER, {"bevel": 0.004, "rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.024, H - 0.13, 0.05), Vector3(0.245 * s, 0, 0.04), LINER, {"bevel": 0.006, "rough": 0.4})

static func _rail(k: PropKit, at: Vector3, long: float, tilt: float) -> void:
	k.box(Vector3(long, 0.06, 0.016), at, RAIL, {"rot": Vector3(0, 0, tilt), "bevel": 0.005, "rough": 0.3})

static func carton(k: PropKit, at: Vector3, color: Color) -> void:
	k.box(Vector3(0.078, 0.2, 0.078), at, Color(0.86, 0.86, 0.84), {"bevel": 0.004})
	k.box(Vector3(0.082, 0.08, 0.082), at + Vector3(0, -0.01, 0), color, {"bevel": 0.004})
	k.box(Vector3(0.076, 0.055, 0.055), at + Vector3(0, 0.1, 0), color, {"rot": Vector3(45, 0, 0), "bevel": 0.003})
	k.box(Vector3(0.078, 0.034, 0.012), at + Vector3(0, 0.148, 0), Color(0.86, 0.86, 0.84), {"bevel": 0.003})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.6, 0.48, 0.05), Vector3(0.02, 0.27, -0.02), Fridge.WHITE, {"rot": Vector3(0, 0, 9)})
	k.piece(Vector3(0.6, 0.45, 0.05), Vector3(-0.02, -0.28, -0.02), Fridge.WHITE, {"rot": Vector3(0, 0, -7)})
	k.piece(Vector3(0.46, 0.36, 0.02), Vector3(0.02, 0.27, 0.03), LINER, {"rot": Vector3(0, 0, 14)})
	for i in 3:
		k.piece(Vector3(0.46, 0.06, 0.02), Vector3(0.05 * (i - 1), -0.42 + 0.36 * i, 0.1), RAIL, {"rot": Vector3(0, 0, 12 * i - 14)})
	for i in 8:
		k.piece(Vector3(0.07, 0.17 if i % 2 else 0.09, 0.07), Vector3(-0.22 + 0.15 * (i % 4), -0.3 + 0.36 * (i / 4), 0.12), Fridge.FOOD[(i * 2 + i / 4) % 5], {"rot": Vector3(10, 0, 25 * (i % 3) - 25)})
