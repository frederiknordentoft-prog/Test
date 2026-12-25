extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.PLASTIC
const CORD := Color(1.0, 0.4, 0.04)
const DRUM := Color(0.11, 0.11, 0.12)
const STEEL := Color(0.74, 0.76, 0.78)
const FACE := Color(0.93, 0.92, 0.88)
const RED := Color(0.8, 0.08, 0.06)
const HUB := Vector3(0, -0.01, 0.01)
const FLAT := Vector3(90, 0, 0)           ## a round thing with its face to +Z

## A drum on a bent tube: the cord between two black cheeks, four sockets in the front, the tube goes over it as a handle.
static func build(k: PropKit) -> void:
	for i in 6:       # built first: the tail it drags along takes this colour
		k.ring(0.137 if i % 2 == 0 else 0.128, 0.034, HUB + Vector3(0, 0, -0.058 + 0.023 * i), CORD if i % 2 == 0 else CORD.darkened(0.22), {"rot": FLAT, "rough": 0.6})
	k.cyl(0.11, 0.14, HUB, CORD.darkened(0.4), {"rot": FLAT})
	for s: float in [1.0, -1.0]:
		k.cyl(0.158, 0.02, HUB + Vector3(0, 0, 0.082 * s), DRUM, {"rot": FLAT, "sides": 28, "rough": 0.5})
		k.ring(0.166, 0.022, HUB + Vector3(0, 0, 0.082 * s), DRUM.lightened(0.06), {"rot": FLAT, "rough": 0.5})
	k.cyl(0.112, 0.02, HUB + Vector3(0, 0, 0.098), FACE, {"rot": FLAT, "sides": 28, "rough": 0.5})
	for i in 4:
		var d := Vector3(sin(TAU * i / 4.0 + PI / 4.0), cos(TAU * i / 4.0 + PI / 4.0), 0) * 0.068
		k.cyl(0.032, 0.012, HUB + d + Vector3(0, 0, 0.11), DRUM, {"rot": FLAT, "sides": 16})
		k.cyl(0.022, 0.012, HUB + d + Vector3(0, 0, 0.113), Color(0.5, 0.51, 0.53), {"rot": FLAT, "sides": 12})
	k.cyl(0.021, 0.03, HUB + Vector3(0, 0, 0.115), RED, {"rot": FLAT, "sides": 14})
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
	k.box(Vector3(0.21, 0.016, 0.02), HUB + Vector3(0.05, 0.05, 0.1), DRUM.lightened(0.02), {"rot": Vector3(0, 0, -52)})
	k.box(Vector3(0.1, 0.016, 0.02), HUB + Vector3(-0.045, -0.05, 0.1), DRUM.lightened(0.02), {"rot": Vector3(0, 0, 20)})
	k.box(Vector3(0.08, 0.07, 0.026), HUB + Vector3(-0.105, 0.115, 0.082), Color(0.6, 0.6, 0.58), {"rot": Vector3(0, 0, 40)})
	k.rod(Vector3(-0.09, 0.115, -0.04), Vector3(-0.03, 0.175, 0.03), 0.012, CORD)
	k.rod(Vector3(-0.03, 0.175, 0.03), Vector3(0.07, 0.115, 0.05), 0.012, CORD)
	k.solid_cyl(0.165, 0.19, HUB, FLAT)
	k.solid_box(Vector3(0.4, 0.03, 0.24), Vector3(0, -0.193, 0.015))
	k.solid_box(Vector3(0.39, 0.4, 0.03), Vector3(0, 0.02, -0.1))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(-0.19, 0.09, -0.1), Vector3(0, 1, 0), Vector3(1, 0, 0.5))

static func _tube(k: PropKit, way: Array[Vector3]) -> void:
	for i in way.size() - 1:
		k.rod(way[i], way[i + 1], 0.015, STEEL, {"metal": 0.6, "rough": 0.35})
		k.ball(0.015, way[i + 1], STEEL, {"metal": 0.6, "rough": 0.35})

static func build_broken(k: PropKit) -> void:
	for i in 7:       # one cheek burst, seen from above
		var a := TAU * i / 7.0
		k.piece(Vector3(0.115, 0.09, 0.02), Vector3(sin(a) * 0.125, 0.012 * (i % 3), cos(a) * 0.125), DRUM, {"rot": Vector3(-82, rad_to_deg(a), 6 * (i % 3))})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.025, 0.36, 0.025), Vector3(0.24 * s, 0, -0.05), STEEL, {"metal": 0.6, "rough": 0.35, "rot": Vector3(70, 25 * s, 0)})
	k.piece(Vector3(0.17, 0.035, 0.035), Vector3(0, 0.05, -0.2), RED)
	k.piece(Vector3(0.12, 0.13, 0.02), Vector3(-0.01, 0.05, 0.0), FACE, {"rot": Vector3(-78, 0, 20)})
	for i in 7:
		k.piece(Vector3(0.17, 0.024, 0.024), Vector3(sin(i * 0.9) * 0.17, 0.07 + 0.02 * (i % 3), cos(i * 0.9) * 0.15), CORD if i % 2 else CORD.darkened(0.2), {"rot": Vector3(0, 47 * i, 10)})
