extends RefCounted
const BITE := 0.6
const SHOVE := 0.9
const MAT := Defs.Mat.PLASTIC
const ATTACKS := ["long_light", "sling_heavy"]
const Cone := preload("res://props/traffic_cone/build.gd")
const ORANGE := Color(0.95, 0.42, 0.05)
const DARK := Color(0.13, 0.13, 0.15)

## Lies as it is used, the tube to +Z. Both hands on the long handle over the motor, which hangs beyond the fingers, away from him.
static func build(k: PropKit) -> void:
	k.ball(0.125, Vector3(0, -0.02, -0.22), ORANGE, {"squash": Vector3(0.85, 1, 1.15), "rough": 0.4})
	k.cyl(0.085, 0.05, Vector3(0.1, -0.03, -0.22), DARK, {"rot": Vector3(0, 0, 90)})
	k.cyl(0.06, 0.052, Vector3(0.105, -0.03, -0.22), Color(0.35, 0.36, 0.38), {"rot": Vector3(0, 0, 90)})
	k.box(Vector3(0.09, 0.09, 0.12), Vector3(-0.08, -0.05, -0.3), DARK, {"bevel": 0.02})
	k.rod(Vector3(0, 0.03, -0.4), Vector3(0, 0.15, -0.4), 0.017, DARK)
	k.rod(Vector3(0, 0.15, -0.4), Vector3(0, 0.15, 0.0), 0.018, DARK)
	k.rod(Vector3(0, 0.15, 0.0), Vector3(0, 0.03, 0.02), 0.017, DARK)
	k.rod(Vector3(0, -0.02, -0.14), Vector3(0, -0.02, 0.12), 0.072, ORANGE, {"top": 0.055, "rough": 0.4})
	k.stack(1)               # is always there
	k.rod(Vector3(0, -0.02, 0.1), Vector3(0, -0.02, 0.3), 0.053, DARK, {"top": 0.049})
	k.stack(2)               # only until one blow is left: then as broken in wear()
	k.rod(Vector3(0, -0.02, 0.3), Vector3(0, -0.02, 0.56), 0.049, DARK, {"top": 0.044})
	k.rod(Vector3(0, -0.02, 0.53), Vector3(0, -0.02, 0.68), 0.05, ORANGE, {"top": 0.034, "rough": 0.4})
	k.main()
	k.box(Vector3(0.012, 0.022, 0.16), Vector3(-0.1, 0.04, -0.2), Color.WHITE, {"rot": Vector3(0, 0, 20)})
	k.nozzle(Vector3(0, -0.02, 0.68), Vector3(0, 0, 1))
	k.wear()
	var bent := Transform3D(Basis.from_euler(Vector3(deg_to_rad(92), deg_to_rad(-24), 0)), Vector3(0, -0.02, 0.29))       # knocked askew, and the end of it gone
	k.ball(0.052, Vector3(0, -0.02, 0.3), DARK.lightened(0.12), {"squash": Vector3(1, 0.96, 0.7)})
	stump(k, 0.048, 0.044, 0.27, DARK, bent)
	stump(k, 0.05, 0.043, 0.09, ORANGE, bent * Transform3D(Basis.IDENTITY, Vector3(0, 0.24, 0)))
	Cone.spot(k, on.bind(0.0015), Vector2(0.0, 0.0), Vector2(0.095, 0.075), 20, ORANGE.darkened(0.45))              # a hole in the housing, cracks out from it
	Cone.spot(k, on.bind(0.003), Vector2(0.0, 0.0), Vector2(0.075, 0.057), 20, Color(0.04, 0.04, 0.05))
	for c: Array in [[Vector2(0.03, 0.01), Vector2(0.07, 0.0), Vector2(0.1, 0.03)], [Vector2(-0.02, 0.02), Vector2(-0.04, 0.06), Vector2(-0.09, 0.07)], [Vector2(0.0, -0.02), Vector2(0.02, -0.06), Vector2(0.0, -0.1)], [Vector2(-0.03, 0.0), Vector2(-0.07, -0.02), Vector2(-0.1, -0.02)]]:
		Cone.crack(k, on.bind(0.003), Array(c, TYPE_VECTOR2, &"", null), 0.014, Color(0.04, 0.04, 0.05))
	k.solid_box(Vector3(0.21, 0.24, 0.3), Vector3(0, -0.02, -0.24))
	k.solid_box(Vector3(0.04, 0.05, 0.44), Vector3(0, 0.15, -0.2))
	k.solid_cyl(0.055, 0.78, Vector3(0, -0.02, 0.29), Vector3(90, 0, 0))
	k.center_of_mass(Vector3(0, 0, -0.1))
	k.grip_a(Vector3(0, 0.15, -0.07), Vector3(0, 0, 1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0, 0.15, -0.33), Vector3(0, 0, 1), Vector3(1, 0, 0))

## On the housing round its upper left side: `p` in metres from there, `off` the shell.
static func on(p: Vector2, off: float) -> Vector3:
	var n := Vector3(-0.62, 0.7, 0.3).normalized()
	var u := n.cross(Vector3.UP).normalized()
	return Vector3(0, -0.02, -0.22) + ((n + (u * p.x + u.cross(n) * p.y) / 0.125).normalized() * (0.125 + off)) * Vector3(0.85, 1, 1.15)

## A piece of tube along +Y, hollow, its upper edge broken off in teeth.
static func stump(k: PropKit, r: float, top: float, long: float, color: Color, at := Transform3D.IDENTITY) -> void:
	for i in 10:
		var l := long * (0.72 + 0.28 * absf(sin(i * 2.3 + long * 9.0)))
		var end := lerpf(r, top, l / long)
		Cone.arc(k, [Vector2(r - 0.008, 0), Vector2(r, 0), Vector2(end, l), Vector2(end - 0.008, l)], 36.0 * i, 36.0 * i + 36.5, color, {"at": at, "rough": 0.5})
	Cone.arc(k, [Vector2(0.0, long * 0.3), Vector2(r - 0.007, long * 0.3), Vector2(r - 0.007, long * 0.33), Vector2(0.0, long * 0.33)], -180, 180, Color(0.04, 0.04, 0.05), {"at": at})

static func build_broken(k: PropKit) -> void:
	var f := -0.145
	for s: float in [1.0, -1.0]:                # the round housing in two shells
		Cone.chunk(k, Vector3(-0.1 * s - 0.02, f, -0.24 + 0.05 * s), Vector3(-90 if s > 0.0 else 74, 60 * s, 0), func(o: PropKit) -> void:
			var line := PackedVector2Array()
			for r: float in [0.125, 0.115]:
				for i in 21:
					var a := deg_to_rad(-80.0 + 8.0 * (i if r > 0.12 else 20 - i))
					line.append(Vector2(cos(a), sin(a)) * r)
			Cone.arc(o, line, -84, 84, ORANGE if s > 0.0 else ORANGE.darkened(0.12), {"rough": 0.4}, 6.0))
	Cone.chunk(k, Vector3(0.24, f, -0.16), Vector3(8, 0, 10), func(o: PropKit) -> void:            # the fan that was in it
		o.cyl(0.03, 0.05, Vector3.ZERO, ORANGE.lightened(0.3))
		o.cyl(0.095, 0.01, Vector3(0, -0.018, 0), DARK.lightened(0.25))
		for i in 8:
			o.box(Vector3(0.012, 0.04, 0.065), Vector3(sin(TAU * i / 8.0), 0, cos(TAU * i / 8.0)) * 0.06, DARK, {"rot": Vector3(0, 45 * i + 25, 0)}))
	Cone.chunk(k, Vector3(-0.17, f, 0.13), Vector3(90, 14, 0), func(o: PropKit) -> void:               # the tube in two
		stump(o, 0.053, 0.048, 0.26, DARK)
		o.cyl(0.066, 0.05, Vector3(0, 0.0, 0), ORANGE, {"top": 0.058, "rough": 0.4}))
	Cone.chunk(k, Vector3(0.05, f, 0.4), Vector3(90, -35, 0), stump.bind(0.049, 0.045, 0.2, DARK))
	Cone.chunk(k, Vector3(0.2, f, 0.24), Vector3(84, 60, 0), func(o: PropKit) -> void: stump(o, 0.05, 0.034, 0.15, ORANGE))
	Cone.chunk(k, Vector3(0.12, f, 0.05), Vector3(0, 75, 84), func(o: PropKit) -> void:
		o.rod(Vector3(0, 0.03, -0.4), Vector3(0, 0.15, -0.4), 0.017, DARK)
		o.rod(Vector3(0, 0.15, -0.4), Vector3(0, 0.15, 0.0), 0.018, DARK)
		o.rod(Vector3(0, 0.15, 0.0), Vector3(0, 0.09, 0.01), 0.017, DARK))
	for b: Array in [[-0.26, 0.02, 0.09], [0.03, -0.06, 0.07], [-0.06, 0.3, 0.06], [0.3, 0.05, 0.07]]:
		Cone.chunk(k, Vector3(b[0], f, b[1]), Vector3(0, 300.0 * b[0], 0), func(o: PropKit) -> void:
			Cone.spot(o, func(q: Vector2) -> Vector3: return Vector3(q.x, 0.012 - 5.0 * q.x * q.x, q.y), Vector2(0.0, b[0] * 0.1), Vector2(b[2], b[2] * 0.7), 20, ORANGE, {"rough": 0.4}))
