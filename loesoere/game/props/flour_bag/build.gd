extends RefCounted
const BITE := 0.12
const SHOVE := 0.6
const MAT := Defs.Mat.PAPER
const Pot := preload("res://props/stock_pot/build.gd")
const KRAFT := Color(0.74, 0.54, 0.34)
const FLOUR := Color(0.98, 0.97, 0.94)
const RED := Color(0.72, 0.13, 0.1)
const GOLD := Color(0.86, 0.58, 0.12)
const EDGE := Color(0.83, 0.65, 0.45)
const W := 0.18
const D := 0.125

## Two kilos in brown paper, torn open and rolled down so that the flour stands up out of it.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, 0.17, D), Vector3(0, -0.045, 0), KRAFT, {"bevel": 0.03, "rough": 1.0})
	k.box(Vector3(W * 0.95, 0.08, D * 0.93), Vector3(0, 0.05, 0), KRAFT, {"bevel": 0.014, "rough": 1.0})
	k.box(Vector3(W * 0.9, 0.03, D * 0.86), Vector3(0, -0.127, 0), KRAFT.darkened(0.12), {"bevel": 0.012, "rough": 1.0})
	k.box(Vector3(W * 0.93, 0.024, D * 0.95), Vector3(0, 0.082, 0), FLOUR, {"bevel": 0.008, "rough": 0.99})
	k.box(Vector3(W - 0.055, 0.068, D + 0.004), Vector3(0, -0.065, 0), RED, {"bevel": 0.001})
	k.box(Vector3(W + 0.004, 0.068, D - 0.055), Vector3(0, -0.065, 0), RED, {"bevel": 0.001})
	for s: float in [1.0, -1.0]:
		for t: float in [1.0, -1.0]:
			k.box(Vector3(0.044, 0.068, 0.012), Vector3(s * (W * 0.5 - 0.0175), -0.065, t * (D * 0.5 - 0.0175)), RED, {"rot": Vector3(0, 45 * s * t, 0), "bevel": 0.001})
	# the paper is rolled down anyhow: no two corners at the same height
	var rim: Array[Vector3] = [Vector3(-0.09, 0.094, 0.058), Vector3(-0.02, 0.084, 0.068), Vector3(0.045, 0.089, 0.064), Vector3(0.091, 0.078, 0.055), Vector3(0.094, 0.09, 0.0),
		Vector3(0.088, 0.1, -0.056), Vector3(0.02, 0.092, -0.065), Vector3(-0.05, 0.098, -0.062), Vector3(-0.09, 0.09, -0.055), Vector3(-0.095, 0.082, 0.0)]
	for i in rim.size():
		k.rod(rim[i], rim[(i + 1) % rim.size()], 0.0105, EDGE, {"rough": 1.0})
		k.ball(0.0112, rim[i], EDGE, {"rough": 1.0})
	k.ball(0.09, Vector3(0, 0.078, 0), FLOUR, {"squash": Vector3(0.96, 0.52, 0.66), "rough": 1.0})
	k.ball(0.055, Vector3(0.018, 0.1, -0.006), FLOUR, {"squash": Vector3(1.05, 0.62, 0.8), "rough": 1.0})
	# some has run over the edge
	k.ball(0.022, Vector3(0.064, 0.087, 0.062), FLOUR, {"squash": Vector3(1.2, 0.8, 0.9), "rough": 1.0})
	k.ball(0.02, Vector3(0.066, 0.058, 0.063), FLOUR, {"squash": Vector3(0.9, 1.6, 0.35), "rough": 1.0})
	k.ball(0.018, Vector3(-0.096, 0.07, 0.02), FLOUR, {"squash": Vector3(0.35, 1.5, 1.1), "rough": 1.0})
	for s: float in [1.0, -1.0]:
		_word(k, s * (D * 0.5 + 0.004), s)
		_wheat(k, s * (D * 0.5 + 0.002), s)
	k.solid_box(Vector3(W + 0.01, 0.22, D + 0.01), Vector3(0, -0.03, 0))
	k.solid_box(Vector3(0.13, 0.05, 0.08), Vector3(0, 0.105, 0))
	k.center_of_mass(Vector3(0, -0.03, 0))
	k.grip_a(Vector3(-W * 0.5, -0.03, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## MEL, on the red band.
static func _word(k: PropKit, z: float, s: float) -> void:
	const T := 0.0115
	for b: Array in [[-0.072, 0, T, 0.052, 0], [-0.03, 0, T, 0.052, 0], [-0.0605, 0.007, T, 0.036, 28], [-0.0415, 0.007, T, 0.036, -28],
			[-0.005, 0, T, 0.052, 0], [0.01, 0.02, 0.034, T, 0], [0.008, 0, 0.028, T, 0], [0.01, -0.02, 0.034, T, 0],
			[0.043, 0, T, 0.052, 0], [0.058, -0.02, 0.034, T, 0]]:
		k.box(Vector3(b[2], b[3], 0.006), Vector3(s * float(b[0]), -0.065 + float(b[1]), z), FLOUR, {"rot": Vector3(0, 0, s * float(b[4])), "bevel": 0.001})

## An ear of it over the word, lying down as on the bags in the shop.
static func _wheat(k: PropKit, z: float, s: float) -> void:
	k.rod(Vector3(-0.07 * s, 0.0, z), Vector3(0.034 * s, 0.03, z), 0.0045, GOLD.darkened(0.25))
	for i in 4:
		for t: float in [1.0, -1.0]:
			k.ball(0.0155, Vector3(s * (-0.026 + 0.018 * i - t * 0.004), 0.013 + 0.0055 * i + t * 0.011, z), GOLD, {"squash": Vector3(1.25, 0.55, 0.45), "rot": Vector3(0, 0, s * (17.0 + t * 26))})
	k.ball(0.0155, Vector3(0.046 * s, 0.034, z), GOLD, {"squash": Vector3(1.25, 0.55, 0.45), "rot": Vector3(0, 0, s * 17)})

static func build_broken(k: PropKit) -> void:
	var white := {"rough": 1.0}
	# the front torn off with its word, a scrap of the back, and what was in it: a soft heap, dust round it and puffs
	Pot.loose(k, Vector3(-0.05, -0.115, 0.12), Vector3(-66, 10, 0), func(p: PropKit) -> void:
		var front := PackedVector2Array([Vector2(-0.1, -0.066), Vector2(-0.03, -0.06), Vector2(0.02, -0.068), Vector2(0.1, -0.06), Vector2(0.094, 0.0), Vector2(0.104, 0.05), Vector2(0.06, 0.092), Vector2(0.03, 0.07), Vector2(-0.01, 0.1), Vector2(-0.05, 0.078), Vector2(-0.098, 0.088), Vector2(-0.09, 0.03)])
		Pot.plate(p, front, 0.006, KRAFT, white)
		for c in Geometry2D.intersect_polygons(front, PackedVector2Array([Vector2(-1, -0.052), Vector2(1, -0.052), Vector2(1, 0.016), Vector2(-1, 0.016)])):
			Pot.plate(p, c, 0.01, RED)
		Pot.moved(p, Transform3D(Basis.IDENTITY, Vector3(0, 0.047, 0)), func(q: PropKit) -> void:
			_word(q, 0.006, 1.0)
			_wheat(q, 0.004, 1.0)))
	Pot.loose(k, Vector3(0.14, -0.1, -0.06), Vector3(-50, -40, 10), func(p: PropKit) -> void:
		Pot.skin(p, func(u: float, v: float) -> Vector3: return Vector3((u - 0.5) * 0.17, (v - 0.5) * 0.15, 0.02 * sin(u * 7.0) + 0.012 * cos(v * 9.0 + u * 5.0)), 7, 7, 0.004, EDGE, {"flat": true, "rough": 1.0}, Vector2(0.14, 0.14)))
	Pot.loose(k, Vector3(0.03, -0.125, -0.01), Vector3.ZERO, func(p: PropKit) -> void:
		Pot.lump(p, Vector3(0.125, 0.055, 0.095), Transform3D.IDENTITY, FLOUR, white, func(q: Vector3) -> Vector3: return Vector3(q.x * (1.0 + 0.1 * sin(q.z * 45.0)), maxf(q.y, -0.012) * (1.0 + 0.16 * sin(q.x * 42.0 + 1.0) * cos(q.z * 50.0)), q.z * (1.0 + 0.1 * cos(q.x * 38.0))))
		Pot.lump(p, Vector3(0.06, 0.04, 0.05), Transform3D(Basis.IDENTITY, Vector3(-0.02, 0.035, 0.0)), FLOUR, white))
	Pot.loose(k, Vector3(0.03, -0.138, 0.02), Vector3.ZERO, func(p: PropKit) -> void: Pot.puddle(p, Vector2(0.21, 0.16), FLOUR, 4.0, {"rough": 1.0, "alpha": 0.65}))
	for i in 4:
		Pot.loose(k, [Vector3(0.17, -0.125, 0.07), Vector3(-0.14, -0.125, -0.03), Vector3(0.09, -0.128, 0.13), Vector3(-0.05, -0.128, -0.12)][i], Vector3(0, 40 * i, 0), func(p: PropKit) -> void:
			for b: Array in [[Vector3.ZERO, 0.026], [Vector3(0.02, -0.004, 0.008), 0.018], [Vector3(-0.012, -0.005, 0.018), 0.016]]:
				p.ball(b[1], b[0], FLOUR, {"squash": Vector3(1, 0.62, 1), "rough": 1.0}))
