extends RefCounted
const BITE := 1.25
const MAT := Defs.Mat.GLASS
const BREAKS: Array[StringName] = [&"glass_neck"]
const ROUND := true
const Pot := preload("res://props/stock_pot/build.gd")
const GLASS := Color(0.16, 0.4, 0.24)        ## the glass_neck's
const WINE := Color(0.1, 0.33, 0.17)         ## from above it is all one sees of it in his hand: darker it was a hole
const FOIL := Color(0.55, 0.05, 0.12)
const CORK := Color(0.82, 0.62, 0.38)
const LABEL := Color(0.95, 0.92, 0.82)
const GOLD := Color(0.8, 0.6, 0.2)
const PALE := Color(0.9, 0.82, 0.4)         ## what is in it: white wine, for red on a floor is blood
const SHINE := {"rough": 0.08}
const ALL := Vector2(0, 360)

## Round, dark and high-shouldered, with a red foil and the cork half out. Held by the neck.
static func build(k: PropKit) -> void:
	Pot.turned(k, [Vector2(0.0, -0.177), Vector2(0.036, -0.177), Vector2(0.0415, -0.165), Vector2(0.0415, -0.018)], ALL, 0.0, WINE, SHINE)
	k.stack(1)
	Pot.turned(k, [Vector2(0.031, 0.058), Vector2(0.0175, 0.079)], ALL, 0.0, GLASS.darkened(0.1), SHINE)
	k.stack(2)
	_shoulder(k, ALL)
	k.wear()                                                    # a hole in the shoulder at two sides, the wine behind it, and fine cracks away from it
	k.cyl(0.0385, 0.05, Vector3(0, 0.0, 0), PALE, {"rough": 0.2})
	Pot.turned(k, [Vector2(0.0385, 0.025), Vector2(0.038, 0.035), Vector2(0.031, 0.056), Vector2(0.024, 0.066)], ALL, 0.0, WINE, SHINE)
	for c: Array in [[Vector2(-52, 82), Vector2(-66, 94)], [Vector2(124, 254), Vector2(112, 270)]]:
		_shoulder(k, c[0], Vector2(0.0, 0.16), {}, c[1])
	for c: Array in [[-50.0, 0.0, 0.024], [-112.0, -160.0, 0.0], [84.0, 42.0, 0.004], [124.0, 172.0, 0.026]]:
		var last := Vector3.ZERO
		for i in 5:
			var a := deg_to_rad(lerpf(c[0], c[1], i / 4.0))
			var at := Vector3(sin(a) * 0.0415, lerpf(0.012, c[2], i / 4.0) + (0.007 if i % 2 else -0.004), cos(a) * 0.0415)
			if i > 0:
				k.rod(last, at, 0.0016, GLASS.lightened(0.45))
			last = at
	k.main()
	k.cyl(0.0175, 0.03, Vector3(0, 0.094, 0), GLASS, {"rough": 0.08})
	k.cyl(0.0195, 0.052, Vector3(0, 0.132, 0), FOIL, {"top": 0.0185, "metal": 0.3, "rough": 0.35})
	k.ring(0.0245, 0.012, Vector3(0, 0.152, 0), FOIL.lightened(0.12), {"metal": 0.3, "rough": 0.35})
	k.cyl(0.0125, 0.026, Vector3(0, 0.17, 0), CORK, {"top": 0.0145, "rough": 1.0})
	for turn: float in [0.0, 180.0]:
		_label(k, Vector2(turn - 90, turn + 90))
	k.solid_cyl(0.043, 0.23, Vector3(0, -0.06, 0))
	k.solid_cyl(0.024, 0.12, Vector3(0, 0.115, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(0, 0.112, 0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, 0.045, 0), Vector3(180, 0, 0))

static func _shoulder(k: PropKit, round: Vector2, ragged := Vector2.ZERO, o := {}, above := Vector2.ZERO) -> void:
	Pot.turned(k, [Vector2(0.0415, -0.02), Vector2(0.0415, 0.035)], round, 0.0035, GLASS.darkened(0.45), SHINE.merged({"sub": 3}).merged(o), ragged)
	Pot.turned(k, [Vector2(0.0415, 0.035), Vector2(0.034, 0.057), Vector2(0.026, 0.067)], round if above == Vector2.ZERO else above, 0.0035, GLASS.darkened(0.2), SHINE.merged({"sub": 2}).merged(o), ragged)

## The paper with its bands and, in the middle of it, a bunch of grapes.
static func _label(k: PropKit, round: Vector2, ragged := Vector2.ZERO, o := {}) -> void:
	for c: Array in [[0.0425, -0.124, -0.016, LABEL], [0.0432, -0.113, -0.083, FOIL], [0.0431, -0.0275, -0.0205, GOLD], [0.0431, -0.0805, -0.0735, GOLD]]:
		Pot.turned(k, [Vector2(c[0], c[1]), Vector2(c[0], c[2])], round, 0.0, c[3], o.merged({"sub": 5}), ragged)
	var turn := Basis(Vector3.UP, deg_to_rad((round.x + round.y) * 0.5))
	for g: Vector2 in [Vector2(-0.013, -0.042), Vector2(0, -0.041), Vector2(0.013, -0.042), Vector2(-0.007, -0.053), Vector2(0.007, -0.053), Vector2(0, -0.064)]:
		k.ball(0.0078, o.get("xf", Transform3D.IDENTITY) * (turn * Vector3(g.x, g.y, 0.041)), Color(0.34, 0.08, 0.3), {"rough": 0.4})

static func build_broken(k: PropKit) -> void:
	# the neck is a thing of its own. The bottom with splinters round it, the label on its curved glass, the collar with the cork, and the wine
	Pot.loose(k, Vector3(-0.07, -0.12, -0.03), Vector3(12, 0, 16), func(p: PropKit) -> void:
		Pot.turned(p, [Vector2(0.0, -0.047), Vector2(0.036, -0.047), Vector2(0.0415, -0.035)], ALL, 0.0, WINE, SHINE)
		Pot.turned(p, [Vector2(0.0415, 0.05), Vector2(0.0415, -0.036)], ALL, -0.004, WINE.lightened(0.1), SHINE.merged({"kept": true, "sub": 3}), Vector2(0.75, 0))
		p.cyl(0.037, 0.03, Vector3(0, -0.03, 0), PALE, {"rough": 0.15}))
	Pot.loose(k, Vector3(0.03, -0.135, 0.07), Vector3(-80, 0, 0) + Vector3(0, 24, 0), func(p: PropKit) -> void:
		var back := {"xf": Transform3D(Basis.IDENTITY, Vector3(0, 0.07, -0.03))}
		Pot.turned(p, [Vector2(0.0415, -0.14), Vector2(0.0415, 0.0)], Vector2(-85, 85), 0.0035, WINE.lightened(0.08), SHINE.merged({"sub": 5}).merged(back), Vector2(0.12, 0.12))
		_label(p, Vector2(-70, 70), Vector2(0.03, 0.1), back))
	Pot.loose(k, Vector3(0.1, -0.14, -0.06), Vector3(0, 40, 84), func(p: PropKit) -> void:
		p.cyl(0.0195, 0.046, Vector3(0, 0, 0), FOIL, {"top": 0.0185, "metal": 0.3, "rough": 0.35})
		p.ring(0.0245, 0.012, Vector3(0, 0.018, 0), FOIL.lightened(0.12), {"metal": 0.3, "rough": 0.35})
		p.cyl(0.0125, 0.05, Vector3(0, 0.032, 0), CORK, {"top": 0.0145, "rough": 1.0})
		Pot.turned(p, [Vector2(0.034, -0.06), Vector2(0.0175, -0.02)], ALL, 0.0035, GLASS, SHINE.merged({"kept": true, "sub": 2}), Vector2(0.6, 0)))
	Pot.loose(k, Vector3(0.0, -0.166, 0.02), Vector3.ZERO, func(p: PropKit) -> void: Pot.puddle(p, Vector2(0.17, 0.11), PALE, 3.0))
	for i in 4:
		Pot.loose(k, [Vector3(0.12, -0.15, 0.05), Vector3(-0.11, -0.15, 0.08), Vector3(0.01, -0.15, -0.09), Vector3(-0.03, -0.15, 0.02)][i], Vector3(-84, 80 * i, 0), func(p: PropKit) -> void:
			Pot.turned(p, [Vector2(0.0415, -0.03), Vector2(0.0415, 0.03 + 0.012 * (i % 2))], Vector2(-34, 34), 0.0035, GLASS.lightened(0.12 * (i % 2)), SHINE.merged({"sub": 2, "xf": Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.038))}), Vector2(0.45, 0.3)))
