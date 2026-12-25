extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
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
	k.ball(0.026, NECK, DARK)
	var way := AIM.normalized()
	var top := NECK + way * 0.02
	k.rod(top - way * 0.035, top + way * 0.03, 0.03, PAINT, {"top": 0.038, "rough": 0.35})
	k.rod(top + way * 0.02, top + way * 0.12, 0.04, PAINT, {"top": 0.1, "rough": 0.35})
	k.rod(top + way * 0.118, top + way * 0.13, 0.104, STEEL, {"rough": 0.3})
	k.rod(top + way * 0.125, top + way * 0.133, 0.09, Color(1.0, 0.96, 0.8), {"glow": 0.5})
	k.ball(0.042, top + way * 0.135, GLOW, {"glow": 1.2})
	k.wear()
	k.rod(top + way * 0.1 + Vector3(0, 0.05, 0.01), top + way * 0.03 + Vector3(0.01, 0.05, 0.01), 0.016, DARK, {"top": 0.006})
	k.ball(0.034, top + way * 0.075 + Vector3(-0.04, 0.042, 0), DARK.lightened(0.15), {"squash": Vector3(1.0, 0.5, 0.8)})
	k.box(Vector3(0.09, 0.016, 0.02), Vector3(0.045, -0.214, 0.045), STEEL, {"rot": Vector3(14, 35, -14)})
	k.box(Vector3(0.05, 0.012, 0.02), Vector3(-0.05, -0.212, -0.03), STEEL, {"rot": Vector3(-10, -30, 14)})
	k.mount()
	k.box(Vector3(0.1, 0.1, 0.018), Vector3(0.08, -0.52, WALL + 0.009), Color(0.96, 0.96, 0.94), {"bevel": 0.005})
	k.cyl(0.036, 0.008, Vector3(0.08, -0.52, WALL + 0.02), Color(0.6, 0.6, 0.58), {"rot": Vector3(90, 0, 0)})
	k.cyl(0.026, 0.045, Vector3(0.08, -0.52, WALL + 0.035), DARK, {"rot": Vector3(90, 0, 0), "top": 0.018})
	k.rod(Vector3(-0.03, -0.235, -0.08), Vector3(-0.04, -0.27, -0.075), 0.009, DARK)
	k.rod(Vector3(-0.04, -0.27, -0.075), Vector3(0.05, -0.42, -0.05), 0.009, DARK)
	k.rod(Vector3(0.05, -0.42, -0.05), Vector3(0.08, -0.52, WALL + 0.055), 0.009, DARK)
	k.solid_cyl(0.095, 0.04, Vector3(0, -0.226, 0))
	k.solid_box(Vector3(0.05, 0.22, 0.05), (FOOT + KNEE) * 0.5, Vector3(0, -28, 32))
	k.solid_box(Vector3(0.05, 0.25, 0.05), (KNEE + NECK) * 0.5, Vector3(0, -28, -45))
	k.solid_ball(0.075, top + way * 0.08)
	k.center_of_mass(Vector3(0, -0.1, 0))
	k.grip_a(FOOT.lerp(KNEE, 0.42), KNEE - FOOT, SIDE)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.16, 0.022, 0.09), Vector3(-0.03, -0.2, 0.03), PAINT, {"rot": Vector3(0, 20, 0)})
	k.piece(Vector3(0.15, 0.022, 0.08), Vector3(0.05, -0.2, -0.07), PAINT, {"rot": Vector3(0, 35, 0)})
	k.piece(Vector3(0.022, 0.2, 0.022), Vector3(-0.1, -0.06, 0), STEEL, {"rot": Vector3(0, 0, 24)})
	k.piece(Vector3(0.022, 0.2, 0.022), Vector3(-0.02, 0.08, 0), STEEL, {"rot": Vector3(0, 0, -50)})
	for i in 4:
		var a := TAU * i / 4.0
		k.piece(Vector3(0.1, 0.09, 0.012), Vector3(0.1 + 0.06 * cos(a), 0.16 + 0.06 * sin(a), 0.03), PAINT if i % 2 == 0 else PAINT.lightened(0.15), {"rot": Vector3(25, 0, 90.0 * i + 15.0)})
	for i in 5:
		k.piece(Vector3(0.03, 0.025, 0.006), Vector3(0.04 + 0.035 * i, 0.05 + 0.03 * (i % 2), 0.08), GLOW, {"rot": Vector3(0, 0, 40 * i), "glow": 0.3})
