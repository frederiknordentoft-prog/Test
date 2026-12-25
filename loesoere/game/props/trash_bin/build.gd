extends RefCounted
const BITE := 0.7
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const SHELL := Color(0.16, 0.36, 0.33)
const SPILLS := Color(0.96, 0.95, 0.9)
const LINER := Color(0.88, 0.88, 0.86)
const PAPER: Array[Color] = [Color(0.96, 0.95, 0.9), Color(0.95, 0.86, 0.45), Color(0.8, 0.87, 0.95)]

## Open at the top and 31 cm wide there: it goes down over a head.
static func build(k: PropKit) -> void:
	for i in 16:
		var a := TAU * i / 16.0
		var out := Vector3(sin(a), 0, cos(a))
		k.box(Vector3(0.062, 0.42, 0.008), out * 0.138, SHELL if i % 2 == 0 else SHELL.lightened(0.08), {"rot": Vector3(5, rad_to_deg(a), 0), "bevel": 0.002})
	k.cyl(0.118, 0.014, Vector3(0, -0.205, 0), SHELL.darkened(0.3))
	k.ring(0.128, 0.018, Vector3(0, -0.2, 0), SHELL.darkened(0.3))
	k.ring(0.167, 0.022, Vector3(0, 0.205, 0), LINER)
	k.ring(0.162, 0.014, Vector3(0, 0.18, 0), LINER.darkened(0.1))
	k.cyl(0.132, 0.24, Vector3(0, -0.06, 0), LINER.darkened(0.55), {"top": 0.14})
	for i in 11:
		var a := i * 2.4
		var r := 0.03 + 0.06 * (i % 3) * 0.5      # the shell is thin: any further out they show through it
		k.ball(0.042 + 0.006 * (i % 3), Vector3(sin(a) * r * 1.1, 0.1 + 0.02 * (i % 4), cos(a) * r * 1.1), PAPER[i % 3 if i % 4 == 0 else 0], {"squash": Vector3(1, 0.8, 0.9), "rough": 1.0})
	k.box(Vector3(0.11, 0.17, 0.004), Vector3(0.05, 0.19, -0.03), PAPER[0], {"rot": Vector3(18, 30, -28), "bevel": 0.001})
	k.wear()
	k.box(Vector3(0.075, 0.13, 0.012), Vector3(0.05, 0.12, 0.138), Color(0.07, 0.12, 0.11), {"rot": Vector3(6, 20, 25)})
	k.box(Vector3(0.05, 0.2, 0.012), Vector3(-0.13, -0.02, 0.05), LINER, {"rot": Vector3(5, -70, -16)})
	k.solid_cyl(0.155, 0.42)
	k.center_of_mass(Vector3(0, -0.06, 0))
	k.grip_a(Vector3(-0.126, -0.15, 0), Vector3(0, 0, -1), Vector3(1, 0.08, 0))
	k.grip_b(Vector3(0.126, -0.15, 0), Vector3(0, 0, -1), Vector3(-1, 0.08, 0))

static func build_broken(k: PropKit) -> void:
	for i in 8:
		var a := TAU * i / 8.0
		k.piece(Vector3(0.1, 0.2 + 0.05 * (i % 3), 0.01), Vector3(sin(a) * 0.14, 0.03 * (i % 4) - 0.04, cos(a) * 0.14), SHELL if i % 2 == 0 else SHELL.lightened(0.08), {"rot": Vector3(0, rad_to_deg(a), 8)})
	for i in 7:
		k.piece(Vector3(0.07, 0.055, 0.06), Vector3(0.04 * (i - 3), 0.05 + 0.03 * (i % 3), 0.03 * (i % 2)), PAPER[i % 3])
