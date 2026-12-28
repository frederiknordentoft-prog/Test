extends RefCounted
const BITE := 0.8
const SHOVE := 0.9
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const Chair := preload("res://props/office_chair/build.gd")
const Can := preload("res://props/fire_extinguisher/build.gd")
const WATER := Color(0.25, 0.55, 0.85)
const SHELL := Color(0.5, 0.75, 0.95)
const CAP := Color(0.93, 0.94, 0.96)

## A 19 litre cooler bottle: 27 cm across and 49 high.
static func build(k: PropKit) -> void:
	k.cyl(0.126, 0.335, Vector3(0, -0.07, 0), WATER, {"rough": 0.12})
	k.cyl(0.135, 0.02, Vector3(0, -0.235, 0), SHELL, {"rough": 0.15})
	for y: float in [-0.17, -0.09, -0.01, 0.07]:
		k.ring(0.139, 0.026, Vector3(0, y, 0), SHELL, {"rough": 0.15})
	k.cyl(0.133, 0.07, Vector3(0, 0.13, 0), WATER.lightened(0.15), {"top": 0.05, "rough": 0.12})
	k.cyl(0.03, 0.05, Vector3(0, 0.185, 0), SHELL, {"rough": 0.15})
	k.cyl(0.036, 0.04, Vector3(0, 0.225, 0), CAP)
	k.box(Vector3(0.13, 0.09, 0.012), Vector3(0, 0.03, 0.132), CAP, {"bevel": 0.004})
	k.box(Vector3(0.09, 0.03, 0.014), Vector3(0, 0.035, 0.134), Color(0.1, 0.25, 0.6), {"bevel": 0.003})
	k.solid_cyl(0.137, 0.41, Vector3(0, -0.04, 0))
	k.solid_cyl(0.036, 0.08, Vector3(0, 0.205, 0))
	k.center_of_mass(Vector3(0, -0.06, 0))
	# palms on the sides, low, so it stands over his head on his hands and does not hang down before it
	k.grip_a(Vector3(-0.13, -0.225, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.13, -0.225, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	var pale := WATER.lightened(0.15)
	# the foot stands with a little left in it, the shoulder with neck and cap has come off whole
	Chair.loose(k, Vector3(0.26, 0.13, 0.26), Vector3(-0.02, -0.17, 0), Vector3(4, 10, -7), func(p: PropKit) -> void:
		p.cyl(0.135, 0.02, Vector3(0, -0.065, 0), SHELL, {"rough": 0.15})
		Can.shell(p, [Vector2(0.128, -0.06), Vector2(0.128, 0.06)], pale, {"torn": 0.03, "rough": 0.15, "inside": SHELL})
		p.cyl(0.122, 0.05, Vector3(0, -0.03, 0), WATER, {"rough": 0.05})
		p.ring(0.139, 0.026, Vector3(0, 0.0, 0), SHELL, {"rough": 0.15}))
	Chair.loose(k, Vector3(0.24, 0.22, 0.24), Vector3(0.22, -0.02, 0.1), Vector3(35, 0, -58), func(p: PropKit) -> void:
		Can.shell(p, [Vector2(0.133, -0.09), Vector2(0.133, -0.05), Vector2(0.05, 0.03)], pale, {"torn": 0.022, "rough": 0.15, "inside": SHELL})
		p.cyl(0.03, 0.05, Vector3(0, 0.05, 0), SHELL, {"rough": 0.15})
		p.cyl(0.036, 0.04, Vector3(0, 0.09, 0), CAP))
	for i in 4:
		Chair.loose(k, Vector3(0.17, 0.17, 0.04), [Vector3(-0.27, -0.12, 0.1), Vector3(-0.1, 0.0, -0.22), Vector3(0.04, -0.17, 0.27), Vector3(0.2, -0.12, -0.17)][i], Vector3(-60 + 12 * i, 75 * i - 30, 10), func(p: PropKit) -> void:
			var xf := Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.128))
			Can.shell(p, [Vector2(0.128, -0.09), Vector2(0.128, 0.09)], pale, {"from": -0.12, "to": 0.12, "torn": 0.022, "rough": 0.15, "inside": SHELL, "xf": xf})
			for y: float in [-0.04, 0.04]:
				Can.shell(p, [Vector2(0.134, y - 0.013), Vector2(0.139, y), Vector2(0.134, y + 0.013)], SHELL, {"from": -0.12, "to": 0.12, "rough": 0.15, "inside": SHELL, "xf": xf})
			if i == 2:
				p.box(Vector3(0.12, 0.08, 0.012), Vector3(0, 0, 0.01), CAP, {"bevel": 0.004})
				p.box(Vector3(0.09, 0.03, 0.014), Vector3(0, 0.004, 0.012), Color(0.1, 0.25, 0.6), {"bevel": 0.003}))
	for i in 5:
		Chair.loose(k, Vector3(0.07, 0.03, 0.07), Vector3(-0.2 + 0.1 * i, -0.21, 0.2 - 0.09 * (i % 3)), Vector3(0, 50 * i, 0), func(p: PropKit) -> void:
			p.ball(0.03 + 0.008 * (i % 3), Vector3.ZERO, WATER, {"squash": Vector3(1.3, 0.35, 0.9), "rough": 0.05}))
