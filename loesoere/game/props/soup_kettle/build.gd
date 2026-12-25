extends RefCounted
const BITE := 0.95
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"soup_kettle_ladle"]
const Bits := preload("res://props/stand_mixer/build.gd")
const LADLE := preload("res://props/soup_kettle_ladle/build.gd")
const BLACK := Color(0.09, 0.09, 0.1)
const STEEL := Color(0.78, 0.79, 0.8)
const SOUP := Color(0.95, 0.4, 0.05)
const CREAM := Color(0.98, 0.94, 0.82)
const PARSLEY := Color(0.2, 0.5, 0.12)
const LABEL := Color(0.96, 0.9, 0.74)
const CHIP := Color(0.55, 0.56, 0.58)
const UP := Vector3(0, 0.75, 0.66)     ## the way the thumbs point: so the soup is level when he has it before him
## Its side from the soup out over the rim and down.
const SIDE := [Vector2(0.155, 0.057), Vector2(0.172, 0.0695), Vector2(0.186, 0.062), Vector2(0.1905, 0.048), Vector2(0.18, 0.03), Vector2(0.187, -0.025), Vector2(0.187, -0.115), Vector2(0.143, -0.205)]
const RED := Color(0.8, 0.12, 0.08)

## The black electric kettle of the lunch buffet, its lid tipped back and the ladle in the soup.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.cyl(0.135, 0.045, Vector3(0, -0.225, 0), Color(0.3, 0.31, 0.33))
	k.cyl(0.14, 0.09, Vector3(0, -0.16, 0), BLACK, {"top": 0.185, "rough": 0.4})
	k.cyl(0.185, 0.09, Vector3(0, -0.07, 0), BLACK, {"rough": 0.4})
	k.cyl(0.185, 0.06, Vector3(0, 0.005, 0), BLACK, {"top": 0.17, "rough": 0.4})
	k.cyl(0.176, 0.03, Vector3(0, 0.035, 0), STEEL, {"metal": 0.6, "rough": 0.3})
	k.ring(0.188, 0.034, Vector3(0, 0.05, 0), STEEL, {"metal": 0.6, "rough": 0.3})
	k.cyl(0.156, 0.01, Vector3(0, 0.05, 0), SOUP, {"rough": 0.35})
	# cream, parsley and carrot on top of it
	k.ring(0.075, 0.022, Vector3(-0.045, 0.052, 0.03), CREAM)
	k.ball(0.02, Vector3(-0.045, 0.054, 0.03), CREAM, {"squash": Vector3(1, 0.4, 1)})
	for i in 5:
		var a := 1.1 + i * 1.3
		k.box(Vector3(0.03, 0.012, 0.022), Vector3(sin(a) * 0.115, 0.058, cos(a) * 0.115), PARSLEY, {"rot": Vector3(0, 55 * i, 0), "rough": 0.8})
	LADLE.ladle(k, Vector3(0.05, 0.03, 0.0), Vector3(0.17, 0.27, 0.05))
	# the lid, tipped back on two arms from the hinge
	var lid := Transform3D(Basis(Vector3.RIGHT, deg_to_rad(-104.0)), Vector3(0, 0.215, -0.24))
	Bits.turned(k, PackedVector2Array([Vector2(0, 0.0), Vector2(0.12, -0.012), Vector2(0.172, -0.045), Vector2(0.172, -0.058), Vector2(0.115, -0.03), Vector2(0, -0.02)]), 0.0, TAU, STEEL, {"metal": 0.6, "rough": 0.3}, Transform3D(lid.basis * Basis(Vector3.RIGHT, PI), lid.origin))
	k._put(_ring(0.176, 0.02), lid * Transform3D(Basis.IDENTITY, Vector3(0, 0.05, 0)), STEEL.lightened(0.4), {"metal": 0.3, "rough": 0.3})
	k._put(_ring(0.105, 0.012), lid * Transform3D(Basis.IDENTITY, Vector3(0, 0.02, 0)), STEEL.darkened(0.35), {"metal": 0.3, "rough": 0.3})
	k.box(Vector3(0.13, 0.05, 0.05), Vector3(0, 0.04, -0.2), BLACK, {"rough": 0.8})
	for x: float in [0.045, -0.045]:
		k.rod(Vector3(x, 0.045, -0.2), lid * Vector3(x, 0.034, 0.08), 0.011, BLACK, {"rough": 0.6})
		k.ball(0.017, lid * Vector3(x, 0.03, 0.07), BLACK, {"rough": 0.6})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.034, 0.12), Vector3(s * 0.205, -0.02, 0), BLACK, {"bevel": 0.012, "rough": 0.8})
		k.box(Vector3(0.034, 0.036, 0.19), Vector3(s * 0.234, -0.02, 0), RED, {"bevel": 0.012, "rough": 0.8})
	label(k, Vector3(-0.02, -0.075, 0.18))
	k.cyl(0.026, 0.03, Vector3(0.105, -0.075, 0.155), STEEL, {"rot": Vector3(90, 34, 0), "metal": 0.6, "rough": 0.3})
	k.wear()
	# boiled over: it has run down over the rim; enamel knocked off, and cracks from there
	var on := Bits.lathe(Transform3D.IDENTITY, SIDE)
	for d: Array in [[-0.12, 0.05, 0.2, 3], [0.075, 0.036, 0.13, 7], [0.16, 0.045, 0.23, 5]]:
		var run := PackedVector2Array([Vector2(-1.0, 0.0), Vector2(1.0, 0.0), Vector2(1.15, 0.2), Vector2(0.6, 0.42), Vector2(0.5, 0.6), Vector2(0.72, 0.85), Vector2(0.45, 1.0), Vector2(0.05, 0.96), Vector2(-0.1, 0.7), Vector2(-0.3, 0.52), Vector2(-0.55, 0.62), Vector2(-0.85, 0.5), Vector2(-1.1, 0.22)])
		for i in run.size():
			run[i] = Vector2(d[0], 0) + run[i] * Vector2(d[1], d[2])
		Bits.sheet(k, run, on, SOUP, {"rough": 0.3}, 0.02)
		k.ball(0.014, on.call(run[6].lerp(run[7], 0.5) - Vector2(0, 0.015)), SOUP, {"squash": Vector3(1.2, 1.5, 0.8), "rough": 0.3})
	Bits.sheet(k, Bits.blob(0.03, 0.4, 4, Vector2(0.24, 0.14)), on, CHIP, {}, 0.015)
	Bits.sheet(k, Bits.blob(0.024, 0.4, 6, Vector2(-0.21, 0.17)), on, CHIP, {}, 0.015)
	Bits.crack(k, on, [Vector2(0.24, 0.02), Vector2(0.23, 0.14), Vector2(0.2, 0.25)], 0.005, CHIP)
	Bits.crack(k, on, [Vector2(-0.24, 0.02), Vector2(-0.21, 0.16), Vector2(-0.25, 0.25)], 0.005, CHIP)
	Bits.crack(k, Bits.lathe(lid * Transform3D(Basis.IDENTITY, Vector3(0, 0.038, 0)), []), [Vector2(-0.12, -0.06), Vector2(-0.02, 0.0), Vector2(0.06, -0.1)], 0.005, BLACK)
	for i in 4:
		k.ball(0.016 + 0.005 * (i % 2), lid * Vector3(-0.08 + 0.05 * i, 0.03, 0.02 + 0.05 * (i % 2)), SOUP, {"squash": Vector3(1, 0.8, 0.35), "rough": 0.3})
	k.solid_cyl(0.18, 0.31, Vector3(0, -0.09, 0))
	k.solid_box(Vector3(0.3, 0.3, 0.05), Vector3(0, 0.22, -0.22), Vector3(-14, 0, 0))
	k.solid_box(Vector3(0.48, 0.05, 0.12), Vector3(0, -0.02, 0))
	k.center_of_mass(Vector3(0, -0.08, 0))
	k.grip_a(Vector3(-0.232, -0.02, 0), UP, Vector3(1, 0, 0))
	k.grip_b(Vector3(0.232, -0.02, 0), UP, Vector3(-1, 0, 0))
	k.part(1, Vector3(0.12, 0.15, 0.04), Vector3(0, 0, -28))

static func label(k: PropKit, at: Vector3) -> void:
	# a bowl that steams
	k.box(Vector3(0.17, 0.13, 0.02), at + Vector3(0, 0, 0), LABEL, {"bevel": 0.006, "rough": 0.8})
	k.box(Vector3(0.1, 0.026, 0.02), at + Vector3(0, -0.015, 0.005), RED, {"bevel": 0.004, "rough": 0.8})
	k.box(Vector3(0.06, 0.024, 0.02), at + Vector3(0, -0.037, 0.005), RED, {"bevel": 0.004, "rough": 0.8})
	for i in 3:
		k.box(Vector3(0.016, 0.04, 0.02), at + Vector3(-0.032 + 0.032 * i, 0.03, 0.005), RED, {"rot": Vector3(0, 0, -16), "bevel": 0.004, "rough": 0.8})

static func _ring(outer: float, thick: float) -> TorusMesh:
	var m := TorusMesh.new()
	m.outer_radius = outer
	m.inner_radius = outer - thick
	m.rings = 24
	m.ring_segments = 10
	return m

static func build_broken(k: PropKit) -> void:
	# the pot in three curved parts with its rim, the bottom, the lid, the soup in a pool, the label and a handle; the ladle
	# is what he is left with
	var wall := PackedVector2Array([Vector2(0.14, -0.1), Vector2(0.185, -0.02), Vector2(0.185, 0.07), Vector2(0.17, 0.12), Vector2(0.158, 0.12), Vector2(0.173, 0.07), Vector2(0.173, -0.015), Vector2(0.13, -0.095)])
	for i in 3:
		var a := TAU * i / 3.0 + 0.3
		Bits.chunk(k, Vector3(0.28, 0.2, 0.08), Vector3(sin(a) * 0.24, 0, cos(a) * 0.21), Vector3(-24, rad_to_deg(a), 0), func(c: PropKit) -> void:
			var xf := Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.15))
			Bits.turned(c, wall, -0.95, 0.95, BLACK, {"rough": 0.4}, xf)
			Bits.turned(c, PackedVector2Array([Vector2(0.154, 0.115), Vector2(0.188, 0.115), Vector2(0.192, 0.13), Vector2(0.18, 0.146), Vector2(0.162, 0.146), Vector2(0.15, 0.13)]), -0.95, 0.95, STEEL, {"metal": 0.6, "rough": 0.3}, xf)
			if i == 0:
				label(c, Vector3(0, 0.025, 0.03))
			else:
				c.box(Vector3(0.12, 0.034, 0.05), Vector3(0, 0.05, 0.045), BLACK, {"bevel": 0.012, "rough": 0.8})
				c.box(Vector3(0.19, 0.036, 0.034), Vector3(0, 0.05, 0.075), RED, {"bevel": 0.012, "rough": 0.8}))
	Bits.chunk(k, Vector3(0.32, 0.03, 0.32), Vector3(0.36, -0.06, -0.24), Vector3(12, 0, 6), func(c: PropKit) -> void:
		c.cyl(0.172, 0.014, Vector3.ZERO, STEEL, {"metal": 0.6, "rough": 0.3})
		c.cyl(0.15, 0.03, Vector3(0, 0.02, 0), STEEL.darkened(0.12), {"top": 0.07, "metal": 0.6, "rough": 0.3})
		c.ring(0.176, 0.02, Vector3.ZERO, STEEL.lightened(0.4), {"metal": 0.3, "rough": 0.3})
		c.cyl(0.02, 0.03, Vector3(0, 0.045, 0), BLACK)
		c.ball(0.03, Vector3(0, 0.065, 0), BLACK))
	Bits.chunk(k, Vector3(0.3, 0.03, 0.26), Vector3(0.02, -0.09, 0.02), Vector3(0, 25, 0), func(c: PropKit) -> void:
		Bits.slab(c, Bits.blob(0.17, 0.22, 12), -0.012, 0.012, SOUP, {"rough": 0.3})
		c.ring(0.075, 0.022, Vector3(-0.03, 0.012, 0.02), CREAM)
		c.ball(0.02, Vector3(-0.03, 0.012, 0.02), CREAM, {"squash": Vector3(1, 0.4, 1)})
		for i in 4:
			c.box(Vector3(0.03, 0.012, 0.022), Vector3(sin(i * 1.5 + 0.6) * 0.115, 0.015, cos(i * 1.5 + 0.6) * 0.1), PARSLEY, {"rot": Vector3(0, 55 * i, 0)}))
