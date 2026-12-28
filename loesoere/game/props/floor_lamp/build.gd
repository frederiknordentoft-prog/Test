extends RefCounted
const BITE := 1.0
const SHOVE := 1.1
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"metal_tube"]
const Bits := preload("res://props/stand_mixer/build.gd")
const SHADE := Color(0.97, 0.87, 0.66)
const TRIM := Color(0.5, 0.16, 0.1)
const BRASS := Color(0.78, 0.55, 0.2)
const FOOT := Color(0.13, 0.11, 0.11)
const LEAD := Color(0.06, 0.06, 0.07)
const WHITE := Color(0.95, 0.95, 0.93)
const FLOOR := -0.8
const WALL := -0.24                    ## the face of the wall it stands at
const SOCKET := Vector3(0.36, -0.48, WALL)

static func build(k: PropKit) -> void:
	k.cyl(0.165, 0.03, Vector3(0, FLOOR + 0.015, 0), FOOT, {"rough": 0.4})
	k.cyl(0.15, 0.03, Vector3(0, FLOOR + 0.045, 0), FOOT, {"top": 0.04, "rough": 0.4})
	k.cyl(0.028, 0.05, Vector3(0, FLOOR + 0.08, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.03, 0.06, Vector3(0, 0.44, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	# the shade: a wide cone with a braid along both edges, and down through the hole on top the bulb
	k.ring(0.247, 0.024, Vector3(0, 0.468, 0), TRIM)
	k.ring(0.16, 0.024, Vector3(0, 0.776, 0), TRIM)
	k.cyl(0.139, 0.004, Vector3(0, 0.776, 0), Color(0.62, 0.45, 0.24))
	k.cyl(0.224, 0.004, Vector3(0, 0.464, 0), Color(0.62, 0.45, 0.24))
	k.ball(0.055, Vector3(0, 0.775, 0), Color(1.0, 0.98, 0.9), {"rough": 0.2, "squash": Vector3(1, 0.7, 1)})
	for i in 3:
		var a := TAU * i / 3.0
		k.rod(Vector3(sin(a) * 0.05, 0.782, cos(a) * 0.05), Vector3(sin(a) * 0.145, 0.782, cos(a) * 0.145), 0.01, BRASS, {"metal": 0.3, "rough": 0.35})
	k.rod(Vector3(0.1, 0.47, 0.08), Vector3(0.1, 0.36, 0.08), 0.008, BRASS)
	k.ball(0.018, Vector3(0.1, 0.35, 0.08), TRIM)
	k.stack(1)
	k.rod(Vector3(0, FLOOR + 0.1, 0), Vector3(0, 0.1, 0), 0.016, BRASS, {"metal": 0.3, "rough": 0.35})
	# whole until the last blow
	k.stack(2)
	k.rod(Vector3(0, 0.1, 0), Vector3(0, 0.44, 0), 0.016, BRASS, {"metal": 0.3, "rough": 0.35})
	k.ball(0.027, Vector3(0, 0.2, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.24, 0.31, Vector3(0, 0.62, 0), SHADE, {"top": 0.15, "rough": 0.95, "sides": 28})
	for i in 10:
		_rib(k, TAU * i / 10.0)
	k.wear()
	# the pole has a kink, and the cloth has long tears from edge to edge: one sees the bulb and the far side through them
	k.rod(Vector3(0, 0.09, 0), Vector3(0.012, 0.24, 0.03), 0.016, BRASS, {"metal": 0.3, "rough": 0.35})
	k.rod(Vector3(0.012, 0.24, 0.03), Vector3(0, 0.44, 0), 0.016, BRASS, {"metal": 0.3, "rough": 0.35})
	k.ball(0.019, Vector3(0.012, 0.24, 0.03), BRASS.darkened(0.6))
	k.rod(Vector3(0, 0.46, 0), Vector3(0, 0.74, 0), 0.018, BRASS.darkened(0.3))
	k.ball(0.06, Vector3(0, 0.68, 0), Color(1.0, 0.98, 0.9), {"rough": 0.2})
	var on := Bits.lathe(Transform3D.IDENTITY, [Vector2(0.15, 0.775), Vector2(0.24, 0.465)])
	for t: Array in [[0.3, 1.35, 1], [1.75, 3.1, 2], [3.3, 4.3, 3], [4.85, 5.45, 4], [5.8, 6.45, 6]]:
		Bits.sheet(k, _cloth(t[0], t[1], t[2]), on, SHADE, {"rough": 0.95, "under": Color(0.95, 0.6, 0.28)})
	for a: float in [0.4, 0.95, 2.1, 2.7, 3.6, 5.15, 6.1]:
		_rib(k, a)
	k.mount()
	_socket(k)
	k.rod(Vector3(0, FLOOR + 0.014, -0.15), Vector3(0.2, FLOOR + 0.014, -0.2), 0.012, LEAD)
	k.rod(Vector3(0.2, FLOOR + 0.014, -0.2), Vector3(0.36, FLOOR + 0.05, -0.18), 0.012, LEAD)
	k.rod(Vector3(0.36, FLOOR + 0.05, -0.18), SOCKET + Vector3(0, -0.05, 0.05), 0.012, LEAD)
	k.torn()
	_socket(k)
	k.rod(SOCKET + Vector3(0, -0.04, 0.05), SOCKET + Vector3(0.03, -0.17, 0.05), 0.012, LEAD)
	k.rod(SOCKET + Vector3(0.03, -0.17, 0.05), SOCKET + Vector3(0.09, -0.22, 0.07), 0.012, LEAD)
	k.rod(SOCKET + Vector3(0.09, -0.22, 0.07), SOCKET + Vector3(0.12, -0.2, 0.08), 0.01, Color(0.85, 0.45, 0.2))
	k.solid_cyl(0.16, 0.05, Vector3(0, FLOOR + 0.025, 0))
	k.solid_cyl(0.025, 1.25, Vector3(0, -0.13, 0))
	k.solid_cyl(0.23, 0.12, Vector3(0, 0.52, 0))
	k.solid_cyl(0.175, 0.2, Vector3(0, 0.68, 0))
	k.center_of_mass(Vector3(0, -0.1, 0))
	k.grip_a(Vector3(0, -0.02, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.32, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, -0.3, 0))

static func _rib(k: PropKit, a: float) -> void:
	k.rod(Vector3(sin(a) * 0.238, 0.475, cos(a) * 0.238), Vector3(sin(a) * 0.152, 0.77, cos(a) * 0.152), 0.004, Color(0.86, 0.72, 0.48))

## Cloth of the shade between two angles, torn along both, (metres round, metres down).
static func _cloth(from: float, to: float, seed_no: int) -> PackedVector2Array:
	return Bits.torn_edge(PackedVector2Array([Vector2(from * 0.24, 0), Vector2(to * 0.24, 0), Vector2((to + 0.12) * 0.24, 0.18), Vector2(to * 0.24, 0.322), Vector2(from * 0.24, 0.322), Vector2((from - 0.1) * 0.24, 0.14)]), 0.012, seed_no)

static func _socket(k: PropKit) -> void:
	k.box(Vector3(0.12, 0.12, 0.02), SOCKET + Vector3(0, 0, 0.01), WHITE)
	k.box(Vector3(0.055, 0.075, 0.045), SOCKET + Vector3(0, -0.005, 0.04), LEAD, {"rough": 0.6})

static func build_broken(k: PropKit) -> void:
	# the round foot, the pole in two, the bulb, and the shade in three with its braid
	Bits.chunk(k, Vector3(0.3, 0.05, 0.3), Vector3(-0.42, 0, 0.1), Vector3(0, 0, 8), func(c: PropKit) -> void:
		c.cyl(0.165, 0.03, Vector3(0, -0.01, 0), FOOT, {"rough": 0.4})
		c.cyl(0.15, 0.03, Vector3(0, 0.02, 0), FOOT, {"top": 0.04, "rough": 0.4})
		c.cyl(0.028, 0.05, Vector3(0, 0.055, 0), BRASS, {"metal": 0.3, "rough": 0.35})
		Bits.splinters(c, Vector3(0, 0.07, 0), Vector3.UP, 0.02, BRASS, 2))
	for i in 2:
		Bits.chunk(k, Vector3(0.036, 0.4, 0.036), Vector3(-0.12 + 0.12 * i, 0, 0.2 - 0.3 * i), Vector3(90, 60 + 40 * i, 0), func(c: PropKit) -> void:
			c.cyl(0.016, 0.38, Vector3.ZERO, BRASS, {"metal": 0.3, "rough": 0.35})
			c.ball(0.026, Vector3(0, 0.08, 0), BRASS, {"metal": 0.3, "rough": 0.35})
			Bits.splinters(c, Vector3(0, 0.19, 0), Vector3.UP, 0.018, BRASS, i))
	for i in 3:
		Bits.chunk(k, Vector3(0.26, 0.24, 0.06), Vector3(0.2 + 0.22 * (i % 2), 0.02, 0.24 - 0.24 * i), Vector3(-66, 20 - 45 * i, 0), func(c: PropKit) -> void:
			var xf := Transform3D(Basis.IDENTITY, Vector3(0, -0.62, -0.17))
			Bits.turned(c, PackedVector2Array([Vector2(0.24, 0.465), Vector2(0.15, 0.775), Vector2(0.144, 0.775), Vector2(0.234, 0.465)]), -0.8, 0.8, SHADE, {"rough": 0.95}, xf)
			for e: Vector2 in [Vector2(0.24, 0.465), Vector2(0.15, 0.775)]:
				Bits.turned(c, PackedVector2Array([e + Vector2(-0.014, -0.012), e + Vector2(0.01, -0.012), e + Vector2(0.01, 0.012), e + Vector2(-0.014, 0.012)]), -0.8, 0.8, TRIM, {}, xf))
	Bits.chunk(k, Vector3.ONE * 0.1, Vector3(-0.08, 0.0, 0.33), Vector3(70, 30, 0), func(c: PropKit) -> void:
		c.ball(0.055, Vector3.ZERO, Color(1.0, 0.98, 0.9), {"rough": 0.2})
		c.cyl(0.024, 0.06, Vector3(0, -0.07, 0), BRASS, {"metal": 0.3, "rough": 0.35}))
