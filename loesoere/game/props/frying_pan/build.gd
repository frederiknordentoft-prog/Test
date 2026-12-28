extends RefCounted
const BITE := 1.4
const MAT := Defs.Mat.METAL
const Pot := preload("res://props/stock_pot/build.gd")
const IRON := Color(0.06, 0.06, 0.07)
const STEEL := Color(0.8, 0.81, 0.83)
const WOOD := Color(0.66, 0.33, 0.14)
const SHINE := {"metal": 0.5, "rough": 0.3}
const PAN := Vector3(-0.14, 0, 0)
const AT := {"xf": Transform3D(Basis.IDENTITY, PAN)}

## Lies on its bottom with the handle to +X. The bottom goes ahead when he strikes. Worn, its edge is knocked in and the bottom bulges.
static func build(k: PropKit) -> void:
	k.cyl(0.118, 0.014, PAN + Vector3(0, -0.03, 0), STEEL, {"metal": 0.7, "rough": 0.3, "sides": 28})
	k.ring(0.085, 0.02, PAN + Vector3(0, -0.033, 0), STEEL.darkened(0.45), SHINE)
	# the bracket, the riveted neck and the handle, which slants up
	k.box(Vector3(0.02, 0.035, 0.07), Vector3(0.017, 0.008, 0), STEEL.darkened(0.2), {"rot": Vector3(0, 0, -30), "metal": 0.6, "rough": 0.74})
	k.stack(1)
	_handle(k, Vector3.ZERO)
	k.stack(2)
	_bowl(k, func(p: Vector3) -> Vector3: return p)
	k.wear()
	_bowl(k, func(p: Vector3) -> Vector3:
		p = Pot.press(p, Vector3(-0.05, 0.04, 0.155), 0.115, Vector3(0.022, -0.028, -0.062))
		p = Pot.press(p, Vector3(-0.09, 0.03, -0.13), 0.1, Vector3(-0.01, 0.03, 0.045))
		return Pot.press(p, Vector3(0.03, -0.02, 0.0), 0.07, Vector3(0, 0.016, 0)))
	k.solid_cyl(0.15, 0.065, PAN + Vector3(0, -0.004, 0))
	k.solid_box(Vector3(0.34, 0.035, 0.035), Vector3(0.17, 0.045, 0), Vector3(0, 0, 13))
	k.center_of_mass(Vector3(-0.08, 0, 0))
	k.grip_a(Vector3(0.2, 0.054, 0), Vector3(-1, -0.22, 0), Vector3(0, -1, 0))

static func _bowl(k: PropKit, bend: Callable, round := Vector2(0, 360), ragged := Vector2.ZERO, o := AT) -> void:
	Pot.turned(k, [Vector2(0.112, -0.034), Vector2(0.157, 0.028)], round, 0.0, STEEL, {"sub": 4}.merged(SHINE).merged(o), ragged, bend)
	Pot.turned(k, [Vector2(0.151, 0.03), Vector2(0.112, -0.016), Vector2(0.0, -0.016)], round, 0.0, IRON.lightened(0.05), {"sub": 7, "rough": 0.42}.merged(o), ragged * 0.6, bend)
	Pot.hoop(k, 0.154, 0.0085, 0.028, round, STEEL.lightened(0.3), SHINE.merged(o), bend)

static func _handle(k: PropKit, at: Vector3) -> void:
	k.rod(at + Vector3(0.016, 0.008, 0), at + Vector3(0.09, 0.028, 0), 0.016, STEEL, {"top": 0.013, "metal": 0.7, "rough": 0.3})
	k.rod(at + Vector3(0.075, 0.024, 0), at + Vector3(0.1, 0.031, 0), 0.02, IRON)
	k.rod(at + Vector3(0.095, 0.03, 0), at + Vector3(0.2, 0.055, 0), 0.016, WOOD, {"top": 0.02, "rough": 0.5})
	k.rod(at + Vector3(0.195, 0.054, 0), at + Vector3(0.29, 0.074, 0), 0.02, WOOD, {"top": 0.017, "rough": 0.5})
	k.ball(0.019, at + Vector3(0.29, 0.074, 0), WOOD, {"rough": 0.5})
	k.ring(0.026, 0.012, at + Vector3(0.325, 0.08, 0), STEEL, {"metal": 0.7, "rough": 0.3, "rot": Vector3(0, 0, 12)})

static func build_broken(k: PropKit) -> void:
	# cast metal does not bend, it cracks: across the middle
	for c: Array in [[Vector2(95, 262), Vector3(-0.17, 0, 0), Vector3(0, 0, 9)], [Vector2(-88, 20), Vector3(-0.12, 0.0, 0.035), Vector3(8, 6, -6)], [Vector2(24, 88), Vector3(-0.08, 0.01, 0.06), Vector3(-12, 22, 0)]]:
		Pot.loose(k, c[1], c[2], func(p: PropKit) -> void:
			_bowl(p, Callable(), c[0], Vector2(0.0, 0.07), {})
			Pot.turned(p, [Vector2(0.0, -0.034), Vector2(0.112, -0.034)], c[0], 0.0, STEEL.darkened(0.3), {"sub": 4, "rough": 0.4}, Vector2(0.0, 0.05)))
	Pot.loose(k, Vector3(0.12, -0.03, 0.02), Vector3(0, 16, -12), func(p: PropKit) -> void: _handle(p, Vector3(-0.17, -0.04, 0)))
	for i in 3:
		Pot.loose(k, [Vector3(-0.02, -0.03, 0.17), Vector3(0.05, -0.03, -0.12), Vector3(-0.3, -0.03, 0.15)][i], Vector3(90, 50 * i, 0), func(p: PropKit) -> void:
			Pot.plate(p, Pot.blot(Vector2(0.034, 0.024), 5, 0.4, i * 7.0), 0.009, IRON.lightened(0.05), {"rough": 0.42}))
