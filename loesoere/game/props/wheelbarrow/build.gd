extends RefCounted
const BITE := 1.15
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate", &"metal_tube"]
const Cone := preload("res://props/traffic_cone/build.gd")
const Truck := preload("res://props/hand_truck/build.gd")
const GREEN := Color(0.27, 0.55, 0.25)
const FRAME := Color(0.2, 0.2, 0.22)
const BRICK := Color(0.86, 0.3, 0.13)
const BARE := Color(0.7, 0.71, 0.73)
const RUST := Color(0.5, 0.24, 0.1)
const GRIP := Color(0.9, 0.35, 0.08)
const G := -0.34                         ## the floor under it

## The wheel away from him who comes to push, the two long handles towards him, and a load of bricks.
static func build(k: PropKit) -> void:
	Truck.wheel(k, 0.2, 0.09, Vector3(0, G + 0.2, -0.71), Color(0.85, 0.83, 0.75), 6)
	k.rod(Vector3(-0.12, G + 0.2, -0.71), Vector3(0.12, G + 0.2, -0.71), 0.016, FRAME)
	for s: float in [1.0, -1.0]:
		var way := [Vector3(0.1, 0.2, -0.71), Vector3(0.17, 0.285, -0.2), Vector3(0.2, 0.3, 0.12), Vector3(0.26, 0.55, 0.47), Vector3(0.265, 0.67, 0.64)]
		for i in way.size():
			way[i] = Vector3(way[i].x * s, way[i].y + G, way[i].z)
		for i in 4:
			k.rod(way[i], way[i + 1], 0.02, FRAME)
			k.ball(0.02, way[i], FRAME)
		k.rod(way[4] - (way[4] - way[3]).normalized() * 0.09, way[4] + Vector3(0, 0.012, 0.06), 0.028, GRIP)
		# a leg and its foot
		k.rod(Vector3(0.195 * s, G + 0.3, 0.05), Vector3(0.24 * s, G + 0.02, 0.2), 0.017, FRAME)
		k.rod(Vector3(0.21 * s, G + 0.33, 0.24), Vector3(0.24 * s, G + 0.02, 0.2), 0.017, FRAME)
		k.box(Vector3(0.05, 0.022, 0.13), Vector3(0.24 * s, G + 0.012, 0.2), FRAME, {"rough": 0.7})
	k.rod(Vector3(-0.23, G + 0.13, 0.17), Vector3(0.23, G + 0.13, 0.17), 0.015, FRAME)
	# the tub: narrow below, wide above, leaning out over the wheel
	k.stack(1)                    # is always there
	k.rod(Vector3(-0.2, 0.3 + G, 0.12), Vector3(0.2, 0.3 + G, 0.12), 0.015, FRAME)
	k.stack(2)                    # only until one blow is left: then the dented one of wear()
	tub(k, 0.0)
	k.main()
	for b: Array in [[-0.13, 0.47, -0.2, 20, 0, 0], [0.12, 0.47, -0.22, -35, 4, 0], [-0.1, 0.47, 0.03, -70, 0, 5], [0.11, 0.47, 0.06, 15, 0, 0], [0.0, 0.47, -0.33, 5, 0, 0],
		[-0.05, 0.54, -0.13, 50, 6, 4], [0.09, 0.545, -0.08, -20, -8, 5], [0.0, 0.54, 0.09, 8, 0, -7], [-0.02, 0.535, -0.29, -12, 6, 0], [0.02, 0.6, -0.06, 75, 5, 10], [0.0, 0.595, -0.22, 28, -12, 4]]:
		k.box(Vector3(0.23, 0.062, 0.11), Vector3(b[0], b[1] + G, b[2]), BRICK.darkened(0.12 * (int(b[3]) % 3)), {"rot": Vector3(b[4], b[3], b[5]), "bevel": 0.008, "rough": 0.95})
	k.box(Vector3(0.4, 0.12, 0.5), Vector3(0, 0.39 + G, -0.1), FRAME)
	k.wear()
	tub(k, 1.0)
	for d: Array in [[7.3, 0.66, 6.0, 0.55], [16.8, 0.7, 7.0, 0.5], [29.0, 0.7, 5.0, 0.5], [11.5, 0.45, 2.5, 0.4]]:            # the paint gone there, down to rusty steel, on both sides
		for off: float in [0.004, -0.007]:
			Cone.spot(k, on.bind(off), Vector2(d[0], d[1]), Vector2(d[2], d[3]), 0, RUST, {"rough": 0.8})
			Cone.spot(k, on.bind(off * 1.4), Vector2(d[0] + 0.2, d[1] + 0.03), Vector2(d[2], d[3]) * 0.55, 0, BARE, {"metal": 0.4, "rough": 0.5})
	k.solid_box(Vector3(0.6, 0.2, 0.7), Vector3(0, 0.5 + G, -0.095))
	k.solid_box(Vector3(0.4, 0.14, 0.45), Vector3(0, 0.34 + G, -0.04))
	k.solid_box(Vector3(0.5, 0.26, 0.12), Vector3(0, 0.13 + G, 0.2))
	k.solid_cyl(0.199, 0.08, Vector3(0, G + 0.2, -0.71), Vector3(0, 0, 90))
	k.solid_box(Vector3(0.56, 0.05, 0.4), Vector3(0, 0.58 + G, 0.47), Vector3(-33, 0, 0))
	k.center_of_mass(Vector3(0, 0.02, -0.12))
	k.grip_a(Vector3(0.265, 0.675 + G, 0.66), Vector3(-1, 0, 0.2), Vector3(0, -0.6, -1))
	k.grip_b(Vector3(-0.265, 0.675 + G, 0.66), Vector3(1, 0, 0.2), Vector3(0, -0.6, -1))
	k.part(1, Vector3(0, 0.1, -0.1))
	k.part(2, Vector3(0.22, 0.1, 0.4))

## `bent` is how far its rim has been knocked in and down, 1 at most.
static func tub(k: PropKit, bent: float) -> void:
	var f := func(l: Array) -> PackedVector3Array: return _knocked(_line(l[0], l[1], l[2]), bent)
	Cone.skin(k, [[0.02, 0.3, 0.0], [0.17, 0.3, 0.0], [0.185, 0.32, 0.06], [0.223, 0.407, 0.36], [0.262, 0.493, 0.66], [0.3, 0.58, 0.96], [0.312, 0.585, 1.0]].map(f), GREEN, {"rough": 0.45})
	Cone.skin(k, [[0.305, 0.585, 0.96], [0.265, 0.5, 0.66], [0.225, 0.415, 0.36], [0.185, 0.335, 0.06], [0.02, 0.325, 0.0]].map(f), GREEN.darkened(0.45))
	Cone.skin(k, [[0.318, 0.57, 1.0], [0.33, 0.578, 1.04], [0.33, 0.595, 1.04], [0.318, 0.602, 1.0], [0.302, 0.595, 0.96], [0.302, 0.575, 0.95]].map(f), GREEN.lightened(0.25), {"rough": 0.4})

static func _knocked(line: PackedVector3Array, bent: float) -> PackedVector3Array:
	for d: Array in [[Vector3(0.05, 0.6 + G, 0.28), Vector3(0, -0.2, -0.13), 0.15], [Vector3(-0.33, 0.6 + G, -0.12), Vector3(0.14, -0.2, 0), 0.16], [Vector3(0.32, 0.6 + G, -0.25), Vector3(0.1, -0.16, 0), 0.13]]:
		for i in line.size():
			line[i] += (d[1] as Vector3) * bent * exp(-line[i].distance_squared_to(d[0]) / (float(d[2]) * float(d[2])))
	return line

## On the dented tub: `p` is how far round (0 to 32, 0 at +X, 8 at the back) and how far up its side, `off` it.
static func on(p: Vector2, off: float) -> Vector3:
	var l := [[0.185, 0.32, 0.06], [0.3, 0.58, 0.96]]
	var line := _knocked(_line(lerpf(l[0][0], l[1][0], p.y), lerpf(l[0][1], l[1][1], p.y), lerpf(l[0][2], l[1][2], p.y)), 1.0)
	var at := line[posmod(floori(p.x), 32)].lerp(line[posmod(floori(p.x) + 1, 32)], p.x - floorf(p.x))
	return at + (at * Vector3(1, 0, 1) + Vector3(0, 0, 0.1)).normalized() * off

## Round the tub `out` of the way up from its bottom: the front leans more than the back.
static func _line(half: float, y: float, out: float) -> PackedVector3Array:
	var near := lerpf(0.16, 0.27, out)
	var far := lerpf(-0.24, -0.46, out)
	var deep := (near - far) * 0.5 * (1.0 if half > 0.1 else 0.1)
	return Cone.oval(half, deep, 5.0, Vector3(0, y + G, (near + far) * 0.5))

static func build_broken(k: PropKit) -> void:
	var f := G
	Cone.chunk(k, Vector3(0.0, f, -0.12), Vector3(0, 6, 12), func(o: PropKit) -> void:            # the tub off its frame, torn at the rim
		tub(o, 1.0)
		o.box(Vector3(0.36, 0.1, 0.44), Vector3(0, 0.39 + G, -0.1), GREEN.darkened(0.6)))
	Cone.chunk(k, Vector3(-0.5, f, -0.3), Vector3(0, 40, 78), func(o: PropKit) -> void: Truck.wheel(o, 0.2, 0.09, Vector3.ZERO, Color(0.85, 0.83, 0.75), 6))
	for s: float in [1.0, -1.0]:
		Cone.chunk(k, Vector3(0.38 * s + 0.08, f, 0.4), Vector3(28, 14 * s, 0), func(o: PropKit) -> void:
			var way := [Vector3(0.2, 0.3, -0.1), Vector3(0.2, 0.3, 0.12), Vector3(0.26, 0.55, 0.47), Vector3(0.265, 0.67, 0.64)]
			for i in 3:
				o.rod(way[i], way[i + 1], 0.02, FRAME)
				o.ball(0.02, way[i], FRAME)
			o.rod(way[3] - (way[3] - way[2]).normalized() * 0.09, way[3] + Vector3(0, 0.012, 0.06), 0.028, GRIP))
		Cone.chunk(k, Vector3(0.06 + 0.12 * s, f, 0.42 + 0.1 * s), Vector3(-80, 60 * s, 0), func(o: PropKit) -> void:
			o.rod(Vector3(0, 0.3, 0.05), Vector3(0.04, 0.02, 0.2), 0.017, FRAME)
			o.rod(Vector3(0.01, 0.33, 0.24), Vector3(0.04, 0.02, 0.2), 0.017, FRAME))
	for b: Array in [[-0.3, 0.0, 0.12, 20], [0.42, 0.0, -0.2, 70], [0.36, 0.0, 0.08, -15], [-0.22, 0.0, 0.3, -50], [0.02, 0.2, -0.2, 35], [-0.08, 0.2, -0.02, -40], [0.1, 0.2, 0.0, 80]]:
		k.piece(Vector3(0.23, 0.062, 0.11), Vector3(b[0], f + 0.035 + b[1], b[2]), BRICK.darkened(0.12 * (int(b[3]) % 3)), {"rot": Vector3(0, b[3], 4.0 if b[1] > 0.0 else 0.0), "rough": 0.95})
