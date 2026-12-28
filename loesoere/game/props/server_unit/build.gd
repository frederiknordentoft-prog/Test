extends RefCounted
const BITE := 1.25
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate"]
const CASE := Color(0.17, 0.18, 0.2)
const FRONT := Color(0.05, 0.05, 0.06)
const TRAY := Color(0.45, 0.47, 0.5)
const STEEL := Color(0.68, 0.7, 0.73)
const GREEN := Color(0.2, 1.0, 0.35)
const AMBER := Color(1.0, 0.55, 0.08)
const WALL := -0.27                    ## the face of the wall it is screwed to

## The front with its drives to +Z.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.44, 0.19, 0.46), Vector3(0, 0, -0.02), CASE, {"bevel": 0.008, "metal": 0.3, "rough": 0.5})
	k.box(Vector3(0.52, 0.2, 0.03), Vector3(0, 0, 0.215), FRONT, {"bevel": 0.006})
	for i in 8:
		drive(k, i)
	for s: float in [1.0, -1.0]:
		handle(k, s)
	# the lid: three fans in a row, slots behind them, the label
	k.box(Vector3(0.42, 0.012, 0.36), Vector3(0, 0.097, -0.05), TRAY.darkened(0.25), {"bevel": 0.003, "metal": 0.3, "rough": 0.5})
	for i in 3:
		fan(k, Vector3(0.132 * (i - 1), 0.104, 0.05))
	for i in 5:
		k.box(Vector3(0.2, 0.006, 0.014), Vector3(-0.09, 0.102, -0.09 - 0.028 * i), FRONT, {"bevel": 0.001})
	label(k)
	k.wear()
	k.box(Vector3(0.17, 0.012, 0.02), Vector3(0.06, 0.113, 0.0), STEEL, {"rot": Vector3(0, 35, 0), "metal": 0.6})
	k.box(Vector3(0.12, 0.03, 0.16), Vector3(-0.16, 0.1, -0.17), FRONT, {"rot": Vector3(9, 20, -12)})
	k.box(Vector3(0.04, 0.15, 0.03), Vector3(-0.075, -0.02, 0.262), TRAY, {"rot": Vector3(18, 0, 12)})
	for i in 3:
		k.rod(Vector3(-0.1 - 0.03 * i, 0.1, -0.1), Vector3(-0.13 - 0.04 * i, 0.17, -0.06 + 0.03 * i), 0.01, [Color(0.85, 0.15, 0.1), Color(0.95, 0.75, 0.08), GREEN.darkened(0.3)][i])
	k.mount()
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.07, 0.6, 0.02), Vector3(0.262 * s, 0.02, WALL + 0.01), STEEL, {"metal": 0.5, "bevel": 0.004})
		for i in 6:
			k.cyl(0.013, 0.01, Vector3(0.272 * s, 0.27 - 0.1 * i, WALL + 0.02), FRONT, {"rot": Vector3(90, 0, 0), "rough": 0.6})
		# an arm out along each side of it, screwed to the case and held from below
		k.box(Vector3(0.024, 0.07, 0.45), Vector3(0.233 * s, 0.04, WALL + 0.225), STEEL, {"metal": 0.5, "bevel": 0.004})
		k.box(Vector3(0.06, 0.012, 0.45), Vector3(0.25 * s, 0.08, WALL + 0.225), STEEL, {"metal": 0.5, "bevel": 0.003})
		for z: float in [0.12, 0.34]:
			k.cyl(0.014, 0.012, Vector3(0.255 * s, 0.088, WALL + z), FRONT, {"rough": 0.6})
		k.rod(Vector3(0.25 * s, -0.25, WALL + 0.02), Vector3(0.25 * s, 0.04, WALL + 0.42), 0.014, STEEL, {"metal": 0.5})
	k.box(Vector3(0.6, 0.06, 0.016), Vector3(0, 0.26, WALL + 0.026), STEEL, {"metal": 0.5, "bevel": 0.004})
	k.solid_box(Vector3(0.46, 0.2, 0.47), Vector3(0, 0, -0.02))
	k.solid_box(Vector3(0.52, 0.2, 0.05), Vector3(0, 0, 0.23))
	k.grip_a(Vector3(-0.22, -0.03, -0.2), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.22, -0.03, -0.2), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func drive(k: PropKit, i: int) -> void:
	var x := 0.048 * (i - 3.5)
	k.box(Vector3(0.04, 0.15, 0.022), Vector3(x, -0.008, 0.228), TRAY, {"bevel": 0.005, "metal": 0.3, "rough": 0.45})
	k.box(Vector3(0.024, 0.07, 0.01), Vector3(x, -0.03, 0.24), FRONT, {"bevel": 0.002})
	k.box(Vector3(0.026, 0.024, 0.012), Vector3(x, 0.045, 0.24), AMBER if i == 5 else GREEN, {"bevel": 0.003, "glow": 2.0})

static func handle(k: PropKit, s: float) -> void:
	k.rod(Vector3(0.232 * s, 0.065, 0.27), Vector3(0.232 * s, -0.065, 0.27), 0.013, STEEL, {"metal": 0.5, "rough": 0.35})
	for y: float in [0.065, -0.065]:
		k.rod(Vector3(0.232 * s, y, 0.22), Vector3(0.232 * s, y, 0.275), 0.013, STEEL, {"metal": 0.5, "rough": 0.35})

static func fan(k: PropKit, c: Vector3) -> void:
	k.cyl(0.058, 0.01, c, FRONT, {"rough": 0.6})
	k.ring(0.062, 0.014, c + Vector3(0, 0.004, 0), STEEL, {"metal": 0.5, "rough": 0.4})
	for j in 5:
		k.box(Vector3(0.022, 0.006, 0.04), c + Vector3(0, 0.007, 0.03).rotated(Vector3.UP, TAU * j / 5.0), TRAY, {"rot": Vector3(0, 72 * j, 18), "bevel": 0.001})
	k.cyl(0.016, 0.02, c, STEEL)

static func label(k: PropKit) -> void:
	k.box(Vector3(0.13, 0.006, 0.09), Vector3(0.12, 0.103, -0.14), Color(0.95, 0.75, 0.08), {"bevel": 0.001})
	k.box(Vector3(0.09, 0.004, 0.02), Vector3(0.12, 0.107, -0.125), FRONT, {"bevel": 0.001})
	k.box(Vector3(0.06, 0.004, 0.016), Vector3(0.105, 0.107, -0.155), FRONT, {"bevel": 0.001})

## The lid torn off with two of its fans, the front in two with the drives still in it, and the board bare in its tray.
static func build_broken(k: PropKit) -> void:
	Torn.lump(k, Vector3(0.42, 0.06, 0.4), Vector3.ZERO, Vector3(0.06, -0.09, -0.02), Vector3(0, -8, 0), func(o: PropKit) -> void:
		o.box(Vector3(0.42, 0.014, 0.4), Vector3(0, -0.02, 0), CASE.lightened(0.12), {"bevel": 0.003, "metal": 0.3})
		for s: float in [1.0, -1.0]:
			o.box(Vector3(0.014, 0.07, 0.4), Vector3(0.21 * s, 0.01, 0), CASE, {"bevel": 0.003, "metal": 0.3})
		o.box(Vector3(0.36, 0.012, 0.34), Vector3(0, -0.006, 0), Color(0.08, 0.35, 0.16), {"bevel": 0.002})
		for i in 3:
			o.box(Vector3(0.02, 0.05, 0.15), Vector3(0.07 + 0.035 * i, 0.02, -0.03), Color(0.12, 0.45, 0.22), {"bevel": 0.002})
		for p: Vector3 in [Vector3(-0.02, 0.012, 0.05), Vector3(-0.02, 0.012, -0.08)]:
			o.box(Vector3(0.08, 0.026, 0.08), p, STEEL, {"metal": 0.5, "bevel": 0.004})
			o.box(Vector3(0.05, 0.03, 0.05), p, FRONT, {"bevel": 0.002})
		o.box(Vector3(0.2, 0.02, 0.016), Vector3(0.04, 0.005, 0.14), Color(0.9, 0.7, 0.2), {"bevel": 0.002}))
	Torn.lump(k, Vector3(0.36, 0.03, 0.34), Vector3(0, 0.097, -0.05), Vector3(-0.12, 0.0, -0.14), Vector3(8, 24, 13), func(o: PropKit) -> void:
		Torn.slab(o, Transform3D(Torn.UPWARD, Vector3(0, 0.097, -0.05)), [Vector2(-0.21, 0.18), Vector2(0.21, 0.18), Vector2(0.21, -0.02), Vector2(0.09, -0.06), Vector2(0.075, -0.17), Vector2(-0.02, -0.19), Vector2(-0.21, -0.17)], 0.012, TRAY.darkened(0.25), {"metal": 0.3, "rough": 0.5})
		fan(o, Vector3(-0.132, 0.104, 0.05))
		fan(o, Vector3(0, 0.104, 0.05))
		for i in 5:
			o.box(Vector3(0.2, 0.006, 0.014), Vector3(-0.09, 0.102, -0.09 - 0.028 * i), FRONT, {"bevel": 0.001})
		label(o))
	for s: float in [1.0, -1.0]:
		var n := 3 if s > 0.0 else 4
		var mid := Vector3((0.15 if s > 0.0 else -0.14), 0, 0.23)
		Torn.lump(k, Vector3(0.23, 0.2, 0.04), mid, Vector3(0.14 * s, -0.05, 0.24 + 0.02 * s), Vector3(-48 - 9 * s, 11 * s, -4 * s), func(o: PropKit) -> void:
			Torn.slab(o, Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.21)), [Vector2(0.26 * s, 0.1), Vector2(0.26 * s, -0.1), Vector2(0.02 * s, -0.1), Vector2(0.04 * s, -0.03), Vector2(0.015 * s, 0.02), Vector2(0.035 * s, 0.1)], 0.026, FRONT)
			for i in n:
				drive(o, 7 - i if s > 0.0 else i)
			handle(o, s))
	Torn.lump(k, Vector3(0.125, 0.03, 0.125), Vector3.ZERO, Vector3(0.2, -0.03, 0.06), Vector3(14, 0, -16), func(o: PropKit) -> void: fan(o, Vector3.ZERO))
	Torn.lump(k, Vector3(0.04, 0.15, 0.1), Vector3(-0.024, -0.008, 0.19), Vector3(0.0, -0.05, 0.13), Vector3(-68, -40, 0), func(o: PropKit) -> void:
		drive(o, 3)
		o.box(Vector3(0.036, 0.14, 0.09), Vector3(-0.024, -0.008, 0.175), STEEL, {"metal": 0.5}))
