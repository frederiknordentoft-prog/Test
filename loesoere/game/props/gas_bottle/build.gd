extends RefCounted
const BITE := 1.5
const TEARS := 1.5
const MAT := Defs.Mat.METAL
const Cone := preload("res://props/traffic_cone/build.gd")
const RED := Color(0.93, 0.25, 0.05)
const DEEP := Color(0.62, 0.13, 0.03)
const BAND := Color(0.98, 0.8, 0.08)
const INK := Color(0.1, 0.1, 0.11)
const BRASS := Color(0.86, 0.62, 0.22)
const PAINT := {"rough": 0.4}
const R := 0.155

## Eleven kilos of gas: a fat orange bottle with a yellow band, a flame on it, and a collar round the valve.
static func build(k: PropKit) -> void:
	k.cyl(0.13, 0.05, Vector3(0, -0.275, 0), INK, {"rough": 0.7})
	k.cyl(R, 0.32, Vector3(0, -0.06, 0), RED, PAINT)
	k.ball(R, Vector3(0, -0.215, 0), RED, {"squash": Vector3(1, 0.4, 1)}.merged(PAINT))
	k.ball(R, Vector3(0, 0.1, 0), RED, {"squash": Vector3(1, 0.62, 1)}.merged(PAINT))
	k.cyl(R + 0.004, 0.13, Vector3(0, -0.05, 0), BAND, PAINT)
	for a: float in [0.0, 180.0]:              # the sign, in front and behind
		var on := Basis(Vector3.UP, deg_to_rad(a))
		k.box(Vector3(0.125, 0.125, 0.02), on * Vector3(0, -0.05, R - 0.006), INK, {"rot": Vector3(0, a, 45), "bevel": 0.004})
		for f: Array in [[0.052, Vector3(0, -0.068, R + 0.004)], [0.036, Vector3(0.0, -0.036, R + 0.004)], [0.02, Vector3(0.008, -0.008, R + 0.004)]]:
			k.box(Vector3(f[0], f[0], 0.016), on * (f[1] as Vector3), RED, {"rot": Vector3(0, a, 45), "bevel": 0.003})
	# the collar: open where the tap is
	for i in 11:
		var a := deg_to_rad(-150.0 + 30.0 * i)
		k.box(Vector3(0.062, 0.12, 0.012), Vector3(sin(a) * 0.105, 0.24, cos(a) * 0.105), DEEP, {"rot": Vector3(0, rad_to_deg(a), 0), "bevel": 0.004}.merged(PAINT))
	k.ring(0.118, 0.022, Vector3(0, 0.3, 0), DEEP, PAINT)
	k.cyl(0.026, 0.09, Vector3(0, 0.215, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.046, 0.026, Vector3(0, 0.272, 0), INK)
	k.nozzle(Vector3(0, 0.29, 0), Vector3.UP)
	k.wear()
	for d: Array in [[20.0, 0.05, 0.05], [150.0, -0.17, 0.07], [265.0, 0.02, 0.06]]:      # the paint is off where it has been struck
		var out := Vector3(sin(deg_to_rad(d[0])), 0, cos(deg_to_rad(d[0])))
		k.box(Vector3(d[2], d[2] * 0.6, 0.012), out * R + Vector3(0, d[1], 0), Color(0.55, 0.56, 0.58), {"rot": Vector3(0, d[0], 12), "bevel": 0.004, "metal": 0.4})
	k.solid_cyl(R, 0.44, Vector3(0, -0.08, 0))
	k.solid_cyl(0.115, 0.18, Vector3(0, 0.22, 0))
	k.center_of_mass(Vector3(0, -0.1, 0))
	k.grip_a(Vector3(-0.118, 0.27, 0), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.118, 0.27, 0), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))

## Torn open: two sheets of it, the bottom, and the collar.
static func build_broken(k: PropKit) -> void:
	for p: Array in [[Vector3(-0.2, -0.28, 0.05), Vector3(-82, 60, 0), RED], [Vector3(0.22, -0.28, 0.14), Vector3(80, 110, 0), RED.darkened(0.25)]]:
		Cone.chunk(k, p[0], p[1], func(o: PropKit) -> void:
			var line := PackedVector2Array()
			for i in 6:
				line.append(Vector2(R, -0.2 + 0.07 * i))
			for i in 6:
				line.append(Vector2(R - 0.012, line[5 - i].y))
			Cone.arc(o, line, -70, 70, p[2], PAINT, 10.0))
	Cone.chunk(k, Vector3(0.02, -0.28, -0.2), Vector3(10, 0, 6), func(o: PropKit) -> void: o.cyl(0.13, 0.05, Vector3.ZERO, INK, {"rough": 0.7}))
	Cone.chunk(k, Vector3(-0.12, -0.26, 0.3), Vector3(70, 20, 0), func(o: PropKit) -> void:
		o.ring(0.118, 0.022, Vector3.ZERO, DEEP, PAINT)
		o.cyl(0.026, 0.07, Vector3.ZERO, BRASS, {"metal": 0.3}))
