extends RefCounted
const BITE := 0.7
const MAT := Defs.Mat.PLASTIC
const GREEN := Color(0.1, 0.52, 0.16)
const STRIPE := Color(0.88, 0.9, 0.25)
const DARK := Color(0.12, 0.12, 0.14)
const ORANGE := Color(0.96, 0.4, 0.04)
const BRASS := Color(0.88, 0.66, 0.24)
const T := 0.0145                ## half the thickness of the hose

## Rolled up and strapped, the spray pistol on top with its muzzle out to +X, the tap's end loose behind.
static func build(k: PropKit) -> void:
	for d: Array in [[0.2, -0.045, 0.0, 0.004], [0.17, -0.045, 0.003, 0.0], [0.202, -0.017, -0.004, 0.0], [0.172, -0.018, 0.0, -0.004], [0.198, 0.01, 0.003, -0.003], [0.169, 0.009, -0.003, 0.002]]:
		k.ring(d[0], T * 2.0, Vector3(d[2], d[1], d[3]), GREEN if float(d[0]) > 0.19 else GREEN.darkened(0.12), {"rough": 0.45})
		if float(d[1]) > 0.0:
			k.ring(float(d[0]) - T + 0.005, 0.01, Vector3(d[2], float(d[1]) + T - 0.002, d[3]), STRIPE)
	k.ring(0.2 - 0.001, 0.01, Vector3(-0.004, -0.031, 0.002), STRIPE)
	run(k, [Vector3(-0.06, 0.018, 0.172), Vector3(0.0, 0.034, 0.178), Vector3(0.05, 0.043, 0.165), Vector3(0.085, 0.045, 0.135), Vector3(0.095, 0.045, 0.1)])
	run(k, [Vector3(-0.06, -0.045, -0.176), Vector3(-0.14, -0.045, -0.19), Vector3(-0.2, -0.045, -0.18), Vector3(-0.245, -0.045, -0.145)])
	k.rod(Vector3(-0.24, -0.045, -0.15), Vector3(-0.27, -0.045, -0.118), 0.022, BRASS, {"metal": 0.2, "rough": 0.3})
	k.rod(Vector3(-0.268, -0.045, -0.12), Vector3(-0.282, -0.045, -0.105), 0.027, DARK)
	for a: float in [-150.0, -35.0, 40.0]:      # rough .76: boxes: a surface of their own, for in one with rods they are lost (PropKit)
		k.box(Vector3(0.03, 0.094, 0.07), Vector3(sin(deg_to_rad(a)), 0, cos(deg_to_rad(a))) * 0.17 + Vector3(0, -0.017, 0), DARK, {"rot": Vector3(0, a, 0), "bevel": 0.012, "rough": 0.76})
	pistol(k)
	k.nozzle(Vector3(0.315, 0.053, 0), Vector3(1, 0, 0))
	k.wear()
	for d: Array in [[-75.0, 30.0], [-110.0, -25.0], [10.0, 20.0], [150.0, -30.0]]:
		var a := deg_to_rad(d[0])
		k.box(Vector3(0.022, 0.012, 0.075), Vector3(sin(a), 0, cos(a)) * 0.17 + Vector3(0, 0.022, 0), DARK, {"rot": Vector3(0, float(d[0]) + float(d[1]), 0)})
	k.rod(Vector3(-0.145, -0.045, -0.1895), Vector3(-0.195, -0.045, -0.181), 0.019, Color(0.85, 0.85, 0.85))      # taped
	k.solid_cyl(0.2, 0.09, Vector3(0, -0.017, 0))
	k.solid_box(Vector3(0.24, 0.05, 0.05), Vector3(0.19, 0.053, 0))
	k.grip_a(Vector3(-0.19, -0.017, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))

## A length of loose hose through these points.
static func run(k: PropKit, p: Array[Vector3]) -> void:
	for i in p.size() - 1:
		k.rod(p[i], p[i + 1], T, GREEN, {"rough": 0.45})
		k.ball(T, p[i + 1], GREEN, {"rough": 0.45})

static func pistol(k: PropKit) -> void:
	k.rod(Vector3(0.095, 0.045, 0.115), Vector3(0.1, 0.048, 0.085), 0.021, DARK)
	k.rod(Vector3(0.1, 0.047, 0.09), Vector3(0.12, 0.053, 0.0), 0.019, ORANGE, {"top": 0.022})
	k.ball(0.028, Vector3(0.12, 0.053, 0), ORANGE)
	k.rod(Vector3(0.12, 0.053, 0), Vector3(0.255, 0.053, 0), 0.026, ORANGE, {"top": 0.021})
	k.rod(Vector3(0.25, 0.053, 0), Vector3(0.29, 0.053, 0), 0.022, DARK, {"top": 0.034})
	k.rod(Vector3(0.29, 0.053, 0), Vector3(0.31, 0.053, 0), 0.034, DARK)
	k.rod(Vector3(0.305, 0.053, 0), Vector3(0.314, 0.053, 0), 0.024, BRASS)
	k.rod(Vector3(0.165, 0.053, 0.02), Vector3(0.135, 0.05, 0.075), 0.01, DARK)

static func build_broken(k: PropKit) -> void:
	for i in 7:
		var a := TAU * i / 7.0
		k.piece(Vector3(0.13 + 0.02 * (i % 2), 0.028, 0.028), Vector3(sin(a), 0, cos(a)) * 0.17 + Vector3(0, 0.02 * (i % 3) - 0.03, 0), GREEN if i % 2 == 0 else GREEN.lightened(0.12), {"rot": Vector3(0, rad_to_deg(a) + 14 * (i % 3 - 1), 6), "rough": 0.45})
	k.piece(Vector3(0.14, 0.045, 0.045), Vector3(0.03, 0.05, 0), ORANGE, {"rot": Vector3(0, 15, 0)})
	k.piece(Vector3(0.05, 0.05, 0.05), Vector3(0.15, 0.05, -0.02), DARK)
