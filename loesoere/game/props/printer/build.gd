extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"plastic_shell"]
const SHELL := Color(0.88, 0.86, 0.79)
const DARK := Color(0.13, 0.13, 0.15)
const GREY := Color(0.42, 0.43, 0.46)
const PAPER := Color(0.98, 0.98, 0.97)
const INK := Color(0.2, 0.22, 0.26)
const TONER: Array[Color] = [Color(0.0, 0.6, 0.75), Color(0.85, 0.1, 0.45), Color(0.9, 0.35, 0.1)]

## The big one from the corridor: paper stands in the back of it and comes out at the front, a page with a picture on top.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.54, 0.16, 0.46), Vector3(0, -0.12, 0), SHELL, {"bevel": 0.02, "rough": 0.5})
	k.box(Vector3(0.5, 0.03, 0.42), Vector3(0, -0.205, 0), DARK)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.09, 0.14, 0.46), Vector3(s * 0.225, 0.02, 0), SHELL, {"bevel": 0.02, "rough": 0.5})
	k.box(Vector3(0.4, 0.13, 0.27), Vector3(0, 0.02, -0.09), DARK, {"bevel": 0.006})                    # the mouth
	k.box(Vector3(0.54, 0.075, 0.33), Vector3(0, 0.115, -0.065), DARK, {"bevel": 0.02, "rough": 0.4})     # the lid
	k.box(Vector3(0.4, 0.02, 0.2), Vector3(0, 0.153, -0.03), GREY, {"bevel": 0.006})
	# the drawer below
	k.box(Vector3(0.44, 0.075, 0.02), Vector3(0, -0.135, 0.23), SHELL.darkened(0.14), {"bevel": 0.006})
	k.box(Vector3(0.16, 0.025, 0.02), Vector3(0, -0.12, 0.238), DARK)
	# the tray, and what has come out
	k.box(Vector3(0.36, 0.02, 0.27), Vector3(0, -0.02, 0.2), DARK, {"rot": Vector3(-6, 0, 0), "bevel": 0.006})
	for i in 2:
		k.box(Vector3(0.27, 0.008, 0.3), Vector3(0.012 * i, 0.0 + 0.012 * i, 0.19 + 0.012 * i), PAPER, {"rot": Vector3(-6, 5.0 * i, 0), "bevel": 0.001})
	for i in 3:
		k.box(Vector3(0.055, 0.004, 0.075), Vector3(-0.055 + 0.067 * i, 0.03, 0.27), TONER[i], {"rot": Vector3(-6, 5, 0), "bevel": 0.001})
	k.box(Vector3(0.2, 0.004, 0.018), Vector3(0.008, 0.025, 0.21), INK, {"rot": Vector3(-6, 5, 0), "bevel": 0.001})
	# paper waiting behind
	k.box(Vector3(0.34, 0.2, 0.016), Vector3(0, 0.2, -0.225), DARK, {"rot": Vector3(-20, 0, 0)})
	for i in 3:
		k.box(Vector3(0.28, 0.27, 0.008), Vector3(-0.012 + 0.012 * i, 0.235 - 0.012 * i, -0.215 + 0.011 * i), PAPER, {"rot": Vector3(-20, 0, 2.0 * i - 2.0), "bevel": 0.001})
	# the buttons
	k.box(Vector3(0.1, 0.02, 0.085), Vector3(0.21, 0.1, 0.15), GREY, {"rot": Vector3(18, 0, 0), "bevel": 0.006})
	k.box(Vector3(0.05, 0.01, 0.04), Vector3(0.195, 0.113, 0.145), Color(0.3, 0.85, 0.75), {"rot": Vector3(18, 0, 0), "glow": 0.4})
	k.cyl(0.013, 0.014, Vector3(0.242, 0.108, 0.155), Color(0.15, 0.75, 0.2), {"rot": Vector3(18, 0, 0), "glow": 0.4})
	k.solid_box(Vector3(0.54, 0.36, 0.46), Vector3(0, -0.03, 0))
	k.solid_box(Vector3(0.3, 0.22, 0.05), Vector3(0, 0.23, -0.22), Vector3(-20, 0, 0))
	k.solid_box(Vector3(0.34, 0.05, 0.12), Vector3(0, 0, 0.28))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(-0.265, -0.19, 0), Vector3(0, 0, -1), Vector3(1, 0.08, 0))
	k.grip_b(Vector3(0.265, -0.19, 0), Vector3(0, 0, -1), Vector3(-1, 0.08, 0))
	k.part(1, Vector3(-0.2, 0, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.3, 0.12, 0.3), Vector3(-0.12, -0.12, 0), SHELL, {"rot": Vector3(0, 12, 6)})
	k.piece(Vector3(0.22, 0.13, 0.26), Vector3(0.18, -0.11, -0.03), SHELL, {"rot": Vector3(0, -18, -8)})
	k.piece(Vector3(0.36, 0.05, 0.24), Vector3(0.04, 0.08, -0.12), DARK, {"rot": Vector3(-14, 14, 10)})
	k.piece(Vector3(0.09, 0.14, 0.2), Vector3(-0.27, 0.04, 0.1), SHELL, {"rot": Vector3(0, 30, 0)})
	k.piece(Vector3(0.32, 0.05, 0.05), Vector3(0.02, 0.0, 0.14), GREY, {"rot": Vector3(0, -14, 0)})
	for i in 3:
		k.piece(Vector3(0.035, 0.035, 0.16), Vector3(-0.1 + 0.1 * i, 0.04, 0.06), TONER[i], {"rot": Vector3(0, 25 * i, 0)})
	for i in 4:
		k.piece(Vector3(0.17, 0.006, 0.23), Vector3([-0.33, 0.3, 0.02, 0.36][i], -0.02 + 0.04 * i, [0.24, 0.27, 0.33, -0.22][i]), PAPER, {"rot": Vector3(6 * (i % 3), 38 * i, 7 * (i % 2))})
	k.piece(Vector3(0.17, 0.006, 0.23), Vector3(-0.26, 0.12, -0.22), TONER[0], {"rot": Vector3(8, -25, 0)})
