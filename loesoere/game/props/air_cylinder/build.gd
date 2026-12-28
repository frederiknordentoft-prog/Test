extends RefCounted
const BITE := 1.5
const MAT := Defs.Mat.METAL
const Cone := preload("res://props/traffic_cone/build.gd")
const BODY := Color(0.27, 0.3, 0.32)
const GREEN := Color(0.3, 0.72, 0.16)
const DARK := Color(0.09, 0.09, 0.1)
const BRASS := Color(0.9, 0.68, 0.26)
const WHITE := Color(0.95, 0.95, 0.93)
const RED := Color(0.85, 0.1, 0.06)
const PAINT := {"rough": 0.35}
const YAW := -25.0                    ## the regulator looks this way, towards the side with the label
const FRONT := Vector3(-0.4226, 0, 0.9063)
const SIDE := Vector3(0.9063, 0, 0.4226)
const BRASS_O := {"metal": 0.25, "rough": 0.3}
const BARE := Color(0.74, 0.76, 0.79)
const DENTS := [[Vector2(-0.02, 0.05), 0.055, 0.045], [Vector2(0.03, -0.31), 0.06, 0.045], [Vector2(0.24, -0.1), 0.07, 0.04], [Vector2(-0.12, -0.17), 0.05, 0.035]]      ## round, up; how wide, how deep

## Ten litres of compressed air: a metre of steel with the green shoulder of air, a valve, and two gauges to read it by.
static func build(k: PropKit) -> void:
	k.stack(2)               # only until one blow is left: then the dented one of wear()
	k.cyl(0.09, 0.69, Vector3(0, -0.135, 0), BODY, PAINT)
	k.stack(1)               # is always there
	k.cyl(0.098, 0.08, Vector3(0, -0.485, 0), DARK, {"rough": 0.95})
	k.main()
	k.cyl(0.091, 0.05, Vector3(0, 0.165, 0), WHITE, PAINT)
	k.cyl(0.0905, 0.05, Vector3(0, 0.21, 0), GREEN, PAINT)
	k.ball(0.0905, Vector3(0, 0.23, 0), GREEN, {"squash": Vector3(1, 0.9, 1)}.merged(PAINT))
	k.cyl(0.036, 0.05, Vector3(0, 0.315, 0), DARK, {"top": 0.03})
	k.cyl(0.024, 0.07, Vector3(0, 0.365, 0), BRASS, BRASS_O)
	# the hand wheel
	k.cyl(0.05, 0.024, Vector3(0, 0.415, 0), DARK)
	for i in 6:
		var a := TAU * i / 6.0
		k.cyl(0.013, 0.026, Vector3(sin(a) * 0.046, 0.415, cos(a) * 0.046), DARK)
	k.cyl(0.018, 0.012, Vector3(0, 0.429, 0), GREEN)
	# the regulator, its two dials up towards whoever reads them
	var u := Vector3(0, 0.36, 0)
	regulator(k, u)
	# the label with the green diamond of a harmless gas, turned a little to the side
	label(k, -30.0)
	k.nozzle(u + FRONT * 0.145, FRONT)
	k.wear()
	var lines := []
	for i in 32:
		var line := PackedVector3Array()
		for j in 48:
			line.append(on(Vector2(-TAU * 0.09 * j / 48.0, -0.475 + 0.02 * i)))
		lines.append(line)
	Cone.skin(k, lines, BODY, PAINT)
	for d: Array in DENTS:                   # the paint gone in the dents, and a long scratch from each
		Cone.spot(k, on.bind(0.0012), d[0], Vector2(0.085, 0.05) * float(d[1]) / 0.06, 30, BARE, {"metal": 0.4, "rough": 0.5})
		Cone.crack(k, on.bind(0.0014), [d[0], d[0] + Vector2(-0.05, -0.05), d[0] + Vector2(-0.075, -0.11)] as Array[Vector2], 0.013, BARE, {"metal": 0.4, "rough": 0.5})
	k.solid_cyl(0.1, 0.81, Vector3(0, -0.12, 0))
	k.solid_cyl(0.05, 0.15, Vector3(0, 0.355, 0))
	k.solid_box(Vector3(0.19, 0.08, 0.08), u + FRONT * 0.085, Vector3(0, YAW, 0))
	k.center_of_mass(Vector3(0, -0.08, 0))
	# as the chair: hands high up on its sides, it hangs from them valve up, and is rammed out bottom first
	k.grip_a(Vector3(-0.083, 0.27, 0), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.083, 0.27, 0), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))

static func regulator(k: PropKit, u: Vector3) -> void:
	k.rod(u, u + FRONT * 0.1, 0.02, BRASS, BRASS_O)
	k.rod(u + FRONT * 0.075 - SIDE * 0.05, u + FRONT * 0.075 + SIDE * 0.05, 0.017, BRASS, BRASS_O)
	k.rod(u + FRONT * 0.1, u + FRONT * 0.145, 0.015, DARK, {"top": 0.011})
	for s: float in [1.0, -1.0]:
		dial(k, u + FRONT * 0.09 + SIDE * 0.058 * s + Vector3(0, 0.015, 0))

static func label(k: PropKit, a: float) -> void:
	var out := Vector3(sin(deg_to_rad(a)), 0, cos(deg_to_rad(a)))
	k.box(Vector3(0.1, 0.17, 0.02), out * 0.08 + Vector3(0, -0.09, 0), WHITE, {"rot": Vector3(0, a, 0), "bevel": 0.004, "rough": 0.36})
	k.box(Vector3(0.062, 0.062, 0.02), out * 0.084 + Vector3(0, -0.06, 0), GREEN, {"rot": Vector3(0, a, 45), "bevel": 0.003, "rough": 0.36})
	k.box(Vector3(0.075, 0.022, 0.02), out * 0.084 + Vector3(0, -0.143, 0), DARK, {"rot": Vector3(0, a, 0), "bevel": 0.003, "rough": 0.76})

## On the dented steel: `p` is how far round from the label and how high, m.
static func on(p: Vector2, lift := 0.0) -> Vector3:
	var r := 0.09 + lift
	for d: Array in DENTS:
		r -= float(d[2]) * exp(-p.distance_squared_to(d[0]) / (float(d[1]) * float(d[1])))
	var a := p.x / 0.09 - PI / 6.0
	return Vector3(sin(a) * r, p.y, cos(a) * r)

static func dial(k: PropKit, at: Vector3) -> void:
	var n := (FRONT * cos(deg_to_rad(35)) + Vector3(0, sin(deg_to_rad(35)), 0))
	k.cyl(0.046, 0.03, at, DARK, {"rot": Vector3(55, YAW, 0)})
	k.cyl(0.039, 0.006, at + n * 0.015, WHITE, {"rot": Vector3(55, YAW, 0)})
	k.box(Vector3(0.012, 0.006, 0.05), at + n * 0.019, RED, {"rot": Vector3(55, YAW, 0), "bevel": 0.001})

static func build_broken(k: PropKit) -> void:
	var f := -0.5
	for p: Array in [[1.0, Vector3(-0.14, f, 0.0), Vector3(-90, 78, 0)], [-1.0, Vector3(0.14, f, 0.26), Vector3(78, 100, 0)]]:           # the steel split lengthwise, one half with the label
		Cone.chunk(k, p[1], p[2], func(o: PropKit) -> void:
			var line := PackedVector2Array()
			for i in 12:
				line.append(Vector2(0.09, -0.44 + 0.055 * i))
			for i in 12:
				line.append(Vector2(0.079, line[11 - i].y))
			Cone.arc(o, line, -82, 82, BODY if p[0] > 0.0 else BODY.lightened(0.06), PAINT, 7.0)
			if p[0] > 0.0:
				label(o, 0.0))
	Cone.chunk(k, Vector3(0.31, f, -0.13), Vector3(0, 25, -74), func(o: PropKit) -> void:               # the shoulder and the valve
		Cone.arc(o, [Vector2(0.091, 0.14), Vector2(0.091, 0.19), Vector2(0.08, 0.19), Vector2(0.08, 0.14)], -180, 180, WHITE, PAINT)
		o.cyl(0.079, 0.01, Vector3(0, 0.165, 0), DARK)
		o.cyl(0.0905, 0.045, Vector3(0, 0.2125, 0), GREEN, PAINT)
		o.ball(0.0905, Vector3(0, 0.23, 0), GREEN, {"squash": Vector3(1, 0.9, 1)}.merged(PAINT))
		o.cyl(0.036, 0.05, Vector3(0, 0.315, 0), DARK, {"top": 0.03})
		o.cyl(0.024, 0.07, Vector3(0, 0.365, 0), BRASS, BRASS_O))
	Cone.chunk(k, Vector3(0.02, f, -0.22), Vector3(-30, 10, 0), func(o: PropKit) -> void: regulator(o, Vector3.ZERO))
	Cone.chunk(k, Vector3(-0.3, f, 0.22), Vector3(4, 0, 12), func(o: PropKit) -> void: o.cyl(0.098, 0.08, Vector3.ZERO, DARK, {"rough": 0.95}))
	Cone.chunk(k, Vector3(0.42, f, 0.08), Vector3(8, 0, 5), func(o: PropKit) -> void:
		o.cyl(0.05, 0.024, Vector3.ZERO, DARK)
		o.cyl(0.018, 0.012, Vector3(0, 0.014, 0), GREEN)
		for i in 6:
			o.cyl(0.013, 0.026, Vector3(sin(TAU * i / 6.0) * 0.046, 0, cos(TAU * i / 6.0) * 0.046), DARK))
