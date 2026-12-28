extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.GLASS
const Pot := preload("res://props/stock_pot/build.gd")
const OIL := Color(0.62, 0.52, 0.03)
const GLASS := Color(0.86, 0.9, 0.68)
const CAP := Color(0.1, 0.34, 0.14)
const LABEL := Color(0.96, 0.95, 0.88)
const OLIVE := Color(0.36, 0.5, 0.1)
const LEAF := Color(0.12, 0.38, 0.16)

## Square and golden with olives on the label, where the wine is round and dark. He has it by the neck, the bottom out.
static func build(k: PropKit) -> void:
	k.cyl(0.054, 0.034, Vector3(0, 0.052, 0), OIL, {"top": 0.036, "rough": 0.13})          # a box and a round shape never share a surface: the boxes would be lost
	k.box(Vector3(0.106, 0.215, 0.106), Vector3(0, -0.068, 0), OIL, {"bevel": 0.02, "rough": 0.12})
	k.box(Vector3(0.112, 0.022, 0.112), Vector3(0, -0.155, 0), OIL.darkened(0.3), {"bevel": 0.01, "rough": 0.12})
	_neck(k)
	for turn: float in [0.0, 90.0, 180.0, 270.0]:
		Pot.moved(k, Transform3D(Basis(Vector3.UP, deg_to_rad(turn)), Vector3.ZERO), _label)
	k.solid_box(Vector3(0.108, 0.22, 0.108), Vector3(0, -0.068, 0))
	k.solid_cyl(0.026, 0.145, Vector3(0, 0.115, 0))
	k.center_of_mass(Vector3(0, -0.06, 0))
	k.grip_a(Vector3(0, 0.112, 0), Vector3(0, -1, 0), Vector3(-1, 0, 0))

## From the shoulder up: the spout, the green cap and the ear of a jug of oil.
static func _neck(k: PropKit) -> void:
	k.cyl(0.036, 0.022, Vector3(0, 0.08, 0), GLASS, {"top": 0.02, "rough": 0.1})
	k.cyl(0.018, 0.05, Vector3(0, 0.11, 0), GLASS, {"rough": 0.1})
	k.cyl(0.025, 0.044, Vector3(0, 0.148, 0), CAP)
	k.ring(0.029, 0.012, Vector3(0, 0.127, 0), CAP.lightened(0.15))
	k.cyl(0.015, 0.022, Vector3(0, 0.18, 0), CAP.lightened(0.15), {"top": 0.01})
	var ear: Array[Vector3] = [Vector3(-0.016, 0.121, 0), Vector3(-0.052, 0.121, 0), Vector3(-0.07, 0.096, 0), Vector3(-0.064, 0.064, 0), Vector3(-0.04, 0.042, 0)]
	for i in 4:
		k.rod(ear[i], ear[i + 1], 0.0105, GLASS.darkened(0.08), {"rough": 0.1})
		k.ball(0.0105, ear[i + 1], GLASS.darkened(0.08), {"rough": 0.1})

## Olives, to +Z.
static func _label(k: PropKit) -> void:
	k.box(Vector3(0.072, 0.105, 0.008), Vector3(0, -0.068, 0.052), LABEL, {"bevel": 0.002})
	k.box(Vector3(0.072, 0.02, 0.01), Vector3(0, -0.114, 0.052), CAP, {"rough": 0.76, "bevel": 0.002})
	k.ball(0.021, Vector3(-0.012, -0.08, 0.056), OLIVE, {"squash": Vector3(0.8, 1.15, 0.35), "rot": Vector3(0, 0, 20), "rough": 0.4})
	k.ball(0.021, Vector3(0.018, -0.068, 0.056), OLIVE.lightened(0.12), {"squash": Vector3(0.8, 1.15, 0.35), "rot": Vector3(0, 0, -18), "rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.ball(0.022, Vector3(0.002 + s * 0.016, -0.034, 0.056), LEAF, {"squash": Vector3(1, 0.42, 0.25), "rot": Vector3(0, 0, s * 24)})

static func build_broken(k: PropKit) -> void:
	# the neck in one piece, the thick bottom with splinters round it, shards one can see through, and the oil
	var clear := {"alpha": 0.8, "rough": 0.05}
	Pot.loose(k, Vector3(0.1, -0.1, -0.05), Vector3(0, 28, -78), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis.IDENTITY, Vector3(0, -0.12, 0)), _neck)
		Pot.turned(p, [Vector2(0.05, -0.075), Vector2(0.036, -0.045)], Vector2(0, 360), 0.004, OIL, {"rough": 0.05, "kept": true}, Vector2(0.6, 0)))
	Pot.loose(k, Vector3(-0.06, -0.15, -0.03), Vector3(0, 20, 0), func(p: PropKit) -> void:
		p.box(Vector3(0.112, 0.022, 0.112), Vector3.ZERO, OIL.darkened(0.3), {"bevel": 0.01, "rough": 0.1})
		for i in 4:
			var h := PackedVector2Array([Vector2(-0.053, 0), Vector2(0.053, 0), Vector2(0.053, 0.05 + 0.03 * (i % 2)), Vector2(0.024, 0.026), Vector2(-0.004, 0.066 - 0.02 * (i % 3)), Vector2(-0.03, 0.02), Vector2(-0.053, 0.05 + 0.03 * ((i + 3) % 2))])
			Pot.plate(p, h, 0.006, GLASS, clear.merged({"xf": Transform3D(Basis(Vector3.UP, PI * 0.5 * i), Basis(Vector3.UP, PI * 0.5 * i) * Vector3(0, 0, 0.05))})))
	Pot.loose(k, Vector3(0.0, -0.148, 0.09), Vector3(-80, -14, 0), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis.IDENTITY, Vector3(0, 0.068, -0.05)), _label)
		Pot.plate(p, PackedVector2Array([Vector2(-0.05, -0.06), Vector2(0.03, -0.07), Vector2(0.056, -0.03), Vector2(0.05, 0.05), Vector2(0.012, 0.074), Vector2(-0.052, 0.058)]), 0.006, OIL.lightened(0.2), clear.merged({"xf": Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.004))})))
	Pot.loose(k, Vector3(0.03, -0.161, 0.03), Vector3.ZERO, func(p: PropKit) -> void: Pot.puddle(p, Vector2(0.21, 0.13), Color(0.78, 0.6, 0.04), 1.0, {"alpha": 0.82}))
	for i in 4:
		Pot.loose(k, [Vector3(0.13, -0.145, 0.07), Vector3(-0.12, -0.145, 0.08), Vector3(-0.02, -0.145, -0.12), Vector3(0.18, -0.145, 0.0)][i], Vector3(-76, 70 * i, 0), func(p: PropKit) -> void:
			Pot.plate(p, Pot.blot(Vector2(0.036, 0.024), 5, 0.45, i * 5.0), 0.006, GLASS, clear))
