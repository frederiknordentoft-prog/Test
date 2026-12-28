extends RefCounted
const BITE := 0.5
const SHOVE := 0.8
const TOUGH := 700.0               ## rubber and steel cord: it gives way and springs back
const MAT := Defs.Mat.FABRIC           ## nearest to rubber: soft, and dull to hit with
const Cone := preload("res://props/traffic_cone/build.gd")
const RUBBER := Color(0.085, 0.085, 0.095)
const TREAD := Color(0.2, 0.2, 0.215)
const STEEL := Color(0.6, 0.61, 0.64)  ## the cords in it
const TORN := [0, 1, 2, 3, 4, 5]        ## the blocks of the tread that come off
const WHITE := Color(0.93, 0.93, 0.9)
const R := {"rough": 0.95}
const R_B := {"rough": 0.96}   ## boxes: a surface of their own, for in one with rods they are lost (PropKit)

## 63 cm across with a 36 cm hole, lying as it is stacked: it goes down over a head.
static func build(k: PropKit) -> void:
	k.stack(1)                               # is always there
	for s: float in [1.0, -1.0]:
		k.ring(0.302, 0.115, Vector3(0, 0.04 * s, 0), RUBBER, R)
		k.ring(0.21, 0.03, Vector3(0, 0.083 * s, 0), TREAD, R)
		k.ring(0.283, 0.012, Vector3(0, 0.0905 * s, 0), TREAD, R)
	k.ring(0.302, 0.1, Vector3.ZERO, RUBBER, R)
	for i in 28:                             # the tread: slanting blocks, two rows, and the shoulders up over the edge
		k.stack(2 if i in TORN else 1)       # those are there only until one blow is left
		tread(k, 360.0 * i / 28.0)
	k.main()
	for side: float in [40.0, 220.0]:
		letters(k, side)
	k.wear()                                 # the tread is coming off in a strip, down to the steel cords
	Cone.arc(k, [Vector2(0.29, -0.075), Vector2(0.303, -0.072), Vector2(0.303, 0.072), Vector2(0.29, 0.075)], -8, 70, TREAD.lightened(0.12), R, 5.0)
	for i in 6:
		var y := -0.06 + 0.024 * i
		Cone.arc(k, [Vector2(0.3, y - 0.004), Vector2(0.3065, y - 0.004), Vector2(0.3065, y + 0.004), Vector2(0.3, y + 0.004)], -7 + 5 * (i % 2), 68 - 4 * (i % 3), STEEL)
	for i in 6:
		var t := i / 5.0
		tread(k, 66.0 - 40.0 * t, 0.312 + 0.16 * pow(t, 1.4), 28.0 * t + 0.1)
	Cone.spot(k, on, Vector2(-0.33, 0.245), Vector2(0.12, 0.034), 14, STEEL.darkened(0.25), R)                 # and the side is cut open
	Cone.crack(k, on.bind(0.004), [Vector2(-0.4, 0.232), Vector2(-0.34, 0.243), Vector2(-0.27, 0.26)] as Array[Vector2], 0.02, Color(0.01, 0.01, 0.01), R)
	k.solid_cyl(0.31, 0.2)
	# under it and before its middle: up and back from his face
	k.grip_a(Vector3(-0.235, -0.1, 0.2), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.235, -0.1, 0.2), Vector3(0, 0, -1), Vector3(-1, 0, 0))

## One stretch of tread: a block in each row, slanting, and its shoulders up over the edge. `r` is how far out.
static func tread(k: PropKit, turn: float, r := 0.298, lean := 0.0) -> void:
	var out := Vector3(sin(deg_to_rad(turn)), 0, cos(deg_to_rad(turn)))
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.052, 0.07, 0.024), out * r + Vector3(0, 0.04 * s, 0), TREAD, {"rot": Vector3(0, turn + lean, 20.0 * s), "bevel": 0.005}.merged(R_B))
		if lean == 0.0:
			k.box(Vector3(0.044, 0.02, 0.046), out * (r - 0.017) + Vector3(0, 0.078 * s, 0), TREAD, {"rot": Vector3(42.0 * s, turn, 0), "bevel": 0.005}.merged(R_B))

## Raised and white, too small to read.
static func letters(k: PropKit, side: float) -> void:
	for i in 6:
		if i != 3:
			var a := deg_to_rad(side + 11.0 * (i - 2.5))
			k.box(Vector3(0.028 if i % 2 == 0 else 0.034, 0.012, 0.036), Vector3(sin(a), 0, cos(a)) * 0.24 + Vector3(0, 0.096, 0), WHITE, {"rot": Vector3(0, rad_to_deg(a), 0), "bevel": 0.003})

## On the upper side of the tyre: `p` is how far round, m, and how far out.
static func on(p: Vector2, lift := 0.002) -> Vector3:
	var a := p.x / 0.245
	return Vector3(sin(a) * p.y, 0.04 + sqrt(maxf(0.0575 * 0.0575 - pow(p.y - 0.2445, 2.0), 0.0)) + lift, cos(a) * p.y)

static func build_broken(k: PropKit) -> void:
	var section: PackedVector2Array = [Vector2(0.19, -0.083), Vector2(0.215, -0.098), Vector2(0.27, -0.093), Vector2(0.293, -0.07), Vector2(0.293, 0.07), Vector2(0.27, 0.093), Vector2(0.215, 0.098), Vector2(0.19, 0.083),
		Vector2(0.198, 0.07), Vector2(0.22, 0.078), Vector2(0.258, 0.073), Vector2(0.272, 0.05), Vector2(0.272, -0.05), Vector2(0.258, -0.073), Vector2(0.22, -0.078), Vector2(0.198, -0.07)]
	for p: Array in [[3, Vector3(-0.18, -0.1, -0.2), Vector3(0, 215, 4)], [2, Vector3(0.2, -0.1, -0.21), Vector3(-6, 140, 0)], [3, Vector3(0.24, -0.1, 0.15), Vector3(0, 55, -5)],
			[2, Vector3(-0.03, -0.1, 0.03), Vector3(-90, 15, 0)], [2, Vector3(-0.27, -0.1, 0.17), Vector3(-72, -50, 0)]]:       # lying as they lay, or with the tread up
		Cone.chunk(k, p[1], p[2], func(o: PropKit) -> void:
			var half: float = (p[0] + 0.5) * 360.0 / 28.0
			Cone.arc(o, section, -half, half, RUBBER.lightened(0.05), R, 4.0)
			for y: float in [-0.06, -0.03, 0.0, 0.03, 0.06]:                      # the cords, out of the torn ends
				for s: float in [1.0, -1.0]:
					var a := deg_to_rad(half * s)
					var end := Vector3(sin(a), 0, cos(a)) * 0.282 + Vector3(0, y, 0)
					o.rod(end, end + Vector3(cos(a) * s * 0.03, y * 0.2, -sin(a) * s * 0.03 + 0.012 * sin(y * 90)), 0.004, STEEL)
			for i in range(-p[0], p[0] + 1):
				tread(o, 360.0 * i / 28.0)
			if p[0] == 3:
				letters(o, 4.0))
