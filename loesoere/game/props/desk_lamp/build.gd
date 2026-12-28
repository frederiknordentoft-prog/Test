extends RefCounted
const BITE := 1.0
const SHOVE := 1.1
const MAT := Defs.Mat.METAL
const Chair := preload("res://props/office_chair/build.gd")
const Can := preload("res://props/fire_extinguisher/build.gd")
const Screen := preload("res://props/monitor/build.gd")
const PAINT := Color(0.0, 0.58, 0.5)
const STEEL := Color(0.8, 0.81, 0.83)
const DARK := Color(0.1, 0.1, 0.11)
const GLOW := Color(1.0, 0.88, 0.55)
const WALL := -0.095
const SIDE := Vector3(0.88, 0, 0.47)       ## the arm bends in this plane, so it is seen from the side
const KNEE := Vector3(-0.1144, -0.02, -0.0611)
const NECK := Vector3(0.0528, 0.17, 0.0282)
const FOOT := Vector3(0.0, -0.2, 0.0)
const AIM := Vector3(0.62, -0.42, 0.66)

## A foot, an arm in two with springs along it, and a wide shade with the bulb showing.
static func build(k: PropKit) -> void:
	k.cyl(0.095, 0.022, Vector3(0, -0.235, 0), PAINT, {"rough": 0.35})
	k.cyl(0.093, 0.018, Vector3(0, -0.215, 0), PAINT, {"top": 0.045, "rough": 0.35})
	k.cyl(0.014, 0.02, Vector3(-0.045, -0.212, 0.05), Color(0.85, 0.15, 0.1))
	k.cyl(0.02, 0.04, Vector3(0, -0.2, 0), DARK)
	var across := SIDE.cross(Vector3.UP).normalized() * 0.016
	for s: float in [1.0, -1.0]:
		k.rod(FOOT + across * s, KNEE + across * s, 0.009, STEEL, {"metal": 0.2, "rough": 0.35})
		k.rod(KNEE + across * s, NECK + across * s, 0.009, STEEL, {"metal": 0.2, "rough": 0.35})
		k.ball(0.021, KNEE + across * s, DARK)
	# the springs
	for q: Array in [[FOOT, KNEE], [KNEE, NECK]]:
		var a: Vector3 = q[0]
		var b: Vector3 = q[1]
		k.rod(a.lerp(b, 0.5), a.lerp(b, 0.85), 0.013, DARK)
	k.rod(KNEE - across * 1.7, KNEE + across * 1.7, 0.012, DARK)
	var way := AIM.normalized()
	var top := NECK + way * 0.02
	k.rod(top - way * 0.035, top + way * 0.03, 0.03, PAINT, {"top": 0.038, "rough": 0.35})
	k.stack(1)
	k.ball(0.026, NECK, DARK)
	k.stack(2)
	k.rod(top + way * 0.02, top + way * 0.12, 0.04, PAINT, {"top": 0.1, "rough": 0.35})
	k.rod(top + way * 0.118, top + way * 0.13, 0.104, STEEL, {"rough": 0.3})
	k.rod(top + way * 0.125, top + way * 0.133, 0.09, Color(1.0, 0.96, 0.8), {"glow": 0.5})
	k.ball(0.042, top + way * 0.135, GLOW, {"glow": 1.2})
	# the shade is stove in, its rim with it, the paint gone there and the bulb out
	k.wear()
	var turn := Transform3D(Basis(Quaternion(Vector3.UP, way)), top)
	var up := turn.basis.inverse() * Vector3(-0.1, 1, 0.55)
	var dents := [[up.slide(Vector3.UP).normalized() * 0.09 + Vector3(0, 0.11, 0), 0.11, 0.075]]
	Can.shell(k, [Vector2(0.04, 0.02), Vector2(0.1, 0.122)], PAINT, {"dents": dents, "inside": PAINT.darkened(0.4), "rough": 0.35, "xf": turn})
	var at := atan2(up.x, up.z) / TAU
	Can.shell(k, [Vector2(0.071, 0.07), Vector2(0.09, 0.103)], STEEL, {"dents": dents, "from": at - 0.05, "to": at + 0.09, "torn": 0.006, "xf": turn})
	for i in 24:
		var a := TAU * i / 24.0
		var b := TAU * (i + 1) / 24.0
		k.rod(turn * Can.dented(Vector3(sin(a) * 0.1, 0.122, cos(a) * 0.1), dents), turn * Can.dented(Vector3(sin(b) * 0.1, 0.122, cos(b) * 0.1), dents), 0.006, STEEL)
	k.ball(0.036, top + way * 0.1, Color(0.45, 0.42, 0.36))
	k.mount()
	Screen.shelf(k, -0.246, Vector2(0.34, 0.25), WALL)
	Screen.socket(k, Vector3(0.08, -0.52, WALL))
	Screen.cord(k, [Vector3(0.02, -0.235, -0.085), Vector3(0.18, -0.26, -0.08), Vector3(0.18, -0.4, -0.06), Vector3(0.08, -0.52, WALL + 0.05)])
	k.torn()
	Screen.shelf(k, -0.246, Vector2(0.34, 0.25), WALL)
	Screen.socket(k, Vector3(0.08, -0.52, WALL))
	k.solid_cyl(0.095, 0.04, Vector3(0, -0.226, 0))
	k.solid_box(Vector3(0.05, 0.22, 0.05), (FOOT + KNEE) * 0.5, Vector3(0, -28, 32))
	k.solid_box(Vector3(0.05, 0.25, 0.05), (KNEE + NECK) * 0.5, Vector3(0, -28, -45))
	k.solid_ball(0.075, top + way * 0.08)
	k.center_of_mass(Vector3(0, -0.1, 0))
	k.grip_a(FOOT.lerp(KNEE, 0.42), KNEE - FOOT, SIDE)

static func build_broken(k: PropKit) -> void:
	Chair.loose(k, Vector3(0.19, 0.04, 0.19), Vector3(-0.03, -0.2, 0.05), Vector3(-10, 0, 9), func(p: PropKit) -> void:
		p.cyl(0.095, 0.022, Vector3(0, -0.01, 0), PAINT, {"rough": 0.35})
		p.cyl(0.093, 0.018, Vector3(0, 0.01, 0), PAINT, {"top": 0.045, "rough": 0.35})
		p.cyl(0.014, 0.02, Vector3(-0.045, 0.013, 0.05), Color(0.85, 0.15, 0.1))
		p.rod(Vector3(0, 0.02, 0), Vector3(0.02, 0.06, 0), 0.018, DARK))
	for i in 2:
		Chair.loose(k, Vector3(0.05, 0.2, 0.05), [Vector3(-0.17, -0.2, -0.08), Vector3(0.04, -0.2, -0.16)][i], Vector3(84, 50 - 120 * i, 0), func(p: PropKit) -> void:
			for s: float in [1.0, -1.0]:
				p.rod(Vector3(0.016 * s, -0.1, 0), Vector3(0.016 * s, 0.1 - 0.03 * i * s, 0), 0.009, STEEL, {"metal": 0.2, "rough": 0.35})
			p.rod(Vector3(0, 0.0, 0), Vector3(0, 0.07, 0), 0.013, DARK)
			p.ball(0.024, Vector3(0, -0.1, 0), DARK))
	# the shade in two halves, one still with the collar
	for i in 2:
		Chair.loose(k, Vector3(0.18, 0.14, 0.09), [Vector3(0.17, -0.15, 0.0), Vector3(0.12, -0.18, 0.2)][i], [Vector3(-10, 30, -100), Vector3(78, 40, 10)][i], func(p: PropKit) -> void:
			Can.shell(p, [Vector2(0.036, -0.06), Vector2(0.104, 0.06)], PAINT, {"from": -0.29 + 0.05 * i, "to": 0.29 - 0.05 * i, "torn": 0.01, "inside": PAINT.lightened(0.4), "rough": 0.35, "xf": Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.03))})
			if i == 0:
				p.cyl(0.034, 0.05, Vector3(0, -0.075, -0.02), PAINT, {"rough": 0.35}))
	Chair.loose(k, Vector3(0.05, 0.08, 0.05), Vector3(0.03, -0.2, 0.2), Vector3(80, -50, 0), func(p: PropKit) -> void:
		p.cyl(0.017, 0.03, Vector3(0, -0.035, 0), STEEL, {"metal": 0.5})
		Can.shell(p, [Vector2(0.017, -0.02), Vector2(0.036, 0.005), Vector2(0.038, 0.02)], GLOW, {"torn": 0.012, "inside": GLOW, "glow": 0.3}))
	for i in 4:
		k.piece(Vector3(0.03, 0.025, 0.006), Vector3(0.02 + 0.04 * i, -0.22, 0.27 + 0.03 * (i % 2)), GLOW, {"rot": Vector3(80, 40 * i, 0), "glow": 0.3})
