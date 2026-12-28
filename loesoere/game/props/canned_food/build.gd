extends RefCounted
const BITE := 1.15
const SHOVE := 1.3
const MAT := Defs.Mat.METAL
const ROUND := true
const Pot := preload("res://props/stock_pot/build.gd")
const TIN := Color(0.8, 0.82, 0.85)
const LABEL := Color(0.1, 0.45, 0.25)
const CREAM := Color(0.98, 0.94, 0.82)
const TOMATO := Color(0.9, 0.13, 0.08)
const GREY := Color(0.3, 0.32, 0.35)
const SHINE := {"metal": 0.2, "rough": 0.32}
const ALL := Vector2(0, 360)

## A big tin of tomatoes, 10 by 12 cm. What is seen most of it is the lid: rings and a tab to pull. Worn, it is knocked in at two sides.
static func build(k: PropKit) -> void:
	k.stack(1)
	k.cyl(0.049, 0.004, Vector3(0, -0.058, 0), TIN, SHINE)
	k.stack(2)
	_tin(k, func(p: Vector3) -> Vector3: return p)
	k.wear()
	_tin(k, func(p: Vector3) -> Vector3:
		p = Pot.press(p, Vector3(0.02, 0.045, 0.055), 0.055, Vector3(-0.007, -0.02, -0.027), 1.5)
		p = Pot.press(p, Vector3(-0.05, -0.012, 0.022), 0.055, Vector3(0.025, 0, -0.01), 1.5)
		return Pot.press(p, Vector3(0.02, 0.03, -0.055), 0.055, Vector3(-0.006, -0.006, 0.024), 1.4))
	k.solid_cyl(0.052, 0.124)
	k.grip_a(Vector3(-0.048, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func _tin(k: PropKit, bend: Callable) -> void:
	for c: Array in [[0.05, -0.056, 0.056, TIN], [0.0522, -0.042, 0.042, LABEL], [0.0542, -0.029, 0.021, CREAM]]:
		Pot.turned(k, [Vector2(c[0], c[1]), Vector2(c[0], c[2])], ALL, 0.0, c[3], {"sub": 9}.merged(SHINE if c[3] == TIN else {"rough": 0.6}), Vector2.ZERO, bend)
	for s: float in [1.0, -1.0]:
		Pot.hoop(k, 0.0495, 0.0055, 0.057 * s, ALL, TIN, SHINE, bend)
	for i in 4:                                                 # a tomato, whichever side it is seen from
		var turn := Basis(Vector3.UP, TAU * i / 4.0)
		var at: Vector3 = bend.call(turn * Vector3(0, -0.007, 0.05))
		k.ball(0.023, at, TOMATO, {"squash": Vector3(1, 0.92, 0.35), "rot": Vector3(0, 90 * i, 0)})
		k.box(Vector3(0.024, 0.008, 0.007), at + turn * Vector3(0, 0.021, 0.006), LABEL, {"rot": Vector3(0, 90 * i, 0)})
	_lid(k, 0.0575, bend)

static func _lid(k: PropKit, y: float, bend: Callable) -> void:
	for c: Array in [[0.0, 0.047, Color(0.45, 0.47, 0.5)], [0.003, 0.04, TIN]]:
		Pot.turned(k, [Vector2(c[1], y + float(c[0])), Vector2(0, y + float(c[0]))], ALL, 0.0, c[2], {"sub": 6}.merged(SHINE), Vector2.ZERO, bend)
	k.ring(0.0165, 0.007, bend.call(Vector3(0.006, y + 0.0085, -0.004)), GREY)
	k.box(Vector3(0.022, 0.006, 0.013), bend.call(Vector3(-0.02, y + 0.008, -0.004)), GREY)

static func build_broken(k: PropKit) -> void:
	# burst along the seam: the lid with its tab, the tin in two curved halves, and the tomatoes out of it
	Pot.loose(k, Vector3(0.05, -0.02, -0.09), Vector3(16, 40, -8), func(p: PropKit) -> void:
		_lid(p, 0.0, func(q: Vector3) -> Vector3: return q)
		p.cyl(0.047, 0.004, Vector3(0, -0.003, 0), TIN, SHINE)
		Pot.hoop(p, 0.0495, 0.0055, 0.0, ALL, TIN, SHINE))
	for c: Array in [[Vector3(-0.08, -0.025, 0.0), Vector3(-78, -40, 0), 190.0], [Vector3(0.07, -0.03, 0.05), Vector3(-84, 55, 0), 150.0]]:
		Pot.loose(k, c[0], c[1], func(p: PropKit) -> void:
			var round := Vector2(-c[2], c[2]) * 0.5
			var back := {"xf": Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.03)), "sub": 5}
			Pot.turned(p, [Vector2(0.05, -0.056), Vector2(0.05, 0.05)], round, 0.0, TIN, back.merged(SHINE), Vector2(0.04, 0.06))
			Pot.turned(p, [Vector2(0.049, 0.05), Vector2(0.049, -0.056)], round, 0.0, TIN.darkened(0.12), back.merged(SHINE), Vector2(0.04, 0.06))
			for b: Array in [[0.0512, -0.042, 0.04, LABEL], [0.0524, -0.029, 0.021, CREAM]]:
				Pot.turned(p, [Vector2(b[0], b[1]), Vector2(b[0], b[2])], round * 0.86, 0.0, b[3], back.merged({"rough": 0.6}), Vector2(0.04, 0.12))
			for a: float in [-46.0, 34.0]:
				var turn := Basis(Vector3.UP, deg_to_rad(a))
				p.ball(0.021, turn * Vector3(0, -0.005, 0.05) + Vector3(0, 0, -0.03), TOMATO, {"squash": Vector3(1, 0.92, 0.3), "rot": Vector3(0, a, 0)})
			Pot.hoop(p, 0.0495, 0.0055, -0.057, round, TIN, back.merged(SHINE)))
	Pot.loose(k, Vector3(0.0, -0.058, 0.06), Vector3.ZERO, func(p: PropKit) -> void: Pot.puddle(p, Vector2(0.09, 0.062), Color(0.95, 0.55, 0.12), 2.0))
	for i in 4:
		Pot.loose(k, [Vector3(-0.03, -0.035, 0.06), Vector3(0.03, -0.035, 0.09), Vector3(0.0, -0.035, 0.01), Vector3(-0.09, -0.035, 0.1)][i], Vector3(0, 60 * i, 15), func(p: PropKit) -> void:
			p.ball(0.024, Vector3.ZERO, TOMATO, {"squash": Vector3(1.1, 0.8, 1), "rough": 0.25})
			p.box(Vector3(0.022, 0.006, 0.007), Vector3(0, 0.018, 0), LABEL))
