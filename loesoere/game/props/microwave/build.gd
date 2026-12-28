extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate"]
const SHELL := Color(0.8, 0.79, 0.75)
const BLACK := Color(0.07, 0.07, 0.08)
const STEEL := Color(0.6, 0.62, 0.64)
const LIGHT := Color(0.95, 0.5, 0.1)
const GREEN := Color(0.25, 1.0, 0.45)
const Bits := preload("res://props/plate_stack/build.gd")
const WALL := -0.19                     ## the face of the wall it stands against

## Running: warm light behind the window, a dish on the turntable, green figures over the keys.
static func build(k: PropKit) -> void:
	k.stack(1)
	k.box(Vector3(0.5, 0.05, 0.34), Vector3(0, -0.12, -0.01), SHELL.darkened(0.3))
	var push := Bits.dents([[Vector3(0.14, 0.16, 0.0), 0.17, Vector3(0, -0.075, 0)], [Vector3(-0.27, 0.12, -0.1), 0.12, Vector3(0.045, -0.02, 0)]])
	Bits.worn(k, func(s: PropKit) -> void:
		s.box(Vector3(0.52, 0.31, 0.36), Vector3(0, 0.005, -0.01), SHELL, {"bevel": 0.018, "rough": 0.4})
		for i in 5:
			s.box(Vector3(0.2, 0.004, 0.014), Vector3(-0.12, 0.16, -0.14 + 0.032 * i), BLACK, {"bevel": 0.001}), push, 0.04)
	k.main()
	k.box(Vector3(0.52, 0.31, 0.03), Vector3(0, 0.005, 0.18), BLACK, {"bevel": 0.008, "rough": 0.3})
	k.box(Vector3(0.33, 0.23, 0.012), Vector3(-0.08, 0.005, 0.195), STEEL, {"bevel": 0.004, "rough": 0.35})
	k.box(Vector3(0.29, 0.19, 0.012), Vector3(-0.08, 0.005, 0.198), LIGHT, {"bevel": 0.003, "glow": 0.25})
	k.ball(0.06, Vector3(-0.08, -0.025, 0.204), Color(0.4, 0.13, 0.04), {"squash": Vector3(1, 0.85, 0.08), "rough": 0.755})
	k.box(Vector3(0.2, 0.024, 0.008), Vector3(-0.08, -0.062, 0.207), Color(0.86, 0.86, 0.84), {"bevel": 0.003})
	for y: float in [-0.09, 0.1]:
		k.rod(Vector3(0.105, y, 0.19), Vector3(0.105, y, 0.225), 0.01, STEEL, {"rough": 0.755})
	k.rod(Vector3(0.105, -0.12, 0.228), Vector3(0.105, 0.13, 0.228), 0.013, STEEL, {"rough": 0.305})
	k.box(Vector3(0.1, 0.05, 0.01), Vector3(0.195, 0.1, 0.196), GREEN.darkened(0.8), {"bevel": 0.002})
	for x: float in [0.17, 0.198, 0.222]:
		k.box(Vector3(0.016, 0.032, 0.006), Vector3(x, 0.1, 0.202), GREEN, {"bevel": 0.001, "glow": 1.0})
	for i in 9:
		k.box(Vector3(0.024, 0.024, 0.01), Vector3(0.163 + 0.032 * (i % 3), 0.045 - 0.034 * (i / 3), 0.197), SHELL, {"bevel": 0.004})
	k.box(Vector3(0.09, 0.036, 0.012), Vector3(0.195, -0.085, 0.197), Color(0.85, 0.15, 0.1), {"bevel": 0.005})
	for x: float in [-0.2, 0.2]:
		for z: float in [-0.13, 0.13]:
			k.cyl(0.022, 0.02, Vector3(x, -0.158, z), BLACK, {"rough": 0.755})
	k.wear()
	for way: Array in [[[0.05, -0.05], [0.13, -0.01], [0.2, 0.04]], [[0.16, 0.08], [0.14, 0.0], [0.11, -0.09]]]:      # creases across the dent
		var line := []
		for n in 9:
			var a: Array = way[mini(n / 4, 1)]
			var b: Array = way[mini(n / 4, 1) + 1]
			var t := (n - 4 * mini(n / 4, 1)) / 4.0
			line.append(push.call(Vector3(lerpf(a[0], b[0], t), 0.16, lerpf(a[1], b[1], t))) + Vector3.UP * 0.001)
		Bits.crack(k, line, Vector3.UP, 0.012, SHELL.darkened(0.55), {"both": true})
	# the pane is starred from one corner, over the light and not over the dish
	for way: Array in [[[-0.02, 0.06], [-0.07, 0.045], [-0.1, 0.055], [-0.16, 0.035], [-0.205, 0.045]], [[-0.02, 0.06], [0.0, 0.03], [-0.01, 0.0], [0.02, -0.03], [0.015, -0.075]], [[-0.02, 0.06], [-0.03, 0.08], [-0.05, 0.095]], [[-0.02, 0.06], [0.02, 0.07], [0.055, 0.06]]]:
		Bits.crack(k, way.map(func(p: Array) -> Vector3: return Vector3(p[0], p[1], 0.209)), Vector3.BACK, 0.013, Color(0.98, 0.98, 1.0))
	k.mount()
	k.rod(Vector3(0.22, -0.02, WALL + 0.02), Vector3(0.33, -0.03, WALL + 0.02), 0.012, BLACK, {"rough": 0.755})
	k.rod(Vector3(0.33, -0.03, WALL + 0.02), Vector3(0.39, -0.18, WALL + 0.04), 0.012, BLACK, {"rough": 0.755})
	k.box(Vector3(0.14, 0.14, 0.014), Vector3(0.39, -0.20, WALL + 0.007), Color(0.35, 0.36, 0.38), {"bevel": 0.004})
	k.box(Vector3(0.11, 0.11, 0.024), Vector3(0.39, -0.20, WALL + 0.012), Color(0.86, 0.86, 0.84), {"bevel": 0.006})
	k.box(Vector3(0.05, 0.05, 0.05), Vector3(0.39, -0.20, WALL + 0.045), BLACK, {"bevel": 0.012})
	# the shelf it stands on
	k.box(Vector3(0.68, 0.03, 0.43), Vector3(0, -0.184, WALL + 0.215), Color(0.72, 0.53, 0.32), {"bevel": 0.005})
	for x: float in [-0.22, 0.22]:
		k.box(Vector3(0.03, 0.2, 0.014), Vector3(x, -0.29, WALL + 0.007), STEEL, {"rough": 0.45})
		k.rod(Vector3(x, -0.38, WALL + 0.012), Vector3(x, -0.196, WALL + 0.33), 0.012, STEEL, {"rough": 0.755})
	k.solid_box(Vector3(0.52, 0.325, 0.38), Vector3(0, -0.005, 0))
	# under it, so it is lifted clear of his face
	k.grip_a(Vector3(-0.17, -0.172, 0.11), Vector3(0, 0, -1), Vector3(0.2, 1, 0))
	k.grip_b(Vector3(0.17, -0.172, 0.11), Vector3(0, 0, -1), Vector3(-0.2, 1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.4, 0.02, 0.32), Vector3(0.03, 0.15, -0.02), SHELL, {"rot": Vector3(0, 12, 8)})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.02, 0.26, 0.3), Vector3(0.26 * s, 0, -0.03), SHELL, {"rot": Vector3(0, 0, 14 * s)})
	k.piece(Vector3(0.33, 0.24, 0.025), Vector3(-0.1, -0.02, 0.22), BLACK, {"rot": Vector3(-30, 8, 0)})
	k.piece(Vector3(0.22, 0.13, 0.03), Vector3(-0.1, 0.0, 0.232), LIGHT, {"rot": Vector3(-30, 8, 0)})
	k.piece(Vector3(0.13, 0.27, 0.03), Vector3(0.2, 0, 0.2), BLACK, {"rot": Vector3(-20, -14, 0)})
	k.piece(Vector3(0.09, 0.09, 0.035), Vector3(0.195, -0.01, 0.206), SHELL, {"rot": Vector3(-20, -14, 0)})
	k.piece(Vector3(0.19, 0.012, 0.19), Vector3(0, -0.12, 0.1), Color(0.8, 0.92, 0.95), {"rot": Vector3(0, 30, 0), "rough": 0.1})
	k.piece(Vector3(0.1, 0.05, 0.08), Vector3(0.02, -0.07, 0.1), Color(0.6, 0.22, 0.08))
