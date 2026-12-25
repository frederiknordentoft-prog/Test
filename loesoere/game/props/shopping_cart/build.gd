extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.METAL
const WIRE := Color(0.42, 0.46, 0.52)
const RIM := Color(0.86, 0.88, 0.9)
const RED := Color(0.85, 0.1, 0.09)
const RUBBER := Color(0.08, 0.08, 0.09)
## The basket: right half of its four corners, and how it narrows to the front (-Z) and down.
const TOP_BACK := Vector3(0.27, 0.37, 0.36)
const TOP_FRONT := Vector3(0.21, 0.31, -0.48)
const LOW_BACK := Vector3(0.235, -0.04, 0.31)
const LOW_FRONT := Vector3(0.175, 0.0, -0.4)
const FLIP := Vector3(-1, 1, 1)
const Cone := preload("res://props/traffic_cone/build.gd")

## Pushed by the red bar at +Z.
static func build(k: PropKit) -> void:
	k.stack(1)                                                  # is always there
	side(k, Vector3.ONE, 0.0)
	k.stack(2)                                                  # only until one blow is left: then the bent ones of wear()
	side(k, FLIP, 0.0)
	front(k, 0.0)
	k.main()
	for s: Vector3 in [Vector3.ONE, FLIP]:
		k.rod(LOW_BACK * s, LOW_FRONT * s, 0.013, RIM)
		k.rod(Vector3(0.25, 0.47, 0.47) * s, Vector3(0.235, -0.36, 0.34) * s, 0.017, RIM)       # up from the back wheel to the bar
		k.rod(Vector3(0.235, -0.36, 0.34) * s, Vector3(0.18, -0.36, -0.36) * s, 0.017, RIM)
		k.rod(Vector3(0.2, -0.36, -0.1) * s, Vector3(0.175, -0.01, -0.36) * s, 0.015, RIM)
		k.ball(0.034, TOP_FRONT * s, RED)
		for w: Vector3 in [Vector3(0.235, -0.45, 0.35), Vector3(0.18, -0.45, -0.37)]:
			wheel(k, w * s)
	for i in 5:                                                 # back and floor
		var x := (i - 2) / 2.0
		var f := Vector3(x, 1, 1)
		k.rod(LOW_FRONT * f, LOW_BACK * f, 0.0075, WIRE)
		k.rod(LOW_BACK * f, TOP_BACK * f, 0.0075, WIRE)
	for i in 6:
		var p := LOW_BACK.lerp(LOW_FRONT, i / 5.0)
		k.rod(p, p * FLIP, 0.0075, WIRE)
	k.rod(TOP_BACK, TOP_BACK * FLIP, 0.015, RIM)
	for z: float in [-0.36, -0.12, 0.12, 0.34]:                 # the rack under it
		k.rod(Vector3(0.2, -0.36, z), Vector3(-0.2, -0.36, z), 0.012, RIM)
	k.rod(Vector3(0.25, 0.47, 0.47), Vector3(-0.25, 0.47, 0.47), 0.024, RED, {"rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.24 * s, 0.47, 0.47), Vector3(0.29 * s, 0.47, 0.47), 0.03, RUBBER)
	k.box(Vector3(0.38, 0.022, 0.17), Vector3(0, 0.22, 0.24), RED, {"rot": Vector3(16, 0, 0), "rough": 0.4})      # the child's seat
	k.wear()                                                    # one side beaten in with a hole through it, the front with it
	side(k, FLIP, 1.0)
	front(k, 1.0)
	k.solid_box(Vector3(0.52, 0.38, 0.84), Vector3(0, 0.17, -0.06))
	k.solid_box(Vector3(0.5, 0.17, 0.82), Vector3(0, -0.425, 0))
	k.solid_box(Vector3(0.58, 0.07, 0.07), Vector3(0, 0.47, 0.46))
	k.solid_box(Vector3(0.5, 0.36, 0.05), Vector3(0, -0.17, 0.35))
	k.center_of_mass(Vector3(0, -0.2, 0))
	k.grip_a(Vector3(0.18, 0.47, 0.48), Vector3(-1, 0.5, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.18, 0.47, 0.48), Vector3(1, 0.5, 0), Vector3(0, 0, -1))

## On one side of the basket: `t` from the back to the front, `h` from the rim down. `bent` presses it in and down at the middle.
static func on(t: float, h: float, s: Vector3, bent: float) -> Vector3:
	var d := bent * exp(-pow((t - 0.52) / 0.24, 2.0)) * exp(-pow(h / 0.55, 2.0))
	return (TOP_BACK.lerp(TOP_FRONT, t).lerp(LOW_BACK.lerp(LOW_FRONT, t), h) - Vector3(0.19, 0.13, 0) * d) * s

## A wire through these points.
static func wire(k: PropKit, n: int, r: float, color: Color, where: Callable) -> void:
	for i in n:
		k.rod(where.call(float(i) / n), where.call((i + 1.0) / n), r, color)

static func side(k: PropKit, s: Vector3, bent: float) -> void:
	var n := 1 if bent == 0.0 else 9
	for i in 9:
		var t := i / 8.0
		if bent > 0.0 and i in [4, 5]:                             # those are torn: a stump above and below, out of line
			k.rod(on(t, 0.0, s, bent), on(t + 0.05, 0.2, s, bent) + Vector3(0.06, 0, 0) * s, 0.0075, WIRE)
			k.rod(on(t, 0.72, s, bent) + Vector3(0.09 - 0.05 * (i - 4), 0, 0) * s, on(t, 1.0, s, bent), 0.0075, WIRE)
			continue
		wire(k, n, 0.0075, WIRE, func(h: float) -> Vector3: return on(t, h, s, bent))
	for i in 3:
		var h := 0.25 + 0.27 * i
		if bent > 0.0 and i < 2:
			wire(k, 5, 0.0075, WIRE, func(t: float) -> Vector3: return on(t * 0.44, h, s, bent) - Vector3(0.07 * smoothstep(0.7, 1.0, t), 0, 0) * s)
			wire(k, 4, 0.0075, WIRE, func(t: float) -> Vector3: return on(1.0 - t * 0.3, h, s, bent) + Vector3(0.08 * smoothstep(0.6, 1.0, t), 0, 0) * s)
			continue
		wire(k, n, 0.0075, WIRE, func(t: float) -> Vector3: return on(t, h, s, bent))
	wire(k, n, 0.015, RIM, func(t: float) -> Vector3: return on(t, 0.0, s, bent))

## The front of it, its rim pushed in when `bent`.
static func front(k: PropKit, bent: float) -> void:
	var at := func(x: float, h: float) -> Vector3:
		return TOP_FRONT.lerp(LOW_FRONT, h) * Vector3(x, 1, 1) + Vector3(0, -0.05, 0.12) * bent * exp(-pow((x + 0.1) / 0.45, 2.0)) * (1.0 - h)
	var n := 1 if bent == 0.0 else 8
	for i in 5:
		wire(k, 1, 0.0075, WIRE, func(h: float) -> Vector3: return at.call((i - 2) / 2.0, h))
	for h: float in [0.25, 0.52, 0.79]:
		wire(k, n, 0.0075, WIRE, func(t: float) -> Vector3: return at.call(1.0 - 2.0 * t, h))
	wire(k, n, 0.015, RIM, func(t: float) -> Vector3: return at.call(1.0 - 2.0 * t, 0.0))

static func wheel(k: PropKit, w: Vector3) -> void:
	k.cyl(0.06, 0.034, w, RUBBER, {"rot": Vector3(0, 0, 90)})
	k.cyl(0.026, 0.04, w, RIM, {"rot": Vector3(0, 0, 90)})
	k.box(Vector3(0.056, 0.05, 0.05), w + Vector3(0, 0.075, 0), RED)

static func build_broken(k: PropKit) -> void:
	var f := -0.5
	for s: float in [1.0, -1.0]:                                # both sides, laid down outwards
		Cone.chunk(k, Vector3(0.42 * s, f, -0.06 - 0.06 * s), Vector3(2, 8 * s, -84 * s), func(o: PropKit) -> void:
			side(o, Vector3(s, 1, 1), 1.0 if s < 0.0 else 0.0)
			o.rod(LOW_BACK * Vector3(s, 1, 1), LOW_FRONT * Vector3(s, 1, 1), 0.013, RIM)
			o.ball(0.034, TOP_FRONT * Vector3(s, 1, 1), RED))
	Cone.chunk(k, Vector3(0.0, f, -0.52), Vector3(-76, 10, 0), front.bind(1.0))
	Cone.chunk(k, Vector3(0.0, f, 0.0), Vector3(3, -6, 4), func(o: PropKit) -> void:                    # the frame it rolled on, a wheel still under it
		for s: Vector3 in [Vector3.ONE, FLIP]:
			o.rod(Vector3(0.235, -0.36, 0.34) * s, Vector3(0.18, -0.36, -0.36) * s, 0.017, RIM)
		for z: float in [-0.36, -0.12, 0.12, 0.34]:
			o.rod(Vector3(0.2, -0.36, z), Vector3(-0.2, -0.36, z), 0.012, RIM)
		wheel(o, Vector3(-0.18, -0.45, -0.37)))
	Cone.chunk(k, Vector3(-0.02, f, 0.55), Vector3(70, 7, 0), func(o: PropKit) -> void:                  # the bar he pushed it by
		o.rod(Vector3(0.25, 0, 0), Vector3(-0.25, 0, 0), 0.024, RED, {"rough": 0.4})
		for s: float in [1.0, -1.0]:
			o.rod(Vector3(0.24 * s, 0, 0), Vector3(0.29 * s, 0, 0), 0.03, RUBBER)
			o.rod(Vector3(0.25 * s, 0, 0), Vector3((0.24 + 0.03 * s) * s, -0.22 - 0.06 * s, -0.04), 0.017, RIM))
	Cone.chunk(k, Vector3(0.05, f + 0.05, 0.1), Vector3(9, 24, 6), func(o: PropKit) -> void: o.box(Vector3(0.38, 0.022, 0.17), Vector3.ZERO, RED, {"rough": 0.4}))
	for p: Array in [[Vector3(0.42, f, 0.45), 30.0, 86.0], [Vector3(-0.42, f, 0.5), -60.0, 90.0], [Vector3(0.36, f, -0.56), 110.0, 88.0]]:
		Cone.chunk(k, p[0], Vector3(0, p[1], p[2]), wheel.bind(Vector3.ZERO))
