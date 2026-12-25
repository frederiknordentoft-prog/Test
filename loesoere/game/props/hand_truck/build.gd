extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"metal_tube"]
const Cone := preload("res://props/traffic_cone/build.gd")
const RED := Color(0.85, 0.14, 0.08)
const TYRE := Color(0.08, 0.08, 0.09)
const RIM := Color(0.95, 0.82, 0.35)
const PLATE := Color(0.24, 0.25, 0.28)
const BARE := Color(0.62, 0.62, 0.64)
const G := -0.6                          ## the floor under it
const PAINT := {"rough": 0.4}

## Upright on its toe plate, the wheels and the handles towards him who comes to push.
static func build(k: PropKit) -> void:
	k.stack(2)                                      # only until one blow is left: then as bent in wear()
	k.box(Vector3(0.5, 0.025, 0.27), Vector3(0, G + 0.014, -0.15), PLATE, {"metal": 0.4, "rough": 0.45, "bevel": 0.006})
	_bend(k, rail(-0.18), 0.019, RED)
	bar(k, -0.08)
	k.stack(1)                                      # is always there
	k.box(Vector3(0.5, 0.11, 0.022), Vector3(0, G + 0.065, -0.02), PLATE, {"metal": 0.4, "rough": 0.45, "bevel": 0.006})
	k.main()
	_bend(k, rail(0.18), 0.019, RED)
	for s: float in [1.0, -1.0]:
		var x := 0.18 * s
		k.rod(Vector3(x * 1.18, 0.556, 0.18), Vector3(x * 1.28, 0.585, 0.33), 0.026, TYRE)
		# from the rail out to the axle
		k.rod(Vector3(x, -0.12, 0.026), Vector3(x, G + 0.14, 0.15), 0.014, RED, PAINT)
		k.rod(Vector3(x, G + 0.1, 0.0), Vector3(x, G + 0.14, 0.15), 0.014, RED, PAINT)
		wheel(k, 0.14, 0.062, Vector3(0.268 * s, G + 0.14, 0.15), RIM, 5)
	k.rod(Vector3(-0.3, G + 0.14, 0.15), Vector3(0.3, G + 0.14, 0.15), 0.013, PLATE.lightened(0.3), {"metal": 0.6})
	# the crossbars bow back, so a barrel lies still against them
	for y: float in [-0.36, 0.2]:
		bar(k, y)
	_bend(k, [Vector3(-0.18, 0.36, 0.05), Vector3(-0.09, 0.42, 0.075), Vector3(0.09, 0.42, 0.075), Vector3(0.18, 0.36, 0.05)], 0.017, RED)
	k.box(Vector3(0.05, 0.82, 0.014), Vector3(0, 0.02, 0.067), RED.darkened(0.2), {"rot": Vector3(2.5, 0, 0)})
	k.wear()
	toe(k)
	var kink := rail(-0.18)                          # a rail knocked in, the bar there torn off it, the paint gone where it bends
	kink.insert(1, Vector3(-0.175, -0.34, 0.012))
	kink.insert(2, Vector3(-0.05, -0.1, 0.1))
	kink.insert(3, Vector3(-0.17, 0.14, 0.04))
	_bend(k, kink, 0.019, RED)
	_bend(k, [Vector3(0.18, -0.08, 0.026), Vector3(0.09, -0.13, 0.07), Vector3(0.03, -0.21, 0.12), Vector3(-0.02, -0.29, 0.17)], 0.016, RED)
	k.ball(0.0225, kink[2], BARE, {"squash": Vector3(1, 1.7, 1), "metal": 0.4, "rough": 0.6})
	k.ball(0.0165, Vector3(-0.02, -0.29, 0.17), BARE, {"metal": 0.4, "rough": 0.6})
	for d: Array in [[0.18, 0.12, 0.1, 20.0], [0.18, -0.22, 0.07, -30.0], [-0.18, 0.31, 0.06, -40.0], [0.18, 0.12, 0.08, 150.0]]:      # x, how high, how long, which side
		Cone.spot(k, func(p: Vector2) -> Vector3:
			var a := deg_to_rad(d[3]) + p.x / 0.02
			return Vector3(d[0] + sin(a) * 0.0203, p.y, 0.05 * (p.y - G - 0.04) / 0.92 + cos(a) * 0.0203), Vector2(0, d[1]), Vector2(0.035, d[2]), 6, BARE, {"metal": 0.4, "rough": 0.6})
	k.solid_box(Vector3(0.4, 1.0, 0.07), Vector3(0, -0.04, 0.035))
	k.solid_box(Vector3(0.5, 0.03, 0.27), Vector3(0, G + 0.015, -0.15))
	k.solid_box(Vector3(0.48, 0.05, 0.22), Vector3(0, 0.55, 0.21))
	for s: float in [1.0, -1.0]:
		k.solid_cyl(0.139, 0.06, Vector3(0.268 * s, G + 0.14, 0.15), Vector3(0, 0, 90))
	k.center_of_mass(Vector3(0, -0.3, 0.0))
	k.grip_a(Vector3(0.223, 0.572, 0.27), Vector3(-1, 0, 0.1), Vector3(0, -0.5, -1))
	k.grip_b(Vector3(-0.223, 0.572, 0.27), Vector3(1, 0, 0.1), Vector3(0, -0.5, -1))
	k.part(1, Vector3(0.18, 0, 0.04))

static func rail(x: float) -> Array:
	return [Vector3(x, G + 0.04, 0.0), Vector3(x, 0.36, 0.05), Vector3(x * 1.08, 0.5, 0.1), Vector3(x * 1.2, 0.565, 0.2)]

static func bar(k: PropKit, y: float) -> void:
	var z := 0.024 + 0.05 * (y + 0.12)
	_bend(k, [Vector3(-0.18, y, z), Vector3(-0.08, y, z + 0.035), Vector3(0.08, y, z + 0.035), Vector3(0.18, y, z)], 0.016, RED)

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
	for p: Array in [[1.0, Vector3(0.36, G, -0.08), Vector3(84, 172, 0)], [-1.0, Vector3(-0.27, G, -0.02), Vector3(80, 200, 0)]]:           # the rails, each with its handle
		Cone.chunk(k, p[1], p[2], func(o: PropKit) -> void:
			var x: float = 0.18 * p[0]
			_bend(o, [Vector3(x, -0.4, 0.0), Vector3(x * 0.8, 0.0, 0.05), Vector3(x, 0.36, 0.05), Vector3(x * 1.08, 0.5, 0.1), Vector3(x * 1.2, 0.565, 0.2)], 0.019, RED)
			o.rod(Vector3(x * 1.18, 0.556, 0.18), Vector3(x * 1.28, 0.585, 0.33), 0.026, TYRE))
	Cone.chunk(k, Vector3(-0.44, G, 0.36), Vector3(0, 30, 90), func(o: PropKit) -> void: wheel(o, 0.14, 0.062, Vector3.ZERO, RIM, 5))
	Cone.chunk(k, Vector3(0.5, G, 0.36), Vector3(0, -25, 68), func(o: PropKit) -> void:
		wheel(o, 0.14, 0.062, Vector3.ZERO, RIM, 5)
		o.rod(Vector3(0, 0, 0), Vector3(0.16, 0, 0), 0.013, PLATE.lightened(0.3), {"metal": 0.6}))
	Cone.chunk(k, Vector3(0.05, G, 0.2), Vector3(84, 20, 0), func(o: PropKit) -> void:          # two bars, still on their strap
		bar(o, 0.0)
		_bend(o, [Vector3(-0.18, 0.2, 0.05), Vector3(-0.09, 0.26, 0.075), Vector3(0.09, 0.26, 0.075), Vector3(0.18, 0.2, 0.05)], 0.017, RED)
		o.box(Vector3(0.05, 0.5, 0.014), Vector3(0.01, 0.06, 0.075), RED.darkened(0.2), {"rot": Vector3(4, 0, 5)}))
	Cone.chunk(k, Vector3(-0.1, G, 0.42), Vector3(80, -20, 0), func(o: PropKit) -> void: bar(o, 0.0))
	Cone.chunk(k, Vector3(0.02, G, -0.34), Vector3(5, 9, 0), toe)

## The toe plate, one corner folded up and the back of it bent.
static func toe(k: PropKit) -> void:
	var o := {"metal": 0.4, "rough": 0.45}
	Cone.plate(k, [Vector2(0.25, -0.015), Vector2(-0.25, -0.015), Vector2(-0.25, -0.12), Vector2(-0.06, -0.285), Vector2(0.25, -0.285)], 0.025, PLATE, G + 0.014)
	k.box(Vector3(0.24, 0.022, 0.13), Vector3(-0.19, G + 0.065, -0.222), PLATE.lightened(0.18), {"rot": Vector3(52, 41, 0), "bevel": 0.005}.merged(o))
