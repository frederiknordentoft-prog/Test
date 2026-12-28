extends RefCounted
const BITE := 0.5
const SHOVE := 0.8
const MAT := Defs.Mat.PLASTIC
const Pot := preload("res://props/stock_pot/build.gd")
const RED := Color(0.86, 0.07, 0.09)
const WHITE := Color(0.97, 0.97, 0.95)
const CLIP := Color(0.2, 0.21, 0.23)
const SIDE := 0.5                      ## three squares of this on top of one another make the star
const WALL := -0.055

## A red star with twelve points and -50% on both sides, 78 cm across.
static func build(k: PropKit) -> void:
	k.stack(1)
	_piece(k, CELLS[0])
	k.stack(2)
	_piece(k, PackedVector2Array([Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]))
	k.wear()                                                    # cracked right through, folded back at the cracks, and one corner gone
	for i: int in [1, 2]:
		Pot.moved(k, BENT[i], func(p: PropKit) -> void: _piece(p, CELLS[i]))
	k.mount()
	for at: Vector3 in [Vector3(-0.19, 0.33, 0), Vector3(0.19, 0.33, 0)]:
		k.box(Vector3(0.07, 0.1, 0.03), at + Vector3(0, 0.03, WALL + 0.015), CLIP, {"bevel": 0.006})
		k.box(Vector3(0.05, 0.03, 0.07), at + Vector3(0, 0.035, -0.01), CLIP.lightened(0.15), {"bevel": 0.006})
		k.box(Vector3(0.05, 0.07, 0.016), at + Vector3(0, 0.005, 0.028), CLIP.lightened(0.15), {"bevel": 0.005})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.06, 0.06, 0.05), Vector3(s * 0.4, -0.11, WALL + 0.025), CLIP, {"bevel": 0.006})
	k.solid_box(Vector3(0.6, 0.6, 0.034))
	k.solid_box(Vector3(0.44, 0.44, 0.034), Vector3.ZERO, Vector3(0, 0, 45))
	k.solid_box(Vector3(0.1, 0.1, 0.11))
	k.grip_a(Vector3(-0.29, -0.01, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.29, -0.01, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

## The sign cut up along two jagged cracks and over two corners; the middle one with the 5 and the 0 stays as it was.
const CELLS: Array[PackedVector2Array] = [
	[Vector2(-0.152, 1), Vector2(-0.152, 0.17), Vector2(-0.172, 0.1), Vector2(-0.16, 0.03), Vector2(-0.172, -0.05), Vector2(-0.15, -0.12), Vector2(-0.17, -0.2), Vector2(-0.15, -1), Vector2(0.075, -1), Vector2(0.075, -0.26), Vector2(0.1, -0.18), Vector2(0.076, -0.1), Vector2(0.092, -0.02), Vector2(0.074, 0.06), Vector2(0.09, 0.13), Vector2(0.07, 0.21), Vector2(0.08, 1)],
	[Vector2(-0.16, 1), Vector2(-0.16, 0.17), Vector2(-0.18, 0.1), Vector2(-0.168, 0.03), Vector2(-0.18, -0.05), Vector2(-0.158, -0.12), Vector2(-0.178, -0.2), Vector2(-0.158, -1), Vector2(-1, -1), Vector2(-1, 1)],
	[Vector2(0.088, 1), Vector2(0.078, 0.21), Vector2(0.15, 0.235), Vector2(0.175, 0.155), Vector2(0.24, 0.17), Vector2(0.265, 0.1), Vector2(1, 0.12), Vector2(1, -1), Vector2(0.083, -1), Vector2(0.083, -0.26), Vector2(0.108, -0.18), Vector2(0.084, -0.1), Vector2(0.1, -0.02), Vector2(0.082, 0.06), Vector2(0.098, 0.13), Vector2(0.078, 0.205)]]
const BENT: Array[Transform3D] = [Transform3D.IDENTITY, Transform3D(Basis(Vector3(0.97, 0, 0.24), Vector3(0, 1, 0), Vector3(-0.24, 0, 0.97)), Vector3(-0.004, 0, 0.0)), Transform3D(Basis(Vector3(0.98, 0.05, -0.19), Vector3(-0.05, 1, 0), Vector3(0.19, 0.01, 0.98)), Vector3(0.002, -0.004, 0.0))]

## What of the star lies inside `cell`: the white rim, the red, and its share of -50% on both sides.
static func _piece(k: PropKit, cell: PackedVector2Array) -> void:
	for part in Geometry2D.intersect_polygons(_star(SIDE + 0.05), cell):
		# on a piece the white stops where the red begins, or the two would lie in the same plane along the crack
		for rim in (Geometry2D.clip_polygons(part, _star(SIDE)) if cell.size() > 4 else [part]):
			Pot.plate(k, rim, 0.02, WHITE, {"rough": 0.5})
	for part in Geometry2D.intersect_polygons(_star(SIDE), cell):
		Pot.plate(k, part, 0.028, RED, {"rough": 0.5})
	for s: float in [1.0, -1.0]:
		for ink in _ink():
			if s < 0.0:
				for i in ink.size():
					ink[i].x *= -1.0
			for part in Geometry2D.intersect_polygons(ink, cell):
				Pot.plate(k, part, 0.012, WHITE, {"rough": 0.76, "xf": Transform3D(Basis.IDENTITY, Vector3(0, 0, s * 0.013))})

## Twelve points: three squares on top of one another.
static func _star(side: float) -> PackedVector2Array:
	var out := PackedVector2Array()
	for i in 24:
		var a := TAU * i / 24.0
		out.append(Vector2(cos(a), sin(a)) * side * (0.5 / cos(PI / 12.0) if i % 2 == 0 else 0.5 * sqrt(2.0)))
	return out

## -50%, as outlines.
static func _ink() -> Array[PackedVector2Array]:
	const T := 0.034
	const X5 := -0.105
	const X0 := 0.025
	var out: Array[PackedVector2Array] = []
	for b: Array in [[-0.205, 0, 0.06, T, 0],
			[X5, 0.078, 0.1, T, 0], [X5 - 0.033, 0.045, T, 0.09, 0], [X5, 0.008, 0.1, T, 0], [X5 + 0.033, -0.035, T, 0.11, 0], [X5, -0.078, 0.1, T, 0],
			[X0 - 0.033, 0, T, 0.19, 0], [X0 + 0.033, 0, T, 0.19, 0], [X0, 0.078, 0.1, T, 0], [X0, -0.078, 0.1, T, 0], [0.165, 0, 0.028, 0.21, -30]]:
		var q := PackedVector2Array()
		for c: Vector2 in [Vector2(-0.5, -0.5), Vector2(0.5, -0.5), Vector2(0.5, 0.5), Vector2(-0.5, 0.5)]:
			q.append(Vector2(b[0], b[1]) + (c * Vector2(b[2], b[3])).rotated(deg_to_rad(b[4])))
		out.append(q)
	for d: Vector2 in [Vector2(0.122, 0.055), Vector2(0.208, -0.055)]:
		for i in 12:
			var a := Vector2.from_angle(TAU * i / 12.0)
			var b := Vector2.from_angle(TAU * (i + 1) / 12.0)
			out.append(PackedVector2Array([d + a * 0.037, d + b * 0.037, d + b * 0.013, d + a * 0.013]))
	return out

static func build_broken(k: PropKit) -> void:
	# the big pieces each keep their teeth and their share of the figures; between them lie the corner and splinters
	for c: Array in [[0, Vector3(0.0, 0.0, 0.0), Vector3(-6, 0, 7)], [1, Vector3(-0.06, -0.03, 0.02), Vector3(0, 16, -14)], [2, Vector3(0.07, 0.02, 0.02), Vector3(8, -10, 13)]]:
		var mid := Vector3([-0.04, -0.28, 0.25][c[0]], 0, 0)
		Pot.loose(k, mid + (c[1] as Vector3), c[2], func(p: PropKit) -> void: Pot.moved(p, Transform3D(Basis.IDENTITY, -mid), func(q: PropKit) -> void: _piece(q, CELLS[c[0]])))
	Pot.loose(k, Vector3(0.33, 0.3, 0.02), Vector3(0, 0, -24), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis.IDENTITY, Vector3(-0.22, -0.2, 0)), func(q: PropKit) -> void:
			_piece(q, PackedVector2Array([Vector2(0.09, 1), Vector2(0.085, 0.215), Vector2(0.15, 0.245), Vector2(0.182, 0.163), Vector2(0.245, 0.18), Vector2(0.272, 0.108), Vector2(1, 0.128), Vector2(1, 1)]))))
	for i in 4:
		Pot.loose(k, [Vector3(0.12, -0.36, 0.0), Vector3(-0.24, 0.32, 0.0), Vector3(-0.16, -0.38, 0.0), Vector3(0.44, -0.18, 0.0)][i], Vector3(0, 0, 60 * i), func(p: PropKit) -> void:
			Pot.plate(p, Pot.blot(Vector2(0.036, 0.022), 5, 0.4, i * 3.0), 0.024, WHITE if i % 2 else RED, {"rough": 0.5}))
