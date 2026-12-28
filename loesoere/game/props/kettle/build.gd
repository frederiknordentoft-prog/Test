extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.METAL
const RED := Color(0.86, 0.07, 0.05)
const BLACK := Color(0.07, 0.07, 0.08)
const STEEL := Color(0.82, 0.84, 0.86)
const Bits := preload("res://props/plate_stack/build.gd")
const WATER := Color(0.25, 0.7, 0.95)

## An electric one: on its round base, a short wide beak at the rim to +X, a big handle to -X, a window that shows the water.
static func build(k: PropKit) -> void:
	_stand(k)
	k.stack(1)
	_handle(k)
	# struck in on both sides, so it is not round any more and the lid sits askew
	Bits.worn(k, _body, Bits.dents([[Vector3(0.082, -0.015, 0.06), 0.095, Vector3(-0.042, 0, -0.03)], [Vector3(-0.055, 0.05, 0.062), 0.062, Vector3(0.018, -0.006, -0.03)], [Vector3(0.05, 0.085, 0.03), 0.075, Vector3(0, -0.02, -0.006)]]), 0.02)
	var scratch := []
	for i in 5:
		var y := -0.075 + 0.013 * i
		scratch.append(Basis(Vector3.UP, deg_to_rad(-138.0 + 7.0 * i)) * Vector3(0.1 - (y + 0.095) * 0.1733 + 0.001, y, 0))
	Bits.crack(k, scratch, func(p: Vector3) -> Vector3: return Vector3(p.x, 0.017, p.z), 0.011, STEEL, {"both": true})
	k.solid_cyl(0.104, 0.1, Vector3(0, -0.08, 0))
	k.solid_cyl(0.084, 0.13, Vector3(0, 0.03, 0))
	k.solid_box(Vector3(0.09, 0.2, 0.036), Vector3(-0.13, 0.01, 0))
	k.solid_box(Vector3(0.08, 0.06, 0.05), Vector3(0.085, 0.05, 0), Vector3(0, 0, 42))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-0.165, 0.02, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func _stand(k: PropKit) -> void:
	k.cyl(0.122, 0.022, Vector3(0, -0.119, 0), BLACK, {"top": 0.114, "sides": 24})
	k.cyl(0.103, 0.016, Vector3(0, -0.1, 0), STEEL, {"metal": 0.6, "rough": 0.25, "sides": 24})

static func _body(k: PropKit) -> void:
	k.cyl(0.1, 0.15, Vector3(0, -0.02, 0), RED, {"top": 0.074, "sides": 24, "rough": 0.25})
	k.ball(0.074, Vector3(0, 0.055, 0), RED, {"squash": Vector3(1, 0.5, 1), "rough": 0.25})
	k.ring(0.066, 0.016, Vector3(0, 0.077, 0), STEEL, {"metal": 0.6, "rough": 0.25})
	_lid(k)
	_spout(k)
	_gauge(k)

static func _lid(k: PropKit) -> void:
	k.cyl(0.054, 0.02, Vector3(0, 0.086, 0), BLACK, {"top": 0.042})
	k.cyl(0.01, 0.02, Vector3(0, 0.102, 0), STEEL, {"metal": 0.6})
	k.ball(0.02, Vector3(0, 0.12, 0), BLACK)

static func _spout(k: PropKit) -> void:
	k.rod(Vector3(0.035, 0.0, 0), Vector3(0.118, 0.074, 0), 0.056, RED, {"top": 0.024, "rough": 0.25})
	k.rod(Vector3(0.055, 0.052, 0), Vector3(0.122, 0.085, 0), 0.034, BLACK, {"top": 0.016})

## The window that shows the water.
static func _gauge(k: PropKit) -> void:
	k.box(Vector3(0.034, 0.12, 0.014), Vector3(-0.01, -0.02, 0.087), STEEL, {"rot": Vector3(-10, -6, 0), "bevel": 0.005})
	k.box(Vector3(0.022, 0.07, 0.014), Vector3(-0.01, -0.038, 0.093), WATER, {"rot": Vector3(-10, -6, 0), "bevel": 0.003})

static func _handle(k: PropKit) -> void:
	var way: Array[Vector3] = [Vector3(-0.05, 0.075, 0), Vector3(-0.115, 0.105, 0), Vector3(-0.16, 0.08, 0), Vector3(-0.168, -0.02, 0), Vector3(-0.15, -0.065, 0), Vector3(-0.09, -0.075, 0)]
	for i in 5:
		k.rod(way[i], way[i + 1], 0.018, BLACK, {"rough": 0.4})
		k.ball(0.018, way[i + 1], BLACK, {"rough": 0.4})
	k.box(Vector3(0.03, 0.022, 0.03), Vector3(-0.125, 0.123, 0), WATER, {"rot": Vector3(0, 0, -10), "glow": 0.6})

## The side of it from one angle to another.
static func _shell(k: PropKit, from: float, to: float) -> void:
	var line := []
	for i in 6:
		line.append([lerpf(0.1, 0.074, i / 5.0), -0.095 + 0.03 * i])
	Bits.sweep(k, Transform3D.IDENTITY, line, from, to, RED, {"inside": STEEL.darkened(0.35), "thick": 0.006, "jag": 9.0, "wave": 0.6, "rough": 0.35})

static func build_broken(k: PropKit) -> void:
	Bits.lump(k, Vector3(0.02, 0, 0.07), Vector3(-78, 12, 0), func(s: PropKit) -> void:      # the front with the window in it
		_shell(s, -165, 0)
		_gauge(s))
	Bits.lump(k, Vector3(0.18, 0, 0.0), Vector3(0, 35, 80), _shell.bind(-45.0, 45.0))
	Bits.lump(k, Vector3(-0.04, 0, -0.18), Vector3(0, -65, -85), _shell.bind(-60.0, 40.0))
	Bits.lump(k, Vector3(0.13, 0, -0.14), Vector3(12, -25, 0), func(s: PropKit) -> void:      # the rim with the spout
		_spout(s)
		s.ring(0.066, 0.016, Vector3(0, 0.077, 0), STEEL, {"metal": 0.6, "rough": 0.25}))
	Bits.lump(k, Vector3(-0.19, 0, 0.02), Vector3(80, 20, 0), _handle)
	Bits.lump(k, Vector3(0.21, 0, 0.15), Vector3(20, 0, -15), _lid)
	Bits.lump(k, Vector3(-0.15, 0, 0.19), Vector3(4, 0, 3), _stand)
	for i in 3:
		Bits.lump(k, [Vector3(0.07, 0, 0.2), Vector3(0.0, 0, -0.06), Vector3(0.16, 0, 0.22)][i], Vector3(0, 70 * i, 0), func(s: PropKit) -> void: Bits.blot(s, Transform3D.IDENTITY, [Vector2(0.17, 0.1), Vector2(0.22, 0.14), Vector2(0.05, 0.04)][i], WATER, 1 + 2 * i, {"alpha": 0.6, "rough": 0.05}))
