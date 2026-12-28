extends RefCounted
const BITE := 0.1
const SHOVE := 0.6
const MAT := Defs.Mat.FABRIC
const Bits := preload("res://props/stand_mixer/build.gd")
const RED := Color(0.62, 0.07, 0.08)
const CREAM := Color(0.94, 0.85, 0.65)
const DARK := Color(0.12, 0.09, 0.16)
const GOLD := Color(0.88, 0.5, 0.12)
const BACK := Color(0.66, 0.5, 0.36)
const W := 0.8
const Y := -0.055                      ## its underside

const EDGE := [Vector2(-0.4, -0.45), Vector2(0.4, -0.45), Vector2(0.4, 0.56), Vector2(-0.4, 0.56)]

## A small Persian rug, not quite rolled out: a frame, a star in the middle and a fringe at the end. It is cloth, and lies
## in soft waves that grow towards the loose end.
static func build(k: PropKit) -> void:
	pattern(k, PackedVector2Array(EDGE), wave)
	Bits.sheet(k, PackedVector2Array(EDGE), func(p: Vector2) -> Vector3: return wave(p, -0.007), BACK.darkened(0.2), {"rough": 1.0, "under": BACK}, 0.05)
	for i in 14:
		fringe(k, i, wave)
	# the end that is still rolled up shows its back
	k.cyl(0.06, W, Vector3(0, Y + 0.06, -0.47), BACK, {"rot": Vector3(0, 0, 90), "rough": 1.0})
	for s: float in [1.0, -1.0]:
		k.cyl(0.047, 0.006, Vector3(s * (W * 0.5 + 0.001), Y + 0.06, -0.47), RED, {"rot": Vector3(0, 0, 90)})
		k.cyl(0.03, 0.008, Vector3(s * (W * 0.5 + 0.002), Y + 0.06, -0.47), CREAM, {"rough": 0.9, "rot": Vector3(0, 0, 90)})
	k.wear()
	# worn through: ragged holes one sees the threads across, a corner in tatters, and wool that has come loose
	var on := func(p: Vector2) -> Vector3: return wave(p, 0.015)
	for h: Array in [[Vector2(0.17, 0.33), 0.1, 4, 25.0], [Vector2(-0.2, -0.03), 0.075, 9, -40.0], [Vector2(-0.27, 0.44), 0.06, 2, 10.0]]:
		var r: float = h[1]
		Bits.sheet(k, Bits.torn_edge(Bits.blob(r * 1.25, 0.25, h[2], h[0], Vector2(1.2, 0.85)), 0.008, h[2], 0.02), on, BACK, {"rough": 1.0})
		Bits.sheet(k, Bits.torn_edge(Bits.blob(r * 0.95, 0.25, h[2], h[0], Vector2(1.2, 0.85)), 0.008, (h[2] as int) + 1, 0.02), func(p: Vector2) -> Vector3: return wave(p, 0.017), DARK.darkened(0.5), {"rough": 1.0})
		for i in 5:
			var t := Transform2D(deg_to_rad(h[3]), h[0])
			var x := (i - 2) * r * 0.45
			var z := r * 0.8 * sqrt(1.0 - pow(x / r / 1.3, 2.0))
			for j in 4:
				k.rod(wave(t * Vector2(x + 0.005 * (j % 2), lerpf(-z, z, j / 4.0)), 0.019), wave(t * Vector2(x + 0.005 * ((j + 1) % 2), lerpf(-z, z, (j + 1) / 4.0)), 0.019), 0.0045, CREAM if i % 2 else BACK)
	for l: Array in [[Vector2(0.39, 0.12), 1.0, RED], [Vector2(0.39, 0.4), 1.0, CREAM], [Vector2(-0.39, 0.2), -1.0, RED], [Vector2(-0.39, -0.15), -1.0, CREAM]]:
		var was := wave(l[0], 0.012)
		for i in range(1, 11):
			var p := (l[0] as Vector2) + Vector2(l[1] * 0.009 * i, 0.02 * sin(i * 0.7) + 0.006 * i)
			var now := Vector3(p.x, Y + 0.008, p.y)
			k.rod(was, now, 0.005, l[2])
			was = now
	k.solid_box(Vector3(W, 0.03, 1.1), Vector3(0, Y + 0.015, 0.09))
	k.solid_cyl(0.06, W, Vector3(0, Y + 0.06, -0.47), Vector3(0, 0, 90))
	# he has it by the edges right under the roll, and the rest hangs down before him
	k.grip_a(Vector3(-W * 0.5 + 0.03, Y + 0.035, -0.39), Vector3(0, 0.97, -0.27), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5 - 0.03, Y + 0.035, -0.39), Vector3(0, 0.97, -0.27), Vector3(-1, 0, 0))

## Where the cloth is, `lift` above its underside.
static func wave(p: Vector2, lift := 0.0) -> Vector3:
	var loose := smoothstep(-0.45, 0.6, p.y)
	return Vector3(p.x, Y + 0.008 + lift + 0.02 * loose * (1.0 + sin(p.x * 17.0 + 1.6 * sin(p.y * 5.0))), p.y)

## All that is woven into it, or what of it is inside `edge`.
static func pattern(k: PropKit, edge: PackedVector2Array, on: Callable) -> void:
	var mid := Vector2(0, 0.06)
	var figures := [[EDGE, RED]]
	for f: Array in [[W - 0.07, 0.93, CREAM, 0.045], [W - 0.2, 0.8, DARK, 0.05]]:
		var a := Vector2(f[0], f[1]) * 0.5
		var b := a - Vector2.ONE * float(f[3])
		for i in 4:
			var c := Vector2([1, 1, -1, -1][i], [1, -1, -1, 1][i])
			var d := Vector2([1, -1, -1, 1][i], [-1, -1, 1, 1][i])
			figures.append([[mid + a * c, mid + a * d, mid + b * d, mid + b * c], f[2]])
	for f: Array in [[0.36, CREAM], [0.27, DARK], [0.19, GOLD], [0.09, CREAM]]:
		var star := []
		for i in 16:
			star.append(mid + Vector2.RIGHT.rotated(TAU * i / 16.0) * float(f[0]) * (0.71 if i % 2 == 0 else 0.54))
		figures.append([star, f[1]])
	for x: float in [0.19, -0.19]:
		for z: float in [0.31, -0.19]:
			figures.append([[Vector2(x - 0.06, z), Vector2(x, z - 0.06), Vector2(x + 0.06, z), Vector2(x, z + 0.06)], GOLD])
	for i in figures.size():
		for part in Geometry2D.intersect_polygons(PackedVector2Array(figures[i][0]), edge):
			var lift := 0.0 if i == 0 else 0.0035 + 0.0022 * maxi(i - 8, 0) if i < 13 else 0.0035
			Bits.sheet(k, part, func(p: Vector2) -> Vector3: return on.call(p, lift), figures[i][1], {"rough": 1.0}, 0.05)

static func fringe(k: PropKit, i: int, on: Callable) -> void:
	var x := -0.364 + 0.056 * i
	var to := x + 0.012 * (i % 3 - 1)
	for s: float in [-0.012, 0.004]:
		k.rod(on.call(Vector2(x + s, 0.55), 0.0), on.call(Vector2(to + s * 1.6, 0.645), -0.002), 0.009, CREAM, {"top": 0.006})

static func build_broken(k: PropKit) -> void:
	# torn in six: each has its part of the pattern, and the last two the fringe
	for i in 6:
		var mid := Vector2(-0.2 + 0.4 * (i % 2), -0.27 + 0.33 * (i / 2))
		var edge := Bits.torn_edge(PackedVector2Array([mid + Vector2(-0.2, -0.17), mid + Vector2(0.2, -0.15 - 0.04 * (i % 2)), mid + Vector2(0.2, 0.165), mid + Vector2(-0.2, 0.165)]), 0.02, i + 3)
		var folds := Bits.folds(0.06, i)
		var on := func(p: Vector2, lift := 0.0) -> Vector3: return (folds.call(p - mid) as Vector3) + Vector3(0, lift, 0)
		Bits.chunk(k, Vector3(0.36, 0.04, 0.3), Vector3(mid.x * 1.25, 0.01 * i, mid.y * 1.2 + 0.03 * (i % 2)), Vector3(0, [14, -18, -24, 16, 20, -13][i], 0), func(c: PropKit) -> void:
			pattern(c, edge, on)
			for part in Geometry2D.intersect_polygons(edge, PackedVector2Array(EDGE)):
				Bits.sheet(c, part, func(p: Vector2) -> Vector3: return on.call(p, -0.004), BACK.darkened(0.2), {"rough": 1.0, "under": BACK}, 0.05)
			for j in 7 if i > 3 else 0:
				fringe(c, j + 7 * (i - 4), on))
	Bits.chunk(k, Vector3(0.6, 0.1, 0.1), Vector3(0, 0.03, -0.58), Vector3(0, 7, 0), func(c: PropKit) -> void:
		c.cyl(0.05, 0.6, Vector3.ZERO, BACK, {"rot": Vector3(0, 0, 90), "rough": 1.0})
		for s: float in [1.0, -1.0]:
			c.cyl(0.04, 0.006, Vector3(s * 0.301, 0, 0), RED, {"rot": Vector3(0, 0, 90)})
			c.cyl(0.024, 0.008, Vector3(s * 0.302, 0, 0), CREAM, {"rot": Vector3(0, 0, 90)}))
