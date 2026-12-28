extends RefCounted
const BITE := 0.95
const SHOVE := 1.1
const MAT := Defs.Mat.PLASTIC
const Bits := preload("res://props/paint_bucket/build.gd")
const SHELL := Color(0.9, 0.9, 0.88)
const DARK := Color(0.12, 0.13, 0.15)
const BLUE := Color(0.1, 0.45, 0.8)
const BOTTLE := Color(0.45, 0.75, 0.9)

## Stands with its bottle to +Z. Pointed at somebody the spout goes where the palm behind it points.
static func build(k: PropKit) -> void:
	foot(k)
	k.stack(1)
	k.box(Vector3(0.09, 0.36, 0.075), Vector3(0, -0.02, -0.055), SHELL, {"bevel": 0.025, "rough": 0.3})
	k.stack(2)
	k.cyl(0.03, 0.016, Vector3(0, 0.212, 0.02), BLUE)
	k.cyl(0.042, 0.19, Vector3(0, -0.085, 0.055), BOTTLE, {"rough": 0.1})
	k.main()
	head(k)
	k.cyl(0.042, 0.06, Vector3(0, 0.04, 0.055), BOTTLE, {"top": 0.018, "rough": 0.1})
	k.cyl(0.02, 0.06, Vector3(0, 0.1, 0.055), DARK)
	k.nozzle(Vector3(0, 0.165, 0.135), Vector3(0, 0, 1))
	k.wear()             # a hole in the bottle, the button knocked half in, and cracks over the shell
	Bits.swept(k, wall(-0.18, 0.011), deg_to_rad(-5.0), deg_to_rad(265.0), BOTTLE, {"rough": 0.1}, 0.45, Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.055)))
	k.cyl(0.035, 0.19, Vector3(0, -0.085, 0.055), Color(0.1, 0.25, 0.38), {"rough": 0.4})
	k.cyl(0.034, 0.004, Vector3(0, 0.2085, 0.02), DARK)
	k.cyl(0.029, 0.016, Vector3(-0.004, 0.209, 0.022), BLUE, {"rot": Vector3(14, 0, 22)})
	Bits.crack(k, Bits.zigzag(Vector3(-0.045, 0.1, -0.055), Vector3(-0.045, -0.14, -0.05), Vector3.LEFT, 5, 0.012), [Vector3.LEFT], 0.022, DARK)
	Bits.crack(k, Bits.zigzag(Vector3(-0.045, 0.02, -0.045), Vector3(-0.045, -0.07, -0.08), Vector3.LEFT, 2, 0.007), [Vector3.LEFT], 0.013, DARK)
	Bits.crack(k, Bits.zigzag(Vector3(-0.0575, 0.195, 0.01), Vector3(-0.0575, 0.14, -0.06), Vector3.LEFT, 3, 0.009), [Vector3.LEFT], 0.02, DARK)
	k.solid_box(Vector3(0.13, 0.42, 0.13), Vector3(0, 0, -0.03))
	k.solid_box(Vector3(0.11, 0.28, 0.1), Vector3(0, -0.07, 0.07))
	k.grip_a(Vector3(0, -0.01, -0.085), Vector3(0, 1, 0), Vector3(0, 0, 1))

## Of the bottle, cut through: with points enough for the edge to be ragged.
static func wall(low: float, high: float) -> Array[Vector2]:
	var line: Array[Vector2] = []
	var n := maxi(roundi((high - low) / 0.02), 2)
	for i in n + 1:
		line.append(Vector2(0.042, lerpf(low, high, float(i) / n)))
	for i in n + 1:
		line.append(Vector2(0.036, lerpf(high, low, float(i) / n)))
	return line

static func foot(k: PropKit) -> void:
	k.box(Vector3(0.13, 0.03, 0.23), Vector3(0, -0.2, 0.02), DARK, {"bevel": 0.012})
	k.cyl(0.043, 0.025, Vector3(0, -0.17, 0.055), DARK)

static func head(k: PropKit) -> void:
	k.box(Vector3(0.115, 0.075, 0.2), Vector3(0, 0.17, 0.0), SHELL, {"bevel": 0.028, "rough": 0.3})
	k.rod(Vector3(0, 0.165, 0.09), Vector3(0, 0.165, 0.135), 0.015, DARK, {"top": 0.011, "metal": 0.4})

static func build_broken(k: PropKit) -> void:
	Bits.loose(k, Vector3(-0.12, -0.27, 0.08), Vector3(12, -50, 18), func(o: PropKit) -> void:
		head(o)
		o.cyl(0.03, 0.016, Vector3(0, 0.212, 0.02), BLUE))
	Bits.loose(k, Vector3(0.1, 0.0, -0.04), Vector3(0, 35, 6), foot)
	for s in 2:           # the column, snapped across
		var line: Array[Vector2] = [Vector2(-0.045, -0.19), Vector2(0.045, -0.19), Vector2(0.045, 0.02), Vector2(0.015, -0.01), Vector2(-0.01, 0.03), Vector2(-0.045, -0.005)]
		if s:
			line = [Vector2(-0.045, 0.15), Vector2(-0.045, 0.005), Vector2(-0.01, 0.04), Vector2(0.015, 0.0), Vector2(0.045, 0.03), Vector2(0.045, 0.15)]
		Bits.loose(k, Vector3(-0.08, -0.22, -0.13) if s else Vector3(0.08, -0.05, -0.12), Vector3(-80, 65, 0) if s else Vector3(-70, -30, 0), func(o: PropKit) -> void:
			Bits.slab(o, line, 0.07, SHELL, {"rough": 0.3})
			o.box(Vector3(0.06, 0.1, 0.05), Vector3(0, 0.09 if s else -0.12, 0), SHELL.darkened(0.2)))
	Bits.loose(k, Vector3(0.0, -0.2, 0.1), Vector3(80, 60, 0), func(o: PropKit) -> void:       # the shoulder and neck of the bottle
		o.cyl(0.042, 0.06, Vector3(0, 0.04, 0.055), BOTTLE, {"top": 0.018, "rough": 0.1})
		o.cyl(0.02, 0.06, Vector3(0, 0.1, 0.055), DARK)
		Bits.jagged(o, 0.042, -0.012, [0.02, 0.05, 0.015, 0.06, 0.02, 0.045, 0.01, 0.04], BOTTLE, {"rough": 0.1}, Transform3D(Basis(Vector3.RIGHT, PI), Vector3(0, 0, 0.055))))
	Bits.loose(k, Vector3(0.07, -0.1, 0.08), Vector3(75, -40, 0), func(o: PropKit) -> void:
		Bits.jagged(o, 0.042, -0.18, [-0.07, -0.12, -0.06, -0.1, -0.13, -0.08, -0.12, -0.09], BOTTLE, {"rough": 0.1})
		o.cyl(0.041, 0.006, Vector3(0, -0.177, 0), BOTTLE.darkened(0.3)))
	for i in 3:
		Bits.loose(k, [Vector3(-0.06, -0.12, 0.13), Vector3(0.16, -0.12, 0.06), Vector3(-0.17, -0.12, -0.03)][i], [Vector3(80, 0, 0), Vector3(70, 70, 0), Vector3(80, 140, 0)][i], func(o: PropKit) -> void:
			Bits.swept(o, wall(-0.05, 0.03), -0.7, 0.6, BOTTLE, {"rough": 0.1}, 0.5))
