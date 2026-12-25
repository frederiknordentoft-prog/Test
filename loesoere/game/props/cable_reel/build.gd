extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.PLASTIC
const CORD := Color(1.0, 0.4, 0.04)
const DRUM := Color(0.11, 0.11, 0.12)
const STEEL := Color(0.74, 0.76, 0.78)
const FACE := Color(0.93, 0.92, 0.88)
const RED := Color(0.8, 0.08, 0.06)
const Bits := preload("res://props/plate_stack/build.gd")
const HUB := Vector3(0, -0.01, 0.01)
const FLAT := Vector3(90, 0, 0)           ## a round thing with its face to +Z

## A drum on a bent tube: the cord between two black cheeks, four sockets in the front, the tube goes over it as a handle.
static func build(k: PropKit) -> void:
	for i in 6:       # built first: the tail it drags along takes this colour
		k.ring(0.137 if i % 2 == 0 else 0.128, 0.034, HUB + Vector3(0, 0, -0.058 + 0.023 * i), CORD if i % 2 == 0 else CORD.darkened(0.22), {"rot": FLAT, "rough": 0.6})
	k.cyl(0.11, 0.14, HUB, CORD.darkened(0.4), {"rot": FLAT})
	_cheek(k, -1.0)
	k.stack(1)
	k.cyl(0.03, 0.18, HUB, DRUM, {"rot": FLAT})
	Bits.worn(k, _front, Bits.dents([[HUB + Vector3(-0.115, 0.125, 0.085), 0.14, Vector3(0.03, -0.035, -0.07)], [HUB + Vector3(0.14, -0.09, 0.085), 0.08, Vector3(-0.02, 0.015, 0.025)]]), 0.025)
	k.main()
	# the tube, behind the drum: feet, up the sides, over the top
	for s: float in [1.0, -1.0]:
		_tube(k, [Vector3(0.13 * s, -0.196, 0.13), Vector3(0.175 * s, -0.196, 0.08), Vector3(0.19 * s, -0.196, -0.1), Vector3(0.19 * s, 0.1, -0.1), Vector3(0.15 * s, 0.19, -0.08), Vector3(0.08 * s, 0.215, -0.07)])
	k.rod(Vector3(-0.19, -0.02, -0.1), Vector3(0.19, -0.02, -0.1), 0.013, STEEL, {"metal": 0.6, "rough": 0.35})
	k.cyl(0.021, 0.17, Vector3(0, 0.215, -0.07), RED, {"rot": Vector3(0, 0, 90), "sides": 12})
	# the loose end with its plug
	var way: Array[Vector3] = [Vector3(0.1, 0.1, 0.03), Vector3(0.165, 0.05, 0.05), Vector3(0.2, -0.06, 0.07), Vector3(0.215, -0.13, 0.09)]
	for i in 3:
		k.rod(way[i], way[i + 1], 0.012, CORD, {"rough": 0.6})
		k.ball(0.012, way[i + 1], CORD, {"rough": 0.6})
	k.cyl(0.024, 0.055, Vector3(0.218, -0.155, 0.093), DRUM, {"top": 0.015, "sides": 12})
	k.wear()
	var face := HUB + Vector3(0, 0, 0.108)      # between the sockets, not into them
	for split: Array in [[[0.02, 0.112], [-0.008, 0.09], [0.014, 0.062], [-0.004, 0.026]], [[0.112, 0.012], [0.09, -0.008], [0.062, 0.01], [0.026, 0.0]], [[-0.03, -0.108], [0.006, -0.085], [-0.01, -0.06], [0.004, -0.026]]]:
		Bits.crack(k, split.map(func(p: Array) -> Vector3: return face + Vector3(p[0], p[1], 0)), Vector3.BACK, 0.016, DRUM)
	# a turn has come off the drum and hangs down over the cheek
	Bits.cord(k, [Vector3(-0.08, 0.13, 0.05), Vector3(-0.165, 0.09, 0.09), Vector3(-0.17, -0.02, 0.125), Vector3(-0.12, -0.125, 0.125), Vector3(0.0, -0.16, 0.12), Vector3(0.09, -0.15, 0.1), Vector3(0.13, -0.1, 0.05)], 0.0125, CORD, {"rough": 0.6})
	k.solid_cyl(0.165, 0.19, HUB, FLAT)
	k.solid_box(Vector3(0.4, 0.03, 0.24), Vector3(0, -0.193, 0.015))
	k.solid_box(Vector3(0.39, 0.4, 0.03), Vector3(0, 0.02, -0.1))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(0, 0.215, -0.07), Vector3(1, 1.2, 0), Vector3(1.2, -1, 0))

static func _tube(k: PropKit, way: Array[Vector3]) -> void:
	for i in way.size() - 1:
		k.rod(way[i], way[i + 1], 0.015, STEEL, {"metal": 0.6, "rough": 0.35})
		k.ball(0.015, way[i + 1], STEEL, {"metal": 0.6, "rough": 0.35})

static func _cheek(k: PropKit, s: float) -> void:
	k.cyl(0.158, 0.02, HUB + Vector3(0, 0, 0.082 * s), DRUM, {"rot": FLAT, "sides": 28, "rough": 0.5})
	k.ring(0.166, 0.022, HUB + Vector3(0, 0, 0.082 * s), DRUM.lightened(0.06), {"rot": FLAT, "rough": 0.5})

static func _front(k: PropKit) -> void:
	_cheek(k, 1.0)
	k.cyl(0.112, 0.02, HUB + Vector3(0, 0, 0.098), FACE, {"rot": FLAT, "sides": 28, "rough": 0.5})
	for i in 4:
		_socket(k, HUB + Vector3(sin(TAU * i / 4.0 + PI / 4.0) * 0.068, cos(TAU * i / 4.0 + PI / 4.0) * 0.068, 0.11), FLAT)
	k.cyl(0.021, 0.03, HUB + Vector3(0, 0, 0.115), RED, {"rot": FLAT, "sides": 14})

static func _socket(k: PropKit, at: Vector3, rot: Vector3) -> void:
	k.cyl(0.032, 0.012, at, DRUM, {"rot": rot, "sides": 16})
	k.cyl(0.022, 0.018, at, Color(0.5, 0.51, 0.53), {"rot": rot, "sides": 12})

## A part of a cheek lying on the floor, with the plate and two sockets on it if it is the front one.
static func _shard(k: PropKit, wide: float, front: bool) -> void:
	Bits.sweep(k, Transform3D.IDENTITY, [[0.166, 0.0], [0.03, 0.0]], 0, wide, DRUM, {"inside": DRUM, "thick": 0.02, "jag": 7.0, "rough": 0.5})
	Bits.sweep(k, Transform3D.IDENTITY, [[0.168, -0.024], [0.168, 0.006], [0.148, 0.006]], 0, wide, DRUM.lightened(0.08), {"jag": 7.0, "rough": 0.5})
	if front:
		Bits.sweep(k, Transform3D.IDENTITY, [[0.112, 0.014], [0.02, 0.014]], 8, wide - 8, FACE, {"inside": FACE, "thick": 0.014, "jag": 7.0, "rough": 0.5})
		for a: float in [wide * 0.5 - 45.0, wide * 0.5 + 45.0]:
			_socket(k, Basis(Vector3.UP, deg_to_rad(a)) * Vector3(0.068, 0.02, 0), Vector3.ZERO)

static func build_broken(k: PropKit) -> void:
	Bits.lump(k, Vector3(-0.1, 0.012, 0.13), Vector3(0, 185, 0), _shard.bind(200.0, true))
	Bits.lump(k, Vector3(-0.3, 0, -0.05), Vector3(4, 80, 0), _shard.bind(120.0, false))
	Bits.lump(k, Vector3(0.3, 0, 0.12), Vector3(0, -50, 5), _shard.bind(95.0, false))
	Bits.lump(k, Vector3(0.06, 0, -0.08), Vector3(6, 0, 4), func(s: PropKit) -> void:      # the cord, still in its coils
		for i in 4:
			s.ring([0.137, 0.128, 0.14, 0.13][i], 0.034, Vector3(0.008 * (i % 2), 0.024 * i, 0.01 * (i % 3)), CORD if i % 2 == 0 else CORD.darkened(0.22), {"rough": 0.6}))
	Bits.lump(k, Vector3(0.16, 0, 0.2), Vector3.ZERO, func(s: PropKit) -> void:
		Bits.cord(s, [Vector3(-0.1, 0, -0.16), Vector3(0.02, 0, -0.1), Vector3(-0.05, 0, 0.0), Vector3(-0.14, 0, 0.05), Vector3(-0.08, 0, 0.11), Vector3(0.08, 0, 0.07), Vector3(0.18, 0, 0.09)], 0.0125, CORD, {"rough": 0.6})
		s.rod(Vector3(0.17, 0, 0.088), Vector3(0.24, 0, 0.1), 0.017, DRUM, {"top": 0.026})
		for z: float in [0.09, 0.112]:
			s.rod(Vector3(0.24, 0, z), Vector3(0.265, 0, z + 0.004), 0.006, STEEL))
	Bits.lump(k, Vector3(-0.08, 0, -0.33), Vector3(90, 8, 0), func(s: PropKit) -> void:
		_tube(s, [Vector3(-0.19, 0.03, 0), Vector3(-0.15, 0.19, 0), Vector3(-0.08, 0.215, 0), Vector3(0.08, 0.215, 0), Vector3(0.15, 0.19, 0), Vector3(0.21, 0.08, 0.02)])
		s.cyl(0.021, 0.17, Vector3(0, 0.215, 0), RED, {"rot": Vector3(0, 0, 90), "sides": 12}))
	Bits.lump(k, Vector3(-0.33, 0, 0.17), Vector3(0, 30, 0), func(s: PropKit) -> void:
		_tube(s, [Vector3(0.0, 0, 0.13), Vector3(0.045, 0, 0.08), Vector3(0.06, 0, -0.1), Vector3(0.03, 0, -0.17)]))
