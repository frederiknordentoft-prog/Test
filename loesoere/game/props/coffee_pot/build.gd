extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.GLASS
const COFFEE := Color(0.33, 0.21, 0.09)
const GLASS := Color(0.85, 0.94, 0.96)
const BLACK := Color(0.07, 0.07, 0.08)
const Bits := preload("res://props/plate_stack/build.gd")
const STEEL := Color(0.8, 0.82, 0.84)

## The glass one from under a coffee machine: round belly, half full, black collar with the handle on it.
static func build(k: PropKit) -> void:
	k.cyl(0.074, 0.012, Vector3(0, -0.104, 0), BLACK, {"sides": 24})
	k.cyl(0.076, 0.03, Vector3(0, -0.085, 0), COFFEE, {"top": 0.09, "sides": 24, "rough": 0.15})
	k.cyl(0.09, 0.05, Vector3(0, -0.045, 0), COFFEE, {"sides": 24, "rough": 0.15})
	k.cyl(0.09, 0.012, Vector3(0, -0.014, 0), Color(0.42, 0.21, 0.09), {"sides": 24, "top": 0.087, "rough": 0.2})
	k.cyl(0.094, 0.07, Vector3(0, 0.035, 0), GLASS, {"top": 0.062, "alpha": 0.3, "sides": 24, "rough": 0.05})
	for i in 3:
		k.box(Vector3(0.03 - 0.006 * i, 0.008, 0.006), Vector3(0.02, -0.07 + 0.028 * i, 0.092), Color.WHITE, {"bevel": 0.002, "rot": Vector3(0, 12, 0)})
	k.cyl(0.066, 0.026, Vector3(0, 0.078, 0), STEEL, {"metal": 0.6, "rough": 0.25, "sides": 24})
	k.cyl(0.062, 0.02, Vector3(0, 0.098, 0), GLASS, {"alpha": 0.5, "sides": 24})
	# the lip
	k.rod(Vector3(0.045, 0.075, 0), Vector3(0.1, 0.112, 0), 0.032, GLASS, {"top": 0.013, "alpha": 0.75, "rough": 0.05})
	_top(k)
	k.solid_cyl(0.092, 0.11, Vector3(0, -0.055, 0))
	k.solid_cyl(0.07, 0.12, Vector3(0, 0.06, 0))
	k.solid_box(Vector3(0.08, 0.19, 0.036), Vector3(-0.125, 0.01, 0))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-0.152, 0.01, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

## The lid with its thumb piece, and the handle.
static func _top(k: PropKit) -> void:
	k.cyl(0.052, 0.02, Vector3(-0.004, 0.108, 0), BLACK, {"top": 0.045})
	k.box(Vector3(0.045, 0.018, 0.03), Vector3(-0.055, 0.115, 0), BLACK, {"rot": Vector3(0, 0, -12), "rough": 0.6})
	var way: Array[Vector3] = [Vector3(-0.06, 0.08, 0), Vector3(-0.125, 0.09, 0), Vector3(-0.155, 0.06, 0), Vector3(-0.15, -0.04, 0), Vector3(-0.125, -0.07, 0)]
	for i in 4:
		k.rod(way[i], way[i + 1], 0.017, BLACK, {"rough": 0.4})
		k.ball(0.017, way[i + 1], BLACK, {"rough": 0.4})

## A piece of the belly, `wide` degrees of it.
static func _shard(k: PropKit, wide: float, low: float, high: float) -> void:
	var line := []
	for i in 7:
		var y := lerpf(low, high, i / 6.0)
		line.append([0.094 - 0.034 * pow(absf(y - 0.012) / 0.1, 2.0), y])
	Bits.sweep(k, Transform3D.IDENTITY, line, -wide * 0.5, wide * 0.5, GLASS, {"inside": GLASS, "edge": Color(0.97, 1.0, 1.0), "alpha": 0.2, "thick": 0.005, "jag": 9.0, "wave": 0.6, "rough": 0.05})

static func build_broken(k: PropKit) -> void:
	# collar, lid and handle hold together; the belly is in curved pieces round what was in it
	Bits.lump(k, Vector3(-0.06, 0.004, -0.07), Vector3(64, 25, 0), func(s: PropKit) -> void:
		s.cyl(0.066, 0.026, Vector3(0, 0.078, 0), STEEL, {"metal": 0.6, "rough": 0.25, "sides": 24})
		_top(s)
		s.rod(Vector3(0.045, 0.075, 0), Vector3(0.1, 0.112, 0), 0.032, GLASS, {"top": 0.013, "alpha": 0.75, "rough": 0.05}))
	Bits.lump(k, Vector3(0.12, 0.004, -0.03), Vector3(8, 0, 5), func(s: PropKit) -> void:        # its bottom
		s.cyl(0.074, 0.012, Vector3(0, -0.104, 0), BLACK, {"sides": 24})
		s.cyl(0.066, 0.004, Vector3(0, -0.097, 0), COFFEE, {"rough": 0.15, "sides": 24})
		Bits.sweep(s, Transform3D.IDENTITY, [[0.074, -0.1], [0.084, -0.075], [0.09, -0.06]], -60, 170, GLASS, {"inside": GLASS, "alpha": 0.25, "jag": 12.0, "rough": 0.05}))
	for p: Array in [[120.0, -0.06, 0.07, Vector3(0.02, 0.004, 0.11), Vector3(0, 60, 82)], [80.0, -0.05, 0.05, Vector3(-0.12, 0.004, 0.09), Vector3(0, 150, 90)], [62.0, -0.03, 0.07, Vector3(0.18, 0.0, 0.09), Vector3(0, -30, -90)], [50.0, -0.05, 0.02, Vector3(0.05, 0.004, 0.0), Vector3(0, 20, 90)], [40.0, -0.04, 0.02, Vector3(-0.2, 0.0, 0.0), Vector3(0, 80, 90)]]:
		Bits.lump(k, p[3], p[4], _shard.bind(p[0], p[1], p[2]))
	for i in 5:
		Bits.lump(k, [Vector3(0.03, 0, 0.04), Vector3(0.15, 0, 0.13), Vector3(-0.16, 0, 0.13), Vector3(-0.02, 0, 0.2), Vector3(0.23, 0, 0.03)][i], Vector3(0, 60 * i, 0), func(s: PropKit) -> void: Bits.blot(s, Transform3D.IDENTITY, [Vector2(0.27, 0.18), Vector2(0.1, 0.06), Vector2(0.09, 0.07), Vector2(0.045, 0.035), Vector2(0.035, 0.03)][i], COFFEE, 2 + i * 3, {"rough": 0.08}))
