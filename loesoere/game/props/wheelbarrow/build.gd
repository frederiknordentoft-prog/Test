extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate", &"metal_tube"]
const Cone := preload("res://props/traffic_cone/build.gd")
const Truck := preload("res://props/hand_truck/build.gd")
const GREEN := Color(0.27, 0.55, 0.25)
const FRAME := Color(0.2, 0.2, 0.22)
const BRICK := Color(0.86, 0.3, 0.13)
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
	Cone.skin(k, [_line(0.02, 0.3, 0.0), _line(0.17, 0.3, 0.0), _line(0.185, 0.32, 0.06), _line(0.3, 0.58, 0.96), _line(0.312, 0.585, 1.0)], GREEN, {"rough": 0.45})
	Cone.skin(k, [_line(0.305, 0.585, 0.96), _line(0.185, 0.335, 0.06), _line(0.02, 0.325, 0.0)], GREEN.darkened(0.45))
	Cone.skin(k, [_line(0.318, 0.57, 1.0), _line(0.33, 0.578, 1.04), _line(0.33, 0.595, 1.04), _line(0.318, 0.602, 1.0), _line(0.302, 0.595, 0.96), _line(0.302, 0.575, 0.95)], GREEN.lightened(0.25), {"rough": 0.4})
	for b: Array in [[-0.13, 0.47, -0.2, 20, 0, 0], [0.12, 0.47, -0.22, -35, 4, 0], [-0.1, 0.47, 0.03, -70, 0, 5], [0.11, 0.47, 0.06, 15, 0, 0], [0.0, 0.47, -0.33, 5, 0, 0],
		[-0.05, 0.54, -0.13, 50, 6, 4], [0.09, 0.545, -0.08, -20, -8, 5], [0.0, 0.54, 0.09, 8, 0, -7], [-0.02, 0.535, -0.29, -12, 6, 0], [0.02, 0.6, -0.06, 75, 5, 10], [0.0, 0.595, -0.22, 28, -12, 4]]:
		k.box(Vector3(0.23, 0.062, 0.11), Vector3(b[0], b[1] + G, b[2]), BRICK.darkened(0.12 * (int(b[3]) % 3)), {"rot": Vector3(b[4], b[3], b[5]), "bevel": 0.008, "rough": 0.95})
	k.box(Vector3(0.4, 0.12, 0.5), Vector3(0, 0.39 + G, -0.1), FRAME)
	k.wear()
	k.box(Vector3(0.18, 0.15, 0.02), Vector3(0.05, 0.47 + G, 0.255), Color(0.45, 0.26, 0.14), {"rot": Vector3(18, 0, 18)})
	k.box(Vector3(0.22, 0.03, 0.05), Vector3(0.24, 0.6 + G, 0.24), Color(0.45, 0.26, 0.14), {"rot": Vector3(0, 40, -10)})
	k.box(Vector3(0.02, 0.12, 0.2), Vector3(-0.275, 0.48 + G, -0.05), Color(0.45, 0.26, 0.14), {"rot": Vector3(20, 0, 25)})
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

## Round the tub `out` of the way up from its bottom: the front leans more than the back.
static func _line(half: float, y: float, out: float) -> PackedVector3Array:
	var near := lerpf(0.16, 0.27, out)
	var far := lerpf(-0.24, -0.46, out)
	var deep := (near - far) * 0.5 * (1.0 if half > 0.1 else 0.1)
	return Cone.oval(half, deep, 5.0, Vector3(0, y + G, (near + far) * 0.5))

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.02, 0.28, 0.6), Vector3(0.28 * s, 0.1, -0.1), GREEN, {"rot": Vector3(0, 6 * s, -24 * s)})
		k.piece(Vector3(0.04, 0.04, 0.62), Vector3(0.26 * s, 0.14, 0.42), FRAME, {"rot": Vector3(-24, 5 * s, 0)})
		k.piece(Vector3(0.056, 0.056, 0.15), Vector3(0.28 * s, 0.3, 0.72), GRIP)
		k.piece(Vector3(0.035, 0.3, 0.035), Vector3(0.22 * s, -0.18, 0.2), FRAME, {"rot": Vector3(12, 0, 10 * s)})
	k.piece(Vector3(0.5, 0.26, 0.02), Vector3(0, 0.1, 0.24), GREEN, {"rot": Vector3(20, 0, 6)})
	k.piece(Vector3(0.5, 0.3, 0.02), Vector3(0, 0.12, -0.45), GREEN, {"rot": Vector3(-38, 0, -5)})
	for i in 2:
		k.piece(Vector3(0.09, 0.17, 0.36), Vector3(0.5, -0.05 - 0.19 * i, 0.1), Truck.TYRE, {"rot": Vector3(10 * i, 40, 0)})
	k.piece(Vector3(0.06, 0.18, 0.18), Vector3(0.54, -0.1, 0.17), Color(0.85, 0.83, 0.75), {"rot": Vector3(20, 40, 0)})
	for i in 8:
		k.piece(Vector3(0.22, 0.06, 0.11), Vector3(-0.15 + 0.1 * (i % 4), 0.02 + 0.09 * (i / 4), -0.25 + 0.12 * (i % 3)), BRICK.darkened(0.12 * (i % 3)), {"rot": Vector3(0, 37 * i, 8 * (i % 2)), "rough": 0.95})
