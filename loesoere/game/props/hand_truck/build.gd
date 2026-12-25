extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"metal_tube"]
const RED := Color(0.85, 0.14, 0.08)
const TYRE := Color(0.08, 0.08, 0.09)
const RIM := Color(0.95, 0.82, 0.35)
const PLATE := Color(0.24, 0.25, 0.28)
const G := -0.6                          ## the floor under it
const PAINT := {"rough": 0.4}

## Upright on its toe plate, the wheels and the handles towards him who comes to push.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.5, 0.025, 0.27), Vector3(0, G + 0.014, -0.15), PLATE, {"metal": 0.4, "rough": 0.45, "bevel": 0.006})
	k.box(Vector3(0.5, 0.11, 0.022), Vector3(0, G + 0.065, -0.02), PLATE, {"metal": 0.4, "rough": 0.45, "bevel": 0.006})
	for s: float in [1.0, -1.0]:
		var x := 0.18 * s
		_bend(k, [Vector3(x, G + 0.04, 0.0), Vector3(x, 0.36, 0.05), Vector3(x * 1.08, 0.5, 0.1), Vector3(x * 1.2, 0.565, 0.2)], 0.019, RED)
		k.rod(Vector3(x * 1.18, 0.556, 0.18), Vector3(x * 1.28, 0.585, 0.33), 0.026, TYRE)
		# from the rail out to the axle
		k.rod(Vector3(x, -0.12, 0.026), Vector3(x, G + 0.14, 0.15), 0.014, RED, PAINT)
		k.rod(Vector3(x, G + 0.1, 0.0), Vector3(x, G + 0.14, 0.15), 0.014, RED, PAINT)
		wheel(k, 0.14, 0.062, Vector3(0.268 * s, G + 0.14, 0.15), RIM, 5)
	k.rod(Vector3(-0.3, G + 0.14, 0.15), Vector3(0.3, G + 0.14, 0.15), 0.013, PLATE.lightened(0.3), {"metal": 0.6})
	# the crossbars bow back, so a barrel lies still against them
	for y: float in [-0.36, -0.08, 0.2]:
		var z := 0.024 + 0.05 * (y + 0.12)
		_bend(k, [Vector3(-0.18, y, z), Vector3(-0.08, y, z + 0.035), Vector3(0.08, y, z + 0.035), Vector3(0.18, y, z)], 0.016, RED)
	_bend(k, [Vector3(-0.18, 0.36, 0.05), Vector3(-0.09, 0.42, 0.075), Vector3(0.09, 0.42, 0.075), Vector3(0.18, 0.36, 0.05)], 0.017, RED)
	k.box(Vector3(0.05, 0.82, 0.014), Vector3(0, 0.02, 0.067), RED.darkened(0.2), {"rot": Vector3(2.5, 0, 0)})
	k.wear()
	for w: Array in [[-1, 0.14, 3.0], [1, 0.1, -3.0], [1, -0.26, 2.0], [-1, -0.3, 3.0], [1, 0.33, 2.0], [-1, -0.06, -2.0]]:
		k.cyl(0.022, 0.09 + 0.02 * absf(w[2]), Vector3(0.18 * float(w[0]), w[1], 0.05 * (float(w[1]) - G) / 0.96), Color(0.62, 0.62, 0.64), {"rot": Vector3(3, 0, w[2]), "metal": 0.4, "rough": 0.7})
	k.box(Vector3(0.07, 0.2, 0.02), Vector3(0.02, 0.1, 0.078), Color(0.62, 0.62, 0.64), {"rot": Vector3(4, 14, 16), "metal": 0.4})
	k.box(Vector3(0.12, 0.022, 0.08), Vector3(0.17, G + 0.045, -0.25), PLATE.lightened(0.25), {"rot": Vector3(-38, 20, 0), "metal": 0.4})
	k.solid_box(Vector3(0.4, 1.0, 0.07), Vector3(0, -0.04, 0.035))
	k.solid_box(Vector3(0.5, 0.03, 0.27), Vector3(0, G + 0.015, -0.15))
	k.solid_box(Vector3(0.48, 0.05, 0.22), Vector3(0, 0.55, 0.21))
	for s: float in [1.0, -1.0]:
		k.solid_cyl(0.139, 0.06, Vector3(0.268 * s, G + 0.14, 0.15), Vector3(0, 0, 90))
	k.center_of_mass(Vector3(0, -0.3, 0.0))
	k.grip_a(Vector3(0.223, 0.572, 0.27), Vector3(-1, 0, 0.1), Vector3(0, -0.5, -1))
	k.grip_b(Vector3(-0.223, 0.572, 0.27), Vector3(1, 0, 0.1), Vector3(0, -0.5, -1))
	k.part(1, Vector3(0.18, 0, 0.04))

## Rods from point to point with a ball in each bend.
static func _bend(k: PropKit, way: Array, r: float, color: Color) -> void:
	for i in way.size() - 1:
		k.rod(way[i], way[i + 1], r, color, PAINT)
		if i > 0:
			k.ball(r, way[i], color, PAINT)

## A wheel that rolls along z.
static func wheel(k: PropKit, r: float, thick: float, at: Vector3, rim: Color, spokes: int) -> void:
	k.ring(r, thick, at, TYRE, {"rot": Vector3(0, 0, 90)})
	k.cyl(r - thick * 0.75, 0.03, at, rim.darkened(0.35), {"rot": Vector3(0, 0, 90)})
	k.cyl(0.032, 0.075, at, rim, {"rot": Vector3(0, 0, 90)})
	for i in spokes:
		var a := TAU * i / spokes
		var d := Vector3(0, cos(a), sin(a)) * (r - thick * 0.8)
		k.rod(at, at + d, 0.02, rim)

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.036, 0.55, 0.036), Vector3(0.21 * s, 0.24, 0.05), RED, {"rot": Vector3(5, 0, 10 * s)})
		k.piece(Vector3(0.036, 0.36, 0.036), Vector3(0.16 * s, -0.12, 0.02), RED, {"rot": Vector3(0, 0, -14 * s)})
		k.piece(Vector3(0.05, 0.05, 0.16), Vector3(0.26 * s, 0.53, 0.14), TYRE, {"rot": Vector3(-12, 8 * s, 0)})
		for i in 2:            # a wheel in two halves round its hub
			k.piece(Vector3(0.06, 0.12, 0.24), Vector3(0.38 * s, -0.17 - 0.13 * i, 0.14), TYRE, {"rot": Vector3(12 * i, 50 * s, 0)})
		k.piece(Vector3(0.05, 0.12, 0.12), Vector3(0.38 * s, -0.2, 0.24), RIM, {"rot": Vector3(30, 50 * s, 0)})
	for i in 3:
		k.piece(Vector3(0.32, 0.032, 0.032), Vector3(0, -0.1 + 0.22 * i, 0.03), RED, {"rot": Vector3(0, 0, 11 * i - 9)})
	k.piece(Vector3(0.5, 0.025, 0.27), Vector3(0, -0.32, -0.06), PLATE, {"rot": Vector3(14, 9, 0), "metal": 0.4})
