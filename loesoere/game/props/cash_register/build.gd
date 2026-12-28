extends RefCounted
const BITE := 1.15
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"cash_register_drawer", &"plastic_shell"]
const Pot := preload("res://props/stock_pot/build.gd")
const Drawer := preload("res://props/cash_register_drawer/build.gd")
const SHELL := Color(0.86, 0.81, 0.68)
const DARK := Color(0.13, 0.13, 0.15)
const KEY := Color(0.96, 0.95, 0.91)
const GLOW := Color(0.35, 1.0, 0.55)
const PAPER := Color(0.98, 0.98, 0.96)
const WOOD := Color(0.5, 0.33, 0.2)
const WALL := -0.21
const TILT := 24.0

## Keys and drawer to +Z, the drawer open with the money in it.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.42, 0.11, 0.38), Vector3(0, -0.14, -0.01), DARK.lightened(0.1), {"bevel": 0.01})
	Drawer.money(k, Vector3(0, -0.14, 0.25), 0.15)
	k.box(Vector3(0.4, 0.15, 0.15), Vector3(0, -0.01, -0.12), SHELL, {"bevel": 0.022, "rough": 0.5})
	k.box(Vector3(0.4, 0.1, 0.26), Vector3(0, -0.05, 0.035), SHELL, {"rot": Vector3(TILT, 0, 0), "bevel": 0.016, "rough": 0.5})
	k.box(Vector3(0.4, 0.05, 0.3), Vector3(0, -0.085, 0.01), SHELL.darkened(0.1), {"bevel": 0.008, "rough": 0.5})
	_receipt(k)
	k.stack(1)
	k.cyl(0.018, 0.09, Vector3(0.09, 0.1, -0.13), DARK, {"rough": 0.76})
	k.stack(2)
	_keys(k, [])
	_display(k, 4)
	k.wear()                                                    # keys knocked out, and what the customer reads hangs, half out
	_keys(k, [3, 9, 10, 14, 21])
	Pot.moved(k, Transform3D(Basis(Vector3.BACK, -0.42) * Basis(Vector3.UP, 0.3), Vector3(0.03, 0.045, 0.035)), func(p: PropKit) -> void: _display(p, 2))
	for i in 3:
		k.box(Vector3(0.036, 0.02, 0.036), [Vector3(0.17, 0.076, -0.09), Vector3(-0.16, -0.07, 0.25), Vector3(0.02, 0.075, -0.06)][i], [KEY, KEY, Color(0.9, 0.45, 0.1)][i], {"rot": Vector3(10, 40 * i + 15, 8), "bevel": 0.005})
	for left: bool in [false, true]:                             # its shelf stays as it was when it is pulled off it; only the cord hangs
		if left:
			k.torn()
		else:
			k.mount()
		_shelf(k)
		k.box(Vector3(0.09, 0.09, 0.02), Vector3(0.36, 0.02, WALL + 0.01), PAPER, {"bevel": 0.006})
		k.cyl(0.024, 0.05, Vector3(0.36, 0.02, WALL + 0.04), DARK, {"rot": Vector3(90, 0, 0)})
		var cord: Array[Vector3] = [Vector3(0.36, 0.01, WALL + 0.06), Vector3(0.355, -0.08, WALL + 0.07), Vector3(0.32, -0.15, WALL + 0.07), Vector3(0.26, -0.16, WALL + 0.05), Vector3(0.19, -0.13, WALL + 0.03)]
		for i in (3 if left else 4):
			k.rod(cord[i], cord[i + 1], 0.011, DARK)
			k.ball(0.011, cord[i + 1], DARK)
	k.solid_box(Vector3(0.42, 0.11, 0.55), Vector3(0, -0.14, 0.065))
	k.solid_box(Vector3(0.4, 0.15, 0.17), Vector3(0, -0.01, -0.125))
	k.solid_box(Vector3(0.4, 0.09, 0.24), Vector3(0, -0.05, 0.05), Vector3(TILT, 0, 0))
	k.solid_box(Vector3(0.2, 0.12, 0.06), Vector3(0.09, 0.13, -0.13))
	k.center_of_mass(Vector3(0, -0.09, 0))
	k.grip_a(Vector3(-0.205, -0.1, 0.0), Vector3(0, 0, 1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.205, -0.1, 0.0), Vector3(0, 0, 1), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, -0.13, 0.12))
	k.part(2, Vector3(0, 0.05, -0.1))

## What the customer reads, so many figures of it lit.
static func _display(k: PropKit, lit: int) -> void:
	k.box(Vector3(0.2, 0.085, 0.045), Vector3(0.09, 0.15, -0.13), DARK, {"rot": Vector3(-24, 0, 0), "bevel": 0.01})
	k.box(Vector3(0.17, 0.055, 0.01), _on_screen(Vector3(0, 0, 0.022)), Color(0.02, 0.14, 0.08), {"rot": Vector3(-24, 0, 0), "bevel": 0.002})
	for i in lit:
		for b: Array in [[0.0, 0.018, 0.024, 0.006], [0.0, 0.0, 0.024, 0.006], [0.0, -0.018, 0.024, 0.006], [0.011, 0.009, 0.007, 0.022], [0.011 if i % 2 else -0.011, -0.009, 0.007, 0.022]]:
			k.box(Vector3(b[2], b[3], 0.006), _on_screen(Vector3(-0.058 + 0.039 * i + float(b[0]), b[1], 0.026)), GLOW, {"rot": Vector3(-24, 0, 0), "bevel": 0.001, "glow": 0.7, "rough": 0.76})

static func _receipt(k: PropKit) -> void:
	k.box(Vector3(0.12, 0.025, 0.09), Vector3(-0.11, 0.07, -0.125), DARK, {"bevel": 0.008})
	var way: Array[Vector3] = [Vector3(-0.11, 0.075, -0.13), Vector3(-0.11, 0.15, -0.125), Vector3(-0.11, 0.185, -0.08), Vector3(-0.11, 0.165, -0.03), Vector3(-0.11, 0.12, -0.005)]
	for i in 4:
		var d := way[i + 1] - way[i]
		var lean := rad_to_deg(atan2(d.z, d.y))
		k.box(Vector3(0.085, d.length() + 0.006, 0.006), (way[i] + way[i + 1]) * 0.5, PAPER, {"rot": Vector3(lean, 0, 0), "bevel": 0.001})
		if i > 0:
			k.box(Vector3(0.055, 0.008, 0.009), (way[i] + way[i + 1]) * 0.5, DARK.lightened(0.3), {"rot": Vector3(lean, 0, 0), "bevel": 0.001})

static func _on_screen(p: Vector3) -> Vector3:
	return Vector3(0.09, 0.15, -0.13) + Basis(Vector3.RIGHT, deg_to_rad(-24.0)) * p

static func _keys(k: PropKit, lost: Array) -> void:
	var q := Basis(Vector3.RIGHT, deg_to_rad(TILT))
	var mid := Vector3(0, -0.05, 0.035)
	k.box(Vector3(0.34, 0.012, 0.2), mid + q * Vector3(0, 0.052, 0.012), DARK, {"rot": Vector3(TILT, 0, 0), "bevel": 0.003})
	for i in 7:
		for j in 4:
			if i == 6 and j == 3 or i * 4 + j in lost:
				continue
			var tall := i == 6 and j == 2
			var c := KEY if i < 4 else [Color(0.9, 0.45, 0.1), Color(0.3, 0.55, 0.8), Color(0.75, 0.14, 0.12)][i - 4] as Color
			if tall:
				c = Color(0.15, 0.6, 0.25)
			k.box(Vector3(0.036, 0.02, 0.082 if tall else 0.036), mid + q * Vector3(-0.141 + 0.047 * i, 0.066, -0.056 + 0.046 * j + (0.023 if tall else 0.0)), c, {"rot": Vector3(TILT, 0, 0), "bevel": 0.005})

## A board with a white edge on two brackets, deep enough for the open drawer.
static func _shelf(k: PropKit) -> void:
	k.box(Vector3(0.62, 0.035, 0.5), Vector3(0, -0.2145, WALL + 0.25), WOOD, {"bevel": 0.006})
	k.box(Vector3(0.62, 0.045, 0.018), Vector3(0, -0.2145, WALL + 0.505), WOOD.lightened(0.35), {"bevel": 0.005})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.035, 0.26, 0.02), Vector3(s * 0.22, -0.36, WALL + 0.01), DARK, {"bevel": 0.004})
		k.rod(Vector3(s * 0.22, -0.47, WALL + 0.02), Vector3(s * 0.22, -0.24, WALL + 0.42), 0.014, DARK)

static func build_broken(k: PropKit) -> void:
	# the drawer is a thing of its own: here are the keys on their plate, the cabinet, the display, the printer and some of the money
	Pot.loose(k, Vector3(-0.07, -0.05, 0.12), Vector3(-TILT + 4, 12, 0), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis.IDENTITY, Vector3(0, 0.05, -0.035)), func(q: PropKit) -> void: _keys(q, [2, 7, 13, 18, 24, 25]))
		p.box(Vector3(0.4, 0.03, 0.25), Vector3(0, 0.03, 0.015), SHELL, {"rot": Vector3(TILT, 0, 0), "bevel": 0.01, "rough": 0.5}))
	Pot.loose(k, Vector3(-0.14, -0.05, -0.16), Vector3(6, -14, 5), func(p: PropKit) -> void:
		p.box(Vector3(0.24, 0.1, 0.15), Vector3.ZERO, SHELL, {"bevel": 0.022, "rough": 0.5})
		Pot.moved(p, Transform3D(Basis.IDENTITY, Vector3(0.11, -0.008, 0.125)), _receipt))
	Pot.loose(k, Vector3(0.18, 0.0, -0.11), Vector3(-34, 14, 18), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis(Vector3.RIGHT, deg_to_rad(24.0)), Vector3.ZERO), func(q: PropKit) -> void:
			Pot.moved(q, Transform3D(Basis.IDENTITY, Vector3(-0.09, -0.15, 0.13)), func(r: PropKit) -> void: _display(r, 3)))
		p.cyl(0.018, 0.05, Vector3(0, -0.06, 0), DARK, {"rough": 0.76}))
	Pot.loose(k, Vector3(0.24, -0.08, 0.05), Vector3(10, -36, 0), func(p: PropKit) -> void:
		Pot.plate(p, PackedVector2Array([Vector2(-0.1, -0.07), Vector2(0.09, -0.07), Vector2(0.1, 0.02), Vector2(0.05, 0.0), Vector2(0.03, 0.06), Vector2(-0.02, 0.03), Vector2(-0.09, 0.075)]), 0.014, SHELL, {"rough": 0.5, "xf": Transform3D(Basis(Vector3.RIGHT, -PI * 0.5), Vector3.ZERO)}))
	for i in 3:
		Pot.loose(k, [Vector3(0.21, -0.07, 0.19), Vector3(0.05, -0.07, 0.3), Vector3(0.32, -0.07, -0.02)][i], Vector3(0, 50 * i - 30, 0), func(p: PropKit) -> void:
			p.box(Vector3(0.14, 0.006, 0.07), Vector3.ZERO, Drawer.NOTES[i], {"bevel": 0.001})
			p.box(Vector3(0.06, 0.008, 0.036), Vector3.ZERO, Drawer.NOTES[i].lightened(0.55), {"bevel": 0.001}))
	for i in 5:
		Pot.loose(k, Vector3(0.12 + 0.045 * i, -0.075, 0.27 - 0.06 * (i % 3)), Vector3(0, 0, 8 * i), func(p: PropKit) -> void: p.cyl(0.018, 0.008, Vector3.ZERO, Drawer.GOLD if i % 3 else Drawer.SILVER, {"metal": 0.35, "rough": 0.35, "sides": 14}))
	for i in 5:
		k.piece(Vector3(0.036, 0.022, 0.036), Vector3([-0.33, -0.3, 0.0, 0.1, -0.32][i], -0.07, [0.0, 0.24, -0.02, 0.0, 0.1][i]), [KEY, Color(0.75, 0.14, 0.12), Color(0.3, 0.55, 0.8), KEY, Color(0.9, 0.45, 0.1)][i], {"rot": Vector3(20, 30 * i, 0)})
