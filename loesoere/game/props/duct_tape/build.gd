extends RefCounted
const BITE := 0.15
const SHOVE := 0.6
const MAT := Defs.Mat.FABRIC
const ROUND := true
const Cone := preload("res://props/traffic_cone/build.gd")
const SILVER := Color(0.55, 0.58, 0.62)      ## the first colour: it is what sticks to him
const SIDE := Color(0.36, 0.38, 0.41)
const CARD := Color(0.72, 0.47, 0.24)
const METAL := {"metal": 0.35, "rough": 0.35}
const R := 0.095
const H := 0.062

## A roll of tape on its side, the loose end out along the floor.
static func build(k: PropKit) -> void:
	var h := H * 0.5
	k.stack(1)                # is always there: a roll of its own colour, inside the other
	_wall(k, 0.07, -h + 0.004, h - 0.012, SILVER, METAL)
	k.stack(2)                # only until one blow is left: then the crushed one of wear()
	roll(k, 0.0)
	k.main()
	# the loose end: off the roll on its edge, turning over until it lies on its flat
	var tail := []
	for i in 9:
		var t := i / 8.0
		var roll := Basis(Vector3.RIGHT, -PI * 0.5 * smoothstep(0.1, 0.85, t))
		var mid := Vector3(0.19 * t, -(h - 0.004) * smoothstep(0.1, 0.85, t), R + 0.05 * t * t)
		var line := PackedVector3Array()
		for c: Vector3 in [Vector3(0, -h + 0.002, 0.003), Vector3(0, h - 0.002, 0.003), Vector3(0, h - 0.002, -0.003), Vector3(0, -h + 0.002, -0.003)]:
			line.append(mid + roll * c)
		tail.append(line)
	Cone.skin(k, tail, SILVER.lightened(0.12), {"metal": 0.35, "rough": 0.35})
	for i in 4:
		k.box(Vector3(0.014, 0.006, 0.014), Vector3(0.19, -h + 0.004, R + 0.028 + 0.0148 * i), SILVER.lightened(0.12), {"rot": Vector3(0, 45, 0), "metal": 0.35, "rough": 0.35, "bevel": 0.001})
	k.wear()
	roll(k, 1.0)
	var mid: Array[Vector3] = []
	var up: Array[Vector3] = []
	for i in 13:                     # the outer turn let go, and stands off it in a curl
		var t := i / 12.0
		var a := deg_to_rad(-40.0 - 150.0 * t)
		mid.append(Vector3(sin(a), 0, cos(a)) * (R * 1.02 + 0.075 * pow(t, 0.8)) + Vector3(0, 0.004 + 0.02 * t, 0))
		up.append(Vector3(0.3 * t, 1, 0.5 * t))
	strip(k, mid, up, SILVER.lightened(0.12))
	k.solid_cyl(R, H)
	k.grip_a(Vector3(-0.074, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func roll(k: PropKit, flat: float) -> void:
	var h := H * 0.5
	_wall(k, R, -h + 0.004, h - 0.004, SILVER, METAL, flat)
	for s: Array in [[R, h - 0.004, R - 0.004, h], [R - 0.004, h, 0.083, h], [0.066, h, 0.053, h]]:
		_flat(k, s, SIDE, flat)
	for s: Array in [[0.083, h, 0.08, h + 0.002], [0.08, h + 0.002, 0.069, h + 0.002], [0.069, h + 0.002, 0.066, h]]:
		_flat(k, s, SILVER.lightened(0.15), flat)
	_flat(k, [0.053, -h, R, -h + 0.004], SIDE, flat)
	_wall(k, 0.054, h - 0.01, h + 0.004, CARD, {}, flat)
	_flat(k, [0.054, h + 0.004, 0.042, h + 0.004], CARD.lightened(0.12), flat)
	_wall(k, 0.042, h + 0.004, -h, CARD.darkened(0.25), {}, flat)

## Round, or `flat` from a tread on it: dented from two sides, the core buckled.
static func _round(r: float, y: float, flat: float) -> PackedVector3Array:
	var line := Cone.oval(r, r, 2.0, Vector3(0, y, 0))
	for i in line.size():
		var a := TAU * i / 32.0
		line[i] *= 1.0 + flat * (0.14 * cos(2.0 * (a - 0.5)) - 0.34 * exp(-pow(angle_difference(a, 2.1) / 0.42, 2.0)) - 0.2 * exp(-pow(angle_difference(a, 5.1) / 0.5, 2.0)))
		line[i].y = y
	return line

static func _wall(k: PropKit, r: float, from: float, to: float, color: Color, o := {}, flat := 0.0) -> void:
	Cone.skin(k, [_round(r, from, flat), _round(r, to, flat)], color, o)

static func _flat(k: PropKit, s: Array, color: Color, flat := 0.0) -> void:
	Cone.skin(k, [_round(s[0], s[1], flat), _round(s[2], s[3], flat)], color)

## A strip of tape along `mid`, its breadth along `up`, frayed at the far end.
static func strip(k: PropKit, mid: Array[Vector3], up: Array[Vector3], color: Color, wide := H - 0.004) -> void:
	var lines := []
	var ends := [[], [], [], []]                # its last bit is in four threads
	for i in mid.size():
		var way := (mid[mini(i + 1, mid.size() - 1)] - mid[maxi(i - 1, 0)]).normalized()
		var u := up[mini(i, up.size() - 1)].normalized() * wide * 0.5
		var out := way.cross(u).normalized() * 0.002
		if i < mid.size() - 1:
			lines.append(PackedVector3Array([mid[i] - u + out, mid[i] + u + out, mid[i] + u - out, mid[i] - u - out]))
		if i >= mid.size() - 2:
			for n in 4:
				var last := i == mid.size() - 1
				var at: Vector3 = mid[i] + u * (n - 1.5) * 0.5 + (way * [0.0, 0.022, 0.008, 0.03][n] if last else Vector3.ZERO)
				var half := u * (0.03 if last else 0.25)
				ends[n].append(PackedVector3Array([at - half + out, at + half + out, at + half - out, at - half - out]))
	Cone.skin(k, lines, color, METAL)
	for e: Array in ends:
		Cone.skin(k, e, color, METAL)

static func build_broken(k: PropKit) -> void:
	var f := -0.032
	var h := H * 0.5
	for p: Array in [[-75.0, 75.0, Vector3(-0.06, f, -0.06), Vector3(0, 205, 4)], [-50.0, 50.0, Vector3(0.12, f, -0.05), Vector3(-6, 110, 0)], [-42.0, 42.0, Vector3(-0.1, f, 0.09), Vector3(-80, -30, 0)]]:      # what is left of the roll, in arcs
		Cone.chunk(k, p[2], p[3], func(o: PropKit) -> void:
			Cone.arc(o, [Vector2(0.056, -h), Vector2(R, -h), Vector2(R, h), Vector2(0.056, h)], p[0], p[1], SILVER, METAL, 5.0)
			Cone.arc(o, [Vector2(0.058, h), Vector2(R - 0.003, h), Vector2(R - 0.003, h + 0.002), Vector2(0.058, h + 0.002)], p[0] + 1.0, p[1] - 1.0, SIDE)
			Cone.arc(o, [Vector2(0.068, h), Vector2(0.082, h), Vector2(0.082, h + 0.004), Vector2(0.068, h + 0.004)], p[0] + 1.0, p[1] - 1.0, SILVER.lightened(0.15)))
	for p: Array in [[110.0, Vector3(0.02, f, 0.03), Vector3(3, 20, 0)], [65.0, Vector3(0.07, f, 0.12), Vector3(-86, 60, 0)]]:            # the cardboard core
		Cone.chunk(k, p[1], p[2], func(o: PropKit) -> void: Cone.arc(o, [Vector2(0.041, -h), Vector2(0.053, -h), Vector2(0.053, 0), Vector2(0.053, h), Vector2(0.041, h), Vector2(0.041, 0)], -p[0], p[0], CARD, {}, 9.0))
	for p: Array in [[Vector3(0.18, f, 0.07), 15.0, 0.2], [Vector3(-0.02, f, 0.17), 170.0, 0.17]]:           # strips, crumpled
		Cone.chunk(k, p[0], Vector3(0, p[1], 0), func(o: PropKit) -> void:
			var mid: Array[Vector3] = []
			var up: Array[Vector3] = []
			for i in 13:
				var t := i / 12.0
				mid.append(Vector3(float(p[2]) * t, 0.016 * absf(sin(t * 7.0 + p[1])), 0.018 * sin(t * 5.0)))
				up.append(Vector3(0.1 * sin(t * 9.0), 0.5 * sin(t * 6.0 + p[1]), 1.0))
			strip(o, mid, up, SILVER.lightened(0.12)))
