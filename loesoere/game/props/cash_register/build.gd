extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"cash_register_drawer", &"plastic_shell"]
const Drawer := preload("res://props/cash_register_drawer/build.gd")
const SHELL := Color(0.86, 0.81, 0.68)
const DARK := Color(0.13, 0.13, 0.15)
const KEY := Color(0.96, 0.95, 0.91)
const GLOW := Color(0.35, 1.0, 0.55)
const PAPER := Color(0.98, 0.98, 0.96)
const WALL := -0.21
const TILT := 24.0

## Keys and drawer to +Z, the drawer open with the money in it.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.42, 0.11, 0.38), Vector3(0, -0.14, -0.01), DARK.lightened(0.1), {"bevel": 0.01})
	Drawer.money(k, Vector3(0, -0.14, 0.25), 0.15)
	k.box(Vector3(0.4, 0.15, 0.15), Vector3(0, -0.01, -0.12), SHELL, {"bevel": 0.022, "rough": 0.5})
	k.box(Vector3(0.4, 0.1, 0.26), Vector3(0, -0.05, 0.035), SHELL, {"rot": Vector3(TILT, 0, 0), "bevel": 0.016, "rough": 0.5})
	k.box(Vector3(0.4, 0.05, 0.3), Vector3(0, -0.085, 0.01), SHELL.darkened(0.1), {"bevel": 0.008, "rough": 0.5})
	_keys(k)
	# what the customer reads
	k.cyl(0.018, 0.09, Vector3(0.09, 0.1, -0.13), DARK, {"rough": 0.76})     # in a surface of its own, or the boxes are lost
	k.box(Vector3(0.2, 0.085, 0.045), Vector3(0.09, 0.15, -0.13), DARK, {"rot": Vector3(-24, 0, 0), "bevel": 0.01})
	k.box(Vector3(0.17, 0.055, 0.01), _on_screen(Vector3(0, 0, 0.022)), Color(0.02, 0.14, 0.08), {"rot": Vector3(-24, 0, 0), "bevel": 0.002})
	for i in 4:
		for b: Array in [[0.0, 0.018, 0.024, 0.006], [0.0, 0.0, 0.024, 0.006], [0.0, -0.018, 0.024, 0.006], [0.011, 0.009, 0.007, 0.022], [0.011 if i % 2 else -0.011, -0.009, 0.007, 0.022]]:
			k.box(Vector3(b[2], b[3], 0.006), _on_screen(Vector3(-0.058 + 0.039 * i + float(b[0]), b[1], 0.026)), GLOW, {"rot": Vector3(-24, 0, 0), "bevel": 0.001, "glow": 0.7, "rough": 0.76})
	# the receipt
	k.box(Vector3(0.12, 0.025, 0.09), Vector3(-0.11, 0.07, -0.125), DARK, {"bevel": 0.008})
	var way: Array[Vector3] = [Vector3(-0.11, 0.075, -0.13), Vector3(-0.11, 0.15, -0.125), Vector3(-0.11, 0.185, -0.08), Vector3(-0.11, 0.165, -0.03), Vector3(-0.11, 0.12, -0.005)]
	for i in 4:
		var d := way[i + 1] - way[i]
		var lean := rad_to_deg(atan2(d.z, d.y))
		k.box(Vector3(0.085, d.length() + 0.006, 0.006), (way[i] + way[i + 1]) * 0.5, PAPER, {"rot": Vector3(lean, 0, 0), "bevel": 0.001})
		if i > 0:
			k.box(Vector3(0.055, 0.008, 0.009), (way[i] + way[i + 1]) * 0.5, DARK.lightened(0.3), {"rot": Vector3(lean, 0, 0), "bevel": 0.001})
	k.wear()
	for c: Array in [[0.0, 0.0, 0.09, 50.0], [0.03, 0.01, 0.06, -30.0], [-0.04, -0.01, 0.06, -62.0]]:
		k.box(Vector3(c[2], 0.007, 0.006), _on_screen(Vector3(c[0], c[1], 0.031)), PAPER, {"rot": Vector3(-24, 0, c[3]), "bevel": 0.001})
	k.box(Vector3(0.1, 0.05, 0.09), Vector3(0.17, 0.05, -0.08), DARK, {"rot": Vector3(20, 25, 14)})
	k.box(Vector3(0.13, 0.014, 0.02), Vector3(-0.12, -0.0, 0.08), DARK.lightened(0.3), {"rot": Vector3(TILT, 28, 0)})
	k.box(Vector3(0.02, 0.1, 0.12), Vector3(-0.197, -0.04, -0.05), DARK, {"rot": Vector3(30, 0, 0)})
	k.mount()
	k.box(Vector3(0.09, 0.09, 0.02), Vector3(0.36, 0.02, WALL + 0.01), PAPER, {"bevel": 0.006})
	k.cyl(0.024, 0.05, Vector3(0.36, 0.02, WALL + 0.04), DARK, {"rot": Vector3(90, 0, 0)})
	var cord: Array[Vector3] = [Vector3(0.36, 0.01, WALL + 0.06), Vector3(0.35, -0.1, WALL + 0.06), Vector3(0.31, -0.19, WALL + 0.05), Vector3(0.25, -0.2, WALL + 0.04), Vector3(0.19, -0.14, WALL + 0.03)]
	for i in 4:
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

static func _on_screen(p: Vector3) -> Vector3:
	return Vector3(0.09, 0.15, -0.13) + Basis(Vector3.RIGHT, deg_to_rad(-24.0)) * p

static func _keys(k: PropKit) -> void:
	var q := Basis(Vector3.RIGHT, deg_to_rad(TILT))
	var mid := Vector3(0, -0.05, 0.035)
	k.box(Vector3(0.34, 0.012, 0.2), mid + q * Vector3(0, 0.052, 0.012), DARK, {"rot": Vector3(TILT, 0, 0), "bevel": 0.003})
	for i in 7:
		for j in 4:
			if i == 6 and j == 3:
				continue
			var tall := i == 6 and j == 2
			var c := KEY if i < 4 else [Color(0.9, 0.45, 0.1), Color(0.3, 0.55, 0.8), Color(0.75, 0.14, 0.12)][i - 4] as Color
			if tall:
				c = Color(0.15, 0.6, 0.25)
			k.box(Vector3(0.036, 0.02, 0.082 if tall else 0.036), mid + q * Vector3(-0.141 + 0.047 * i, 0.066, -0.056 + 0.046 * j + (0.023 if tall else 0.0)), c, {"rot": Vector3(TILT, 0, 0), "bevel": 0.005})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.38, 0.12, 0.03), Vector3(0, 0.02, -0.16), SHELL, {"rot": Vector3(-20, 6, 4)})
	k.piece(Vector3(0.2, 0.05, 0.2), Vector3(-0.13, -0.06, 0.05), SHELL, {"rot": Vector3(20, 16, 10)})
	k.piece(Vector3(0.18, 0.012, 0.16), Vector3(0.12, -0.03, 0.06), DARK, {"rot": Vector3(28, -14, 6)})
	k.piece(Vector3(0.2, 0.08, 0.04), Vector3(0.1, 0.12, -0.1), DARK, {"rot": Vector3(-30, 14, 18)})
	k.piece(Vector3(0.16, 0.05, 0.05), Vector3(0.1, 0.125, -0.092), Color(0.05, 0.3, 0.17), {"rot": Vector3(-30, 14, 18)})
	for i in 5:
		k.piece(Vector3(0.036, 0.022, 0.036), Vector3(-0.16 + 0.075 * i, 0.03 + 0.02 * (i % 2), 0.14), [KEY, Color(0.75, 0.14, 0.12), Color(0.15, 0.6, 0.25)][i % 3], {"rot": Vector3(20, 30 * i, 0)})
	k.piece(Vector3(0.085, 0.16, 0.006), Vector3(-0.12, 0.12, 0), PAPER, {"rot": Vector3(50, 20, 0)})
