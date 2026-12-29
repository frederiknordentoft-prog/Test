extends RefCounted
const BITE := 1.0                     ## as a club: what it does when it runs is up to SAW
const TEARS := 2.0
const SHOVE := 1.2
const MAT := Defs.Mat.METAL
const ATTACKS := ["long_light", "sling_heavy"]
const Cone := preload("res://props/traffic_cone/build.gd")
const RED := Color(0.95, 0.3, 0.04)
const WHITE := Color(0.93, 0.92, 0.88)
const DARK := Color(0.12, 0.12, 0.14)
const BAR := Color(0.62, 0.65, 0.7)
const TOOTH := Color(0.2, 0.21, 0.24)
const LONG := 0.46                    ## of the bar, m
const HIGH := 0.062
const FROM := Vector3(0.03, -0.03, 0.1)

## Lies as it is used, the bar to +Z: a big orange motor, a hoop over it to hold by, a handle behind, and a long bar with teeth.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.2, 0.19, 0.29), Vector3(0, -0.02, -0.05), RED, {"bevel": 0.035, "rough": 0.42})
	k.box(Vector3(0.21, 0.07, 0.2), Vector3(0, -0.085, -0.05), DARK, {"bevel": 0.015})
	k.box(Vector3(0.15, 0.05, 0.16), Vector3(0, 0.085, -0.08), WHITE, {"bevel": 0.02, "rough": 0.4})
	for i in 4:
		k.box(Vector3(0.012, 0.09, 0.016), Vector3(-0.102, 0.0, -0.13 + 0.04 * i), DARK)
	k.cyl(0.055, 0.02, Vector3(-0.1, -0.01, 0.045), WHITE, {"rot": Vector3(0, 0, 90)})
	# the hoop, and the guard before the hand
	k.rod(Vector3(-0.1, 0.0, 0.02), Vector3(-0.075, 0.16, 0.0), 0.014, DARK)
	k.rod(Vector3(0.1, 0.0, 0.02), Vector3(0.075, 0.16, 0.0), 0.014, DARK)
	k.rod(Vector3(-0.075, 0.16, 0.0), Vector3(0.075, 0.16, 0.0), 0.016, DARK)
	k.rod(Vector3(0, 0.155, 0.06), Vector3(0, 0.155, -0.36), 0.017, DARK)
	k.rod(Vector3(0, 0.155, -0.36), Vector3(0, -0.02, -0.34), 0.017, DARK)
	k.rod(Vector3(0, -0.04, -0.34), Vector3(0, -0.04, -0.18), 0.02, DARK)
	k.box(Vector3(0.17, 0.1, 0.016), Vector3(0, 0.17, 0.105), DARK, {"rot": Vector3(-20, 0, 0), "bevel": 0.006})
	# the bar
	k.box(Vector3(0.012, HIGH, LONG), FROM + Vector3(0, 0, LONG * 0.5), BAR, {"bevel": 0.002, "metal": 0.35, "rough": 0.35})
	k.cyl(HIGH * 0.5, 0.012, FROM + Vector3(0, 0, LONG), BAR, {"rot": Vector3(0, 0, 90), "metal": 0.35, "rough": 0.35})
	k.box(Vector3(0.003, 0.02, LONG * 0.5), FROM + Vector3(0.007, 0, LONG * 0.5), RED, {"bevel": 0.0005})
	k.box(Vector3(0.003, 0.02, LONG * 0.5), FROM + Vector3(-0.007, 0, LONG * 0.5), RED, {"bevel": 0.0005})
	for t: int in [1, 2]:
		k.teeth(t)
		var i := t - 1
		while i < 26:
			_tooth(k, i / 26.0)
			i += 2
	k.main()
	k.motor("motor", Vector3(-0.11, -0.03, -0.12), Vector3(-1, 0.4, 0))
	k.blade(FROM, Vector3(0, 0, 1), LONG + HIGH * 0.5)
	k.point(FROM + Vector3(0, 0, LONG + HIGH * 0.5), Vector3(0, 0, 1))
	k.wear()
	k.box(Vector3(0.09, 0.008, 0.1), Vector3(0.03, 0.112, -0.06), Color(0.05, 0.05, 0.06), {"rot": Vector3(0, 24, 0)})
	Cone.crack(k, func(p: Vector2) -> Vector3: return Vector3(p.x, 0.078 if absf(p.x) > 0.075 else 0.112, p.y), [Vector2(0.07, -0.02), Vector2(0.03, -0.05), Vector2(-0.02, -0.04), Vector2(-0.06, -0.1)] as Array[Vector2], 0.014, Color(0.05, 0.05, 0.06))
	k.solid_box(Vector3(0.21, 0.24, 0.3), Vector3(0, 0, -0.05))
	k.solid_box(Vector3(0.04, 0.2, 0.17), Vector3(0, 0.06, -0.28))
	k.solid_box(Vector3(0.03, HIGH + 0.02, LONG + 0.03), FROM + Vector3(0, 0, LONG * 0.5 + 0.015))
	k.center_of_mass(Vector3(0, -0.02, -0.03))
	k.grip_a(Vector3(0, 0.155, -0.04), Vector3(0, 0, 1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0, 0.155, -0.3), Vector3(0, 0, 1), Vector3(1, 0, 0))

## So far round the bar, 0..1: out along the top, round the nose and back underneath.
static func _tooth(k: PropKit, at: float) -> void:
	var r := HIGH * 0.5 + 0.006
	var nose := PI * r
	var s := at * (LONG * 2.0 + nose)
	var p := Vector3(0, r, s)
	var turn := 0.0
	if s > LONG + nose:
		p = Vector3(0, -r, LONG * 2.0 + nose - s)
		turn = 180.0
	elif s > LONG:
		var a := (s - LONG) / r
		p = Vector3(0, cos(a) * r, LONG + sin(a) * r)
		turn = rad_to_deg(a)
	k.box(Vector3(0.02, 0.018, 0.024), FROM + p, TOOTH, {"rot": Vector3(turn, 0, 0), "bevel": 0.003, "metal": 0.4, "rough": 0.4})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.2, 0.1, 0.16), Vector3(-0.08, -0.06, -0.12), RED, {"rough": 0.42})
	k.piece(Vector3(0.18, 0.08, 0.13), Vector3(0.12, -0.06, 0.02), RED.darkened(0.15), {"rough": 0.42})
	k.piece(Vector3(0.16, 0.07, 0.2), Vector3(0.0, -0.06, 0.2), DARK)
	k.piece(Vector3(0.012, HIGH, 0.26), Vector3(0.12, -0.06, 0.28), BAR, {"metal": 0.35})
	k.piece(Vector3(0.012, HIGH, 0.2), Vector3(-0.14, -0.06, 0.24), BAR, {"metal": 0.35})
	k.piece(Vector3(0.03, 0.03, 0.3), Vector3(0.24, -0.06, -0.1), DARK)
