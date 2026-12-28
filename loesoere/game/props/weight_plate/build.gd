extends RefCounted
const BITE := 1.45
const MAT := Defs.Mat.METAL
const IRON := Color(0.11, 0.11, 0.125)
const STEEL := Color(0.86, 0.88, 0.9)
const RED := Color(0.9, 0.13, 0.1)
const PAINT := Color(0.98, 0.98, 0.96)
const RUST := Color(0.5, 0.24, 0.1)
const BARE := Color(0.5, 0.5, 0.53)     ## iron where the paint is gone, and where it is broken
const R := 0.225
const THICK := 0.04
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
## strokes: from, to, in the plane of the plate seen from +Z
const TEN := [[-0.045, -0.178, -0.045, -0.092], [-0.045, -0.178, -0.066, -0.16], [0.005, -0.172, 0.005, -0.098], [0.055, -0.172, 0.055, -0.098], [0.005, -0.172, 0.055, -0.172], [0.005, -0.098, 0.055, -0.098]]
const KG := [[-0.058, 0.1, -0.058, 0.165], [-0.052, 0.133, -0.018, 0.1], [-0.052, 0.133, -0.018, 0.165], [0.015, 0.1, 0.015, 0.165], [0.015, 0.1, 0.055, 0.1], [0.015, 0.165, 0.055, 0.165], [0.055, 0.165, 0.055, 0.136], [0.055, 0.136, 0.038, 0.136]]

## Lies flat: a hole for the bar, one on each side to put the fingers through, and what it weighs in big letters.
static func build(k: PropKit) -> void:
	sector(k, 0.03, 0.1, 0.0, TAU, THICK, IRON)
	for a: float in [-55.0, 125.0]:
		sector(k, 0.1, 0.15, deg_to_rad(a), deg_to_rad(a + 110.0), THICK, IRON)
	sector(k, 0.15, 0.2, 0.0, TAU, THICK, IRON)
	k.ring(R, 0.05, Vector3.ZERO, IRON.lightened(0.06), {"rough": 0.6})
	sector(k, 0.187, 0.199, 0.0, TAU, THICK + 0.008, RED)
	k.ring(0.052, 0.022, Vector3(0, 0.014, 0), STEEL, {"metal": 0.3, "rough": 0.3})
	k.ring(0.052, 0.022, Vector3(0, -0.014, 0), STEEL, {"metal": 0.3, "rough": 0.3})
	for up: float in [1.0, -1.0]:
		strokes(k, TEN + KG, up)
	k.wear()
	# rust eating in from the edge, a chip out of it, and scratches across the bare iron
	for w: Array in [[14.0, 0.085, 0.055], [98.0, 0.1, 0.06], [165.0, 0.07, 0.05], [232.0, 0.11, 0.06], [318.0, 0.08, 0.05]]:
		var a := deg_to_rad(w[0])
		var edge := func(p: Vector2) -> Vector3:
			var t := p.y / 0.026 + 0.9
			return Vector3.BACK.rotated(Vector3.UP, a + p.x / 0.225) * (R - 0.025 + 0.0262 * cos(t)) + Vector3.UP * 0.0262 * sin(t)
		var line := Round.blot(Vector2.ZERO, Vector2(w[1], w[2]), int(w[0]), 11)
		Round.patch(k, RUST, line, edge, {"rough": 1.0})
		Round.patch(k, RUST.darkened(0.45), line.map(func(p: Vector2) -> Vector2: return p * 0.55 + Vector2(0.008, 0.004)), func(p: Vector2) -> Vector3: return (edge.call(p) as Vector3) * 1.002, {"rough": 1.0})
	var top := Round.on(Transform3D(Basis(Vector3.RIGHT, -PI * 0.5), Vector3.UP * (THICK * 0.5 + 0.0015)))
	for c: Array in [[Vector2(-0.075, 0.03), Vector2(-0.045, -0.05), 0.006], [Vector2(-0.09, 0.02), Vector2(-0.066, -0.045), 0.004], [Vector2(0.06, 0.05), Vector2(0.085, -0.035), 0.005], [Vector2(-0.16, 0.055), Vector2(-0.105, 0.115), 0.006]]:
		Round.crack(k, BARE, [c[0], (c[0] as Vector2).lerp(c[1], 0.5) + Vector2(0.003, 0.002), c[1]], c[2], top, {"metal": 0.3})
	k.solid_cyl(R, 0.05)
	k.grip_a(Vector3(-R + 0.015, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(R - 0.015, 0, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

## White letters on the side that is up (1) or down (-1).
static func strokes(k: PropKit, lines: Array, up: float) -> void:
	var y := up * (THICK * 0.5 + 0.002)
	for l: Array in lines:
		var a := Vector3(float(l[0]) * up, y, l[1])
		var b := Vector3(float(l[2]) * up, y, l[3])
		k.box(Vector3(0.016, 0.006, a.distance_to(b) + 0.016), (a + b) * 0.5, PAINT, {"rot": Vector3(0, rad_to_deg(atan2(b.x - a.x, b.z - a.z)), 0), "bevel": 0.001})

## A piece of a flat ring, round the Y axis from angle a to b, +Z first. Its outer edge may go from a2 to b2 instead.
static func sector(k: PropKit, r0: float, r1: float, a: float, b: float, thick: float, color: Color, a2 := INF, b2 := INF) -> void:
	if a2 == INF:
		a2 = a
		b2 = b
	var n := ceili((b - a) / TAU * 40.0)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var up := Vector3.UP * thick * 0.5
	for i in n:
		var p := Vector3.BACK.rotated(Vector3.UP, lerpf(a, b, i / float(n)))
		var q := Vector3.BACK.rotated(Vector3.UP, lerpf(a, b, (i + 1.0) / n))
		var p2 := Vector3.BACK.rotated(Vector3.UP, lerpf(a2, b2, i / float(n)))
		var q2 := Vector3.BACK.rotated(Vector3.UP, lerpf(a2, b2, (i + 1.0) / n))
		for s: float in [1.0, -1.0]:
			PropKit._quad(st, [p * r0 + up * s, q * r0 + up * s, q2 * r1 + up * s, p2 * r1 + up * s], Vector3.UP * s)
		PropKit._quad(st, [p2 * r1 - up, q2 * r1 - up, q2 * r1 + up, p2 * r1 + up], (p2 + q2).normalized())
		PropKit._quad(st, [p * r0 - up, q * r0 - up, q * r0 + up, p * r0 + up], -(p + q).normalized())
	for e: Array in [[a, a2, -1.0], [b, b2, 1.0]]:
		if b - a < TAU - 0.01:
			var p := Vector3.BACK.rotated(Vector3.UP, e[0])
			var p2 := Vector3.BACK.rotated(Vector3.UP, e[1])
			PropKit._quad(st, [p * r0 - up, p2 * r1 - up, p2 * r1 + up, p * r0 + up], Vector3.UP.cross(p) * float(e[2]))
	st.index()
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.65})

## Part of a round thing from a to b with ragged ends. `bands`: from the middle and out, [radius it ends at, thickness, colour]; the first is where it begins.
static func bitten(k: PropKit, bands: Array, a: float, b: float, seed_no: int) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	var from := a
	var to := b
	for i in range(1, bands.size()):
		var jag := 0.018 / float(bands[i][0])
		var a2 := a + rng.randf_range(-jag, jag)
		var b2 := b + rng.randf_range(-jag, jag)
		sector(k, bands[i - 1][0], bands[i][0], from, to, bands[i][1], bands[i][2], a2, b2)
		from = a2
		to = b2

## Cracked across: the two halves with what stands on them, one of them in two, and the hub sprung out.
static func build_broken(k: PropKit) -> void:
	var rim := [[0.146], [0.168, THICK, IRON], [0.187, THICK, IRON], [0.199, THICK + 0.008, RED], [0.212, THICK + 0.006, IRON.lightened(0.06)], [R, THICK - 0.004, IRON.lightened(0.06)]]
	var spoke := [[0.064], [0.085, THICK, IRON], [0.11, THICK, IRON], [0.13, THICK, IRON], [0.15, THICK, IRON]]
	var lies := [[-62.0, 58.0, KG, Vector3(0.02, 0, 0.185), 9.0], [118.0, 232.0, TEN, Vector3(-0.01, 0, -0.18), -12.0], [60.0, 112.0, [], Vector3(0.22, 0.0, -0.01), 24.0], [238.0, 292.0, [], Vector3(-0.22, 0.0, 0.0), -28.0]]
	for i in lies.size():
		var a := deg_to_rad(lies[i][0])
		var b := deg_to_rad(lies[i][1])
		var has: Array = lies[i][2]
		var mid := Vector3.BACK.rotated(Vector3.UP, (a + b) * 0.5) * (0.15 if has else 0.18)
		Round.chunk(k, Vector3(0.26, THICK, 0.13) if has else Vector3(0.05, THICK, 0.17), mid, lies[i][3], Vector3(0, lies[i][4], 0), func(own: PropKit) -> void:
			bitten(own, rim, a, b, i)
			if has:
				bitten(own, spoke, a + 0.1, b - 0.1, i + 7)
				strokes(own, has, 1.0))
	Round.chunk(k, Vector3(0.12, 0.05, 0.12), Vector3.ZERO, Vector3(0.03, 0.02, 0.01), Vector3(14, 30, -10), func(own: PropKit) -> void:
		bitten(own, [[0.03], [0.055, THICK, IRON], [0.075, THICK, IRON]], 0.6, 5.2, 3)
		own.ring(0.052, 0.022, Vector3(0, 0.014, 0), STEEL, {"metal": 0.3, "rough": 0.3})
		own.ring(0.052, 0.022, Vector3(0, -0.014, 0), STEEL, {"metal": 0.3, "rough": 0.3}))
	for i in 4:
		k.piece(Vector3(0.045, 0.025, 0.03), Vector3([0.11, -0.12, 0.16, -0.1][i], -0.005, [0.05, -0.05, -0.13, 0.08][i]), [IRON, IRON, RED, IRON][i], {"rot": Vector3(10, 50 * i, 20)})
