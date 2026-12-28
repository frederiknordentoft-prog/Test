extends RefCounted
const BITE := 0.95
const SHOVE := 1.15
const MAT := Defs.Mat.METAL
const Bits := preload("res://props/stand_mixer/build.gd")
const STEEL := Color(0.72, 0.75, 0.8)
const PINK := Color(0.95, 0.33, 0.52)
const BERRY := Color(0.85, 0.05, 0.07)
const LEAF := Color(0.2, 0.55, 0.15)
const LABEL := Color(1.0, 0.95, 0.84)
const CREAM := Color(0.97, 0.92, 0.82)
const RIPPLE := Color(0.9, 0.42, 0.52)
const DARK := Color(0.13, 0.12, 0.14)
const SPOUT := Vector3(0, 0.17, 0.985)     ## the way the spout points
const LEVER := [Vector3(0, 0.168, 0.02), Vector3(0, 0.18, -0.045), Vector3(0, 0.165, -0.09), Vector3(0, 0.12, -0.115), Vector3(0, 0.06, -0.12)]
const TIP := Vector3(0, 0.165, 0.135)      ## where the cream begins

## A litre of whipped cream: pink head, the spout out to +Z with a big swirl on it, the lever down the back, the
## gas cartridge out to the side, strawberries all the way round.
static func build(k: PropKit) -> void:
	k.cyl(0.066, 0.024, Vector3(0, -0.198, 0), PINK, {"rough": 0.4})
	k.cyl(0.063, 0.23, Vector3(0, -0.075, 0), STEEL, {"metal": 0.5, "rough": 0.3})
	k.cyl(0.063, 0.06, Vector3(0, 0.07, 0), STEEL, {"top": 0.04, "metal": 0.5, "rough": 0.3})
	# the head
	k.cyl(0.05, 0.034, Vector3(0, 0.112, 0), PINK, {"rough": 0.4})
	k.cyl(0.044, 0.04, Vector3(0, 0.147, 0), PINK, {"top": 0.03, "rough": 0.4})
	k.rod(Vector3(0, 0.142, 0.025), TIP - SPOUT * 0.03, 0.02, STEEL, {"metal": 0.5, "rough": 0.3})
	k.rod(TIP - SPOUT * 0.045, TIP + SPOUT * 0.01, 0.03, PINK, {"top": 0.022, "rough": 0.4})
	k.rod(Vector3(-0.035, 0.13, 0), Vector3(-0.075, 0.13, 0), 0.026, PINK, {"rough": 0.4})
	k.rod(Vector3(-0.07, 0.13, 0), Vector3(-0.135, 0.13, 0), 0.021, STEEL, {"metal": 0.5, "rough": 0.3})
	k.ball(0.021, Vector3(-0.135, 0.13, 0), STEEL, {"metal": 0.5, "rough": 0.3})
	swirl(k)
	k.stack(1)
	for i in 3:
		berry(k, Basis(Vector3.UP, deg_to_rad(62.0 + 90.0 * i)))
	# whole until the last blow
	k.stack(2)
	k.cyl(0.066, 0.13, Vector3(0, -0.108, 0), LABEL)
	berry(k, Basis(Vector3.UP, deg_to_rad(-28.0)))
	lever(k, LEVER)
	k.main()
	k.nozzle(TIP + SPOUT * 0.04, Vector3(0, 0, 1))
	k.wear()
	# the label half torn off, the can cracked from the shoulder down with a dent in it, the lever bent, and it leaks
	var on := Bits.lathe(Transform3D.IDENTITY, [Vector2(0.0655, -0.043), Vector2(0.0655, -0.173)])
	Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(0.045, 0.0), Vector2(0.37, 0.0), Vector2(0.37, 0.13), Vector2(0.02, 0.13), Vector2(0.055, 0.07)]), 0.007, 3, 0.02), on, LABEL, {}, 0.02)
	Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(-0.044, 0.13), Vector2(-0.044, 0.085), Vector2(-0.01, 0.1), Vector2(0.03, 0.128)]), 0.004, 5, 0.02), on, LABEL, {}, 0.02)
	k.ball(0.03, Vector3(0.036, -0.112, 0.045), BERRY, {"squash": Vector3(0.8, 1.1, 0.7), "rot": Vector3(0, 40, 0), "rough": 0.4})
	k.box(Vector3(0.016, 0.034, 0.018), Vector3(0.042, -0.075, 0.052), LEAF, {"rot": Vector3(0, 40, -30)})
	var can := Bits.lathe(Transform3D.IDENTITY, [Vector2(0.041, 0.1), Vector2(0.0635, 0.04), Vector2(0.0635, -0.19)])
	Bits.sheet(k, Bits.blob(0.026, 0.3, 4, Vector2(-0.018, 0.145), Vector2(0.9, 1.2)), can, STEEL.darkened(0.55), {"rough": 0.5}, 0.015)
	for c: Array in [[Vector2(0.03, 0.01), Vector2(-0.01, 0.07), Vector2(-0.018, 0.14), Vector2(0.0, 0.215)], [Vector2(-0.01, 0.07), Vector2(-0.06, 0.1)], [Vector2(-0.018, 0.14), Vector2(-0.065, 0.17)]]:
		Bits.crack(k, can, c, 0.0045, DARK)
	lever(k, [LEVER[0], LEVER[1], Vector3(0.03, 0.2, -0.08), Vector3(0.075, 0.195, -0.095), Vector3(0.095, 0.15, -0.11)])
	for d: Array in [[-0.055, 0.052, 0.022], [-0.062, 0.02, 0.015], [-0.05, -0.198, 0.03]]:
		k.ball(d[2], Vector3(d[0], d[1], 0.03), CREAM, {"squash": Vector3(1, 1.2, 0.8), "rough": 0.9})
	k.solid_cyl(0.064, 0.3, Vector3(0, -0.06, 0))
	k.solid_box(Vector3(0.06, 0.09, 0.24), Vector3(0, 0.145, 0.02))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(0, -0.02, -0.06), Vector3(0, 1, 0), Vector3(0, 0, 1))

static func lever(k: PropKit, at: Array) -> void:
	for i in at.size() - 1:
		k.rod(at[i], at[i + 1], 0.013, STEEL, {"metal": 0.5, "rough": 0.3})
		k.ball(0.013, at[i + 1], STEEL, {"metal": 0.5, "rough": 0.3})

## The cream on the spout: coil upon coil to a point, strawberry in the folds.
static func swirl(k: PropKit, at := TIP) -> void:
	var lean := 80.0
	for c: Array in [[0.0, 0.064, 0.042, 7.0], [0.029, 0.053, 0.038, -7.0], [0.056, 0.04, 0.034, 7.0], [0.08, 0.026, 0.025, -7.0]]:
		k.ring(c[1], c[2], at + SPOUT * (0.016 + c[0]), CREAM, {"rot": Vector3(lean + c[3], 0, 0), "rough": 0.9})
	k.rod(at + SPOUT * 0.012, at + SPOUT * 0.1, 0.058, RIPPLE, {"top": 0.016, "rough": 0.8})
	k.rod(at + SPOUT * 0.09, at + SPOUT * 0.125, 0.017, CREAM, {"top": 0.003, "rough": 0.9})

static func berry(k: PropKit, b: Basis, up := 0.0) -> void:
	var turn := rad_to_deg(b.get_euler().y)
	k.ball(0.035, b * Vector3(0, up - 0.1, 0.053), BERRY, {"squash": Vector3(1.05, 0.85, 0.65), "rot": Vector3(0, turn, 0), "rough": 0.4})
	k.ball(0.035, b * Vector3(0, up - 0.12, 0.053), BERRY, {"squash": Vector3(0.65, 1.15, 0.6), "rot": Vector3(0, turn, 0), "rough": 0.4})
	for d: Vector2 in [Vector2(-0.017, -0.1), Vector2(0.017, -0.1), Vector2(0, -0.125)]:
		k.box(Vector3(0.006, 0.009, 0.008), b * Vector3(d.x, up + d.y, 0.074), LABEL, {"rot": Vector3(0, turn, 0), "rough": 0.8})
	for s: float in [-1.0, 0.0, 1.0]:
		k.box(Vector3(0.016, 0.036, 0.018), b * Vector3(s * 0.016, up - 0.069, 0.067), LEAF, {"rot": Vector3(0, turn, -52.0 * s), "rough": 0.8})

static func build_broken(k: PropKit) -> void:
	# the can torn across, its head with the spout, the swirl of cream, lever, cartridge and strawberries
	Bits.chunk(k, Vector3(0.13, 0.15, 0.13), Vector3(-0.1, -0.02, 0.07), Vector3(-34, 0, 14), func(c: PropKit) -> void:
		c.cyl(0.066, 0.024, Vector3(0, -0.075, 0), PINK, {"rough": 0.4})
		Bits.turned(c, PackedVector2Array([Vector2(0.066, -0.07), Vector2(0.066, 0.04), Vector2(0.058, 0.04), Vector2(0.058, -0.07)]), 0.0, TAU, LABEL)
		c.cyl(0.058, 0.004, Vector3(0, -0.04, 0), DARK)
		for i in 9:
			var a := TAU * i / 9.0
			c.rod(Vector3(sin(a) * 0.058, 0.03, cos(a) * 0.058), Vector3(sin(a) * 0.066, 0.046 + 0.01 * (i % 3), cos(a) * 0.066), 0.02, LABEL if i % 2 else STEEL, {"top": 0.002})
		for i in 4:
			berry(c, Basis(Vector3.UP, deg_to_rad(90.0 * i)), 0.097))
	Bits.chunk(k, Vector3(0.13, 0.1, 0.13), Vector3(0.07, 0, -0.09), Vector3(-60, 30, 0), func(c: PropKit) -> void:
		c.cyl(0.063, 0.06, Vector3(0, -0.03, 0), STEEL, {"top": 0.04, "metal": 0.5, "rough": 0.3})
		c.cyl(0.05, 0.034, Vector3(0, 0.012, 0), PINK, {"rough": 0.4})
		c.cyl(0.044, 0.04, Vector3(0, 0.047, 0), PINK, {"top": 0.03, "rough": 0.4})
		c.rod(Vector3(0, 0.05, 0.02), Vector3(0, 0.06, 0.11), 0.03, PINK, {"top": 0.022, "rough": 0.4})
		c.rod(Vector3(0, 0.06, 0.1), Vector3(0, 0.062, 0.13), 0.016, STEEL, {"metal": 0.5, "rough": 0.3}))
	Bits.chunk(k, Vector3(0.12, 0.12, 0.12), Vector3(0.15, 0.0, 0.1), Vector3(-50, 30, 0), func(c: PropKit) -> void: swirl(c, SPOUT * -0.06))
	Bits.chunk(k, Vector3(0.05, 0.12, 0.16), Vector3(-0.12, 0.0, -0.13), Vector3(0, 40, 90), func(c: PropKit) -> void:
		lever(c, LEVER.map(func(p: Vector3) -> Vector3: return p - Vector3(0, 0.13, -0.05))))
	Bits.chunk(k, Vector3(0.1, 0.045, 0.045), Vector3(0.0, -0.03, 0.2), Vector3(0, 30, 0), func(c: PropKit) -> void:
		c.rod(Vector3(-0.045, 0, 0), Vector3(0.035, 0, 0), 0.021, STEEL, {"metal": 0.5, "rough": 0.3})
		c.ball(0.021, Vector3(-0.045, 0, 0), STEEL, {"metal": 0.5, "rough": 0.3})
		c.rod(Vector3(0.03, 0, 0), Vector3(0.055, 0, 0), 0.026, PINK, {"rough": 0.4}))
	for i in 3:
		Bits.chunk(k, Vector3(0.06, 0.03, 0.06), Vector3([0.24, 0.02, -0.02][i], -0.03, [0.0, 0.1, -0.2][i]), Vector3(0, 50 * i, 0), func(c: PropKit) -> void:
			for j in 4:
				c.ball(0.028 - 0.005 * j, Vector3(0.018 * j - 0.02, 0.0, 0.01 * (j % 2)), CREAM, {"squash": Vector3(1, 0.7, 1), "rough": 0.9}))
