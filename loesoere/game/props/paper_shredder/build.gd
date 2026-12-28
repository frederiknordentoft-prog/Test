extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.PLASTIC
const Torn := preload("res://props/desk_phone/build.gd")
const BREAKS: Array[StringName] = [&"plastic_shell"]
const BIN := Color(0.62, 0.64, 0.66)
const HEAD := Color(0.09, 0.09, 0.11)
const PAPER := Color(0.88, 0.87, 0.83)
const INK := Color(0.35, 0.38, 0.45)
const RED := Color(0.88, 0.1, 0.06)
const GREEN := Color(0.2, 0.95, 0.35)
const STEEL := Color(0.6, 0.62, 0.65)
const SHELF := Color(0.5, 0.3, 0.14)
const WALL := -0.17                    ## the face of the wall its socket sits on

static func build(k: PropKit) -> void:
	k.box(Vector3(0.36, 0.38, 0.25), Vector3(0, -0.065, 0), BIN, {"bevel": 0.02, "rough": 0.5})
	k.box(Vector3(0.37, 0.03, 0.26), Vector3(0, -0.25, 0), HEAD, {"bevel": 0.008})
	# the window, and behind it what it has eaten; some of it hangs out
	k.box(Vector3(0.29, 0.27, 0.016), Vector3(0, -0.075, 0.122), HEAD, {"bevel": 0.006})
	for i in 11:
		k.box(Vector3(0.018, 0.15 + 0.03 * ((i * 5) % 3), 0.016), Vector3(-0.12 + 0.024 * i, -0.13 + 0.015 * ((i * 5) % 3), 0.131), PAPER, {"rot": Vector3(0, 0, 13 * ((i * 3) % 4) - 19), "bevel": 0.002})
	k.box(Vector3(0.42, 0.11, 0.3), Vector3(0, 0.175, 0), HEAD, {"bevel": 0.03, "rough": 0.4})
	k.box(Vector3(0.32, 0.014, 0.085), Vector3(0, 0.231, -0.03), BIN, {"bevel": 0.005})
	k.box(Vector3(0.27, 0.012, 0.03), Vector3(0, 0.236, -0.03), Color(0.01, 0.01, 0.01), {"bevel": 0.002})
	k.cyl(0.026, 0.02, Vector3(0.14, 0.236, 0.085), RED, {"rough": 0.3})
	k.box(Vector3(0.03, 0.012, 0.022), Vector3(0.075, 0.232, 0.085), GREEN, {"glow": 1.5})
	# a letter half way in
	var lean := Vector3(-9, 0, 4)
	var sheet := Transform3D(Basis.from_euler(lean * PI / 180.0), Vector3(-0.01, 0.23, -0.03))
	k.box(Vector3(0.22, 0.21, 0.007), sheet * Vector3(0, 0.1, 0), PAPER, {"rot": lean, "bevel": 0.002})
	for i in 5:
		k.box(Vector3(0.16 if i % 4 else 0.09, 0.013, 0.004), sheet * Vector3(-0.0 if i % 4 else -0.035, 0.175 - 0.03 * i, 0.005), RED if i == 0 else INK, {"rot": lean, "bevel": 0.001})
	for i in 5:
		k.rod(Vector3(-0.09 + 0.045 * i, -0.2, 0.135), Vector3(-0.11 + 0.055 * i, -0.265, 0.165 + 0.015 * (i % 2)), 0.01, PAPER, {"rough": 0.9})
	k.wear()
	k.box(Vector3(0.2, 0.014, 0.025), Vector3(-0.08, 0.235, 0.09), BIN, {"rot": Vector3(0, 28, 0)})
	k.box(Vector3(0.15, 0.014, 0.02), Vector3(-0.1, 0.237, 0.07), BIN, {"rot": Vector3(0, -35, 0)})
	k.box(Vector3(0.09, 0.16, 0.04), Vector3(0.15, -0.09, 0.115), HEAD, {"rot": Vector3(6, 12, 18)})
	for i in 5:
		k.rod(Vector3(0.05 * i - 0.1, 0.236, -0.03), Vector3(0.07 * i - 0.16, 0.24, 0.05 + 0.02 * (i % 2)), 0.01, PAPER, {"rough": 0.9})
	k.mount()
	# the shelf it stands on, for where it is not put on the floor: its top is where the floor is then
	k.box(Vector3(0.58, 0.024, 0.36), Vector3(0, -0.278, WALL + 0.18), SHELF, {"bevel": 0.006})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.024, 0.2, 0.02), Vector3(0.25 * s, -0.38, WALL + 0.01), STEEL.darkened(0.3), {"metal": 0.3, "bevel": 0.004})
		k.rod(Vector3(0.25 * s, -0.46, WALL + 0.02), Vector3(0.25 * s, -0.29, WALL + 0.29), 0.012, STEEL.darkened(0.3), {"metal": 0.3})
	k.box(Vector3(0.11, 0.11, 0.016), Vector3(0.33, 0.0, WALL + 0.008), PAPER, {"bevel": 0.006})
	k.box(Vector3(0.05, 0.05, 0.045), Vector3(0.33, 0.0, WALL + 0.035), HEAD, {"bevel": 0.01})
	k.rod(Vector3(0.33, -0.01, WALL + 0.05), Vector3(0.31, -0.13, WALL + 0.05), 0.011, HEAD, {"rough": 0.6})
	k.rod(Vector3(0.31, -0.13, WALL + 0.05), Vector3(0.16, -0.17, WALL + 0.05), 0.011, HEAD, {"rough": 0.6})
	k.solid_box(Vector3(0.36, 0.4, 0.26), Vector3(0, -0.075, 0))
	k.solid_box(Vector3(0.42, 0.11, 0.3), Vector3(0, 0.175, 0))
	# taken by the head, the bin swings out from him
	k.grip_a(Vector3(-0.2, 0.15, -0.03), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.2, 0.15, -0.03), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))

## The bin on its side with what it had eaten, the head in two with the knives showing, and the letter it never finished.
static func build_broken(k: PropKit) -> void:
	var shell := BIN.darkened(0.3)
	Torn.lump(k, Vector3(0.36, 0.25, 0.34), Vector3.ZERO, Vector3(0.03, -0.14, -0.1), Vector3(0, 14, 0), func(o: PropKit) -> void:
		o.box(Vector3(0.36, 0.016, 0.34), Vector3(0, -0.117, 0), shell, {"bevel": 0.004})
		o.box(Vector3(0.36, 0.016, 0.34), Vector3(0, 0.117, 0), shell, {"bevel": 0.004})
		for s: float in [1.0, -1.0]:
			o.box(Vector3(0.016, 0.24, 0.34), Vector3(0.172 * s, 0, 0), shell, {"bevel": 0.004})
		o.box(Vector3(0.37, 0.26, 0.03), Vector3(0, 0, -0.17), HEAD, {"bevel": 0.008})
		o.box(Vector3(0.33, 0.22, 0.01), Vector3(0, 0, -0.15), HEAD)
		o.box(Vector3(0.29, 0.012, 0.25), Vector3(0, 0.122, 0.0), HEAD, {"bevel": 0.004})
		for i in 9:
			o.box(Vector3(0.018, 0.01, 0.12 + 0.03 * ((i * 5) % 3)), Vector3(-0.112 + 0.028 * i, 0.13, -0.04), PAPER, {"rot": Vector3(0, 13 * ((i * 3) % 4) - 19, 0), "bevel": 0.002})
		for i in 12:
			o.rod(Vector3(-0.14 + 0.025 * i, -0.09 + 0.02 * (i % 3), 0.05), Vector3(-0.16 + 0.03 * ((i * 5) % 12), -0.1 + 0.03 * (i % 2), 0.19 + 0.03 * (i % 3)), 0.01, PAPER, {"rough": 0.9}))
	for s: float in [1.0, -1.0]:
		Torn.lump(k, Vector3(0.24, 0.11, 0.3), Vector3(0.12 * s, 0.175, 0), Vector3(0.17 * s, -0.17 - 0.02 * s, 0.24 - 0.03 * s), Vector3(4, -22 * s, 7 * s), func(o: PropKit) -> void:
			o.box(Vector3(0.18, 0.11, 0.3), Vector3(0.12 * s, 0.175, 0), HEAD, {"bevel": 0.026, "rough": 0.4})
			o.box(Vector3(0.14, 0.014, 0.085), Vector3(0.095 * s, 0.231, -0.03), BIN, {"bevel": 0.005})
			o.box(Vector3(0.12, 0.012, 0.03), Vector3(0.085 * s, 0.236, -0.03), Color(0.01, 0.01, 0.01), {"bevel": 0.002})
			Torn.slab(o, Transform3D(Torn.UPWARD, Vector3(0, 0.19, 0)), [Vector2(0.05 * s, -0.12), Vector2(0.02 * s, -0.09), Vector2(0.035 * s, -0.05), Vector2(0.005 * s, 0.0), Vector2(0.035 * s, 0.05), Vector2(0.015 * s, 0.1), Vector2(0.05 * s, 0.13)], 0.06, HEAD.lightened(0.12))
			if s > 0.0:
				o.cyl(0.026, 0.02, Vector3(0.14, 0.236, 0.085), RED, {"rough": 0.3})
				o.box(Vector3(0.03, 0.012, 0.022), Vector3(0.075, 0.232, 0.085), GREEN)
			else:
				for z: float in [-0.06, 0.0]:       # the two rollers with the knives on
					o.rod(Vector3(-0.05, 0.165, z), Vector3(0.09, 0.165, z), 0.016, STEEL, {"metal": 0.4, "rough": 0.4})
					for i in 5:
						o.cyl(0.027, 0.01, Vector3(-0.02 + 0.024 * i, 0.165, z), STEEL.lightened(0.2), {"rot": Vector3(0, 0, 90), "metal": 0.4, "rough": 0.4}))
	Torn.lump(k, Vector3(0.22, 0.02, 0.2), Vector3.ZERO, Vector3(-0.17, 0.0, -0.06), Vector3(4, 28, 0), func(o: PropKit) -> void:
		Torn.slab(o, Transform3D(Torn.UPWARD, Vector3.ZERO), [Vector2(-0.11, 0.1), Vector2(0.11, 0.1), Vector2(0.11, -0.05), Vector2(0.07, -0.08), Vector2(0.03, -0.04), Vector2(-0.02, -0.09), Vector2(-0.06, -0.05), Vector2(-0.11, -0.08)], 0.008, PAPER)
		for i in 4:
			o.box(Vector3(0.16 if i % 4 else 0.09, 0.004, 0.013), Vector3(0.0 if i % 4 else -0.035, 0.006, -0.075 + 0.03 * i), RED if i == 0 else INK, {"bevel": 0.001}))
	for i in 5:
		k.piece(Vector3(0.022, 0.012, 0.15), [Vector3(-0.05, -0.24, 0.36), Vector3(0.05, -0.25, 0.3), Vector3(-0.26, -0.25, 0.1), Vector3(0.0, -0.24, 0.2), Vector3(0.24, -0.25, 0.02)][i], PAPER, {"rot": Vector3(0, 41 * i, 0)})
