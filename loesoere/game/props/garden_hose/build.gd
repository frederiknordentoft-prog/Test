extends RefCounted
const BITE := 0.3
const SHOVE := 0.7
const MAT := Defs.Mat.PLASTIC
const Cone := preload("res://props/traffic_cone/build.gd")
const GREEN := Color(0.1, 0.52, 0.16)
const STRIPE := Color(0.88, 0.9, 0.25)
const DARK := Color(0.12, 0.12, 0.14)
const ORANGE := Color(0.96, 0.4, 0.04)
const BRASS := Color(0.88, 0.66, 0.24)
const T := 0.0145                ## half the thickness of the hose

## Rolled up and strapped, the spray pistol on top with its muzzle out to +X, the tap's end loose behind.
static func build(k: PropKit) -> void:
	k.stack(1)               # is always there
	for d: Array in [[0.2, -0.045, 0.0, 0.004], [0.17, -0.045, 0.003, 0.0], [0.202, -0.017, -0.004, 0.0], [0.172, -0.018, 0.0, -0.004], [0.169, 0.009, -0.003, 0.002]]:
		k.ring(d[0], T * 2.0, Vector3(d[2], d[1], d[3]), GREEN if float(d[0]) > 0.19 else GREEN.darkened(0.12), {"rough": 0.45})
		if d[0] == 0.169:
			k.ring(float(d[0]) - T + 0.005, 0.01, Vector3(d[2], float(d[1]) + T - 0.002, d[3]), STRIPE)
	k.ring(0.2 - 0.001, 0.01, Vector3(-0.004, -0.031, 0.002), STRIPE)
	run(k, [Vector3(-0.06, 0.018, 0.172), Vector3(0.0, 0.034, 0.178), Vector3(0.05, 0.043, 0.165), Vector3(0.085, 0.045, 0.135), Vector3(0.095, 0.045, 0.1)])
	k.stack(2)               # only until one blow is left: the top turn, cut through in wear()
	k.ring(0.198, T * 2.0, Vector3(0.003, 0.01, -0.003), GREEN, {"rough": 0.45})
	k.ring(0.198 - T + 0.005, 0.01, Vector3(0.003, 0.01 + T - 0.002, -0.003), STRIPE)
	k.main()
	run(k, [Vector3(-0.06, -0.045, -0.176), Vector3(-0.14, -0.045, -0.19), Vector3(-0.2, -0.045, -0.18), Vector3(-0.245, -0.045, -0.145)])
	k.rod(Vector3(-0.24, -0.045, -0.15), Vector3(-0.27, -0.045, -0.118), 0.022, BRASS, {"metal": 0.2, "rough": 0.3})
	k.rod(Vector3(-0.268, -0.045, -0.12), Vector3(-0.282, -0.045, -0.105), 0.027, DARK)
	for a: float in [-150.0, -35.0, 40.0]:      # rough .76: boxes: a surface of their own, for in one with rods they are lost (PropKit)
		k.box(Vector3(0.03, 0.094, 0.07), Vector3(sin(deg_to_rad(a)), 0, cos(deg_to_rad(a))) * 0.17 + Vector3(0, -0.017, 0), DARK, {"rot": Vector3(0, a, 0), "bevel": 0.012, "rough": 0.76})
	pistol(k)
	k.nozzle(Vector3(0.315, 0.053, 0), Vector3(1, 0, 0))
	k.wear()
	var cut: Array[Vector3] = [Vector3(-0.31, 0.03, 0.12), Vector3(-0.275, 0.035, 0.05), Vector3(-0.23, 0.025, -0.02)]        # one end sprung out, one stood up
	for i in 27:
		cut.append(_round(0.184, 0.01, -108.0 - 10.5 * i))
	cut.append_array([Vector3(-0.055, 0.035, 0.2), Vector3(-0.1, 0.075, 0.215), Vector3(-0.13, 0.12, 0.2)])
	length(k, cut)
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

static func _round(r: float, y: float, a: float) -> Vector3:
	return Vector3(sin(deg_to_rad(a)) * r, y, cos(deg_to_rad(a)) * r)

## A length cut off at both ends: the stripe on its upper side, and one sees into it.
static func length(k: PropKit, p: Array[Vector3]) -> void:
	k.ball(T, p[0], GREEN, {"rough": 0.45, "squash": Vector3.ONE * 0.99})
	run(k, p)
	for i in p.size() - 1:
		k.rod(p[i] + Vector3(0, T * 0.8, 0), p[i + 1] + Vector3(0, T * 0.8, 0), 0.0062, STRIPE)
	for e: Array in [[p[0], p[1]], [p[-1], p[-2]]]:
		var out: Vector3 = (e[0] - e[1]).normalized()
		k.rod(e[0], e[0] + out * 0.017, T + 0.0015, GREEN.lightened(0.25))
		k.rod(e[0], e[0] + out * 0.018, T * 0.68, DARK)

static func build_broken(k: PropKit) -> void:
	var f := -0.06
	for d: Array in [[0.18, 150.0, Vector3(-0.17, f, -0.09), 200.0], [0.15, 120.0, Vector3(0.2, f, -0.14), 60.0], [0.19, 105.0, Vector3(-0.15, f, 0.15), -60.0], [0.13, 170.0, Vector3(0.05, f, 0.12), 20.0], [0.2, 70.0, Vector3(0.02, f, -0.23), 160.0]]:
		Cone.chunk(k, d[2], Vector3(3, d[3], 0), func(o: PropKit) -> void:
			var p: Array[Vector3] = []
			for i in 13:
				p.append(_round(d[0] + 0.012 * sin(i * 0.5), 0, float(d[1]) * (i / 12.0 - 0.5)))
			length(o, p))
	Cone.chunk(k, Vector3(0.27, f, 0.08), Vector3(0, 25, 0), pistol)
	Cone.chunk(k, Vector3(-0.32, f, 0.02), Vector3(0, 20, 0), func(o: PropKit) -> void:       # what goes on the tap, a stump of hose in it
		length(o, [Vector3(-0.09, 0, 0.02), Vector3(-0.05, 0, 0.005), Vector3.ZERO] as Array[Vector3])
		o.rod(Vector3.ZERO, Vector3(0.04, 0, 0), 0.022, BRASS, {"metal": 0.2, "rough": 0.3})
		o.rod(Vector3(0.036, 0, 0), Vector3(0.058, 0, 0), 0.027, DARK))
