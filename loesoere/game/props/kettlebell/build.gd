extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const IRON := Color(0.15, 0.15, 0.17)
const GRIP := Color(0.62, 0.63, 0.66)
const BAND := Color(0.92, 0.2, 0.08)
const PAINT := Color(0.96, 0.95, 0.92)
const BALL := Vector3(0, -0.045, 0)
const R := 0.1
const RUST := Color(0.5, 0.24, 0.1)
const BARE := Color(0.5, 0.5, 0.53)
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
## The handle from the ball up, over and down again: wider than its feet, flat on top.
const LOOP: Array[Vector3] = [Vector3(0.052, 0.025, 0), Vector3(0.078, 0.085, 0), Vector3(0.071, 0.122, 0), Vector3(0.042, 0.14, 0)]

static func build(k: PropKit) -> void:
	k.ball(R, BALL, IRON, {"rough": 0.45})
	k.cyl(0.066, 0.02, Vector3(0, -0.138, 0), IRON.darkened(0.3), {"top": 0.078})
	for s: float in [1.0, -1.0]:
		var side := Vector3(s, 1, 1)
		for i in 3:
			k.rod(LOOP[i] * side, LOOP[i + 1] * side, 0.021 if i == 0 else 0.019, GRIP, {"top": 0.019, "metal": 0.6, "rough": 0.35})
			k.ball(0.019, LOOP[i + 1] * side, GRIP, {"metal": 0.6, "rough": 0.35})
		k.rod(LOOP[0] * side, LOOP[0].lerp(LOOP[1], 0.5) * side, 0.03, BAND, {"top": 0.025})
	k.rod(LOOP[3], LOOP[3] * Vector3(-1, 1, 1), 0.019, GRIP, {"metal": 0.6, "rough": 0.35})
	# a painted 12 on the front, tipped up towards whoever looks down on it
	var tip := Vector3(-34, 0, 0)
	var b := Basis.from_euler(tip * PI / 180.0)
	k.cyl(0.062, 0.016, BALL + b.z * 0.092, BAND, {"rot": tip + Vector3(90, 0, 0)})
	k.cyl(0.052, 0.016, BALL + b.z * 0.096, PAINT, {"rot": tip + Vector3(90, 0, 0)})
	for d: Array in [[-0.024, 0.0, 0.014, 0.062], [0.016, 0.025, 0.036, 0.012], [0.028, 0.013, 0.012, 0.03], [0.016, 0.0, 0.036, 0.012], [0.004, -0.013, 0.012, 0.03], [0.016, -0.025, 0.036, 0.012]]:
		k.box(Vector3(d[2], d[3], 0.006), BALL + b * Vector3(d[0], d[1], 0.105), IRON, {"rot": tip, "bevel": 0.001})
	k.wear()
	# rust where the hands have worn it, bare iron where it has been set down hard, and paint gone from the edge of the sign
	for w: Array in [[0.022, 40.0, 0.05, 0.045], [-0.024, -10.0, 0.035, 0.03], [-0.005, 170.0, 0.06, 0.05]]:
		var line := Round.blot(Vector2.ZERO, Vector2(w[3], w[2]), int(w[1]))
		for i in 2:
			var bar := Round.on(Transform3D(Basis(Vector3.BACK, -PI * 0.5) * Basis(Vector3.UP, deg_to_rad(float(w[1]) - 90.0)), Vector3(w[0], 0.14, 0)), 0.0195 + 0.0008 * i)
			Round.patch(k, RUST.darkened(0.4 * i), line.map(func(p: Vector2) -> Vector2: return p * (1.0 - 0.45 * i)), bar, {"rough": 1.0})
	for w: Array in [[-38.0, -52.0, 0.075], [-8.0, -38.0, 0.05], [-30.0, 62.0, 0.055], [-40.0, 170.0, 0.09], [-5.0, 120.0, 0.07], [-12.0, 230.0, 0.06]]:
		var line := Round.blot(Vector2.ZERO, Vector2(1.0, 0.7) * float(w[2]), int(w[1]), 10)
		for i in 2:
			var skin := Round.on(Transform3D(Basis.from_euler(Vector3(w[0], w[1], 0) * PI / 180.0), BALL), R + 0.001 + 0.0008 * i, true)
			Round.patch(k, [BARE, RUST][i], line.map(func(p: Vector2) -> Vector2: return p * (1.0 - 0.55 * i) - Vector2(0.004, 0.006) * i), skin, {"rough": 0.7})
	for w: Array in [[Vector2(0.056, 0.012), 0.032, 3], [Vector2(-0.052, -0.03), 0.034, 4], [Vector2(0.02, -0.056), 0.024, 5]]:
		for e: Array in [[0.0615, 0.101], [0.0515, 0.105]]:       # the red edge lies a little lower than the white
			var line := Round.blot(w[0], Vector2.ONE * float(w[1]), w[2]).map(func(p: Vector2) -> Vector2: return p.limit_length(e[0]))
			Round.patch(k, IRON, line, Round.on(Transform3D(b, BALL + b.z * float(e[1]))), {"rough": 0.7})
	k.solid_ball(R, BALL)
	k.solid_cyl(0.07, 0.06, Vector3(0, -0.118, 0))
	k.solid_box(Vector3(0.19, 0.12, 0.045), Vector3(0, 0.1, 0))
	k.center_of_mass(Vector3(0, -0.04, 0))
	k.grip_a(Vector3(-0.02, 0.14, 0), Vector3(1, -0.4, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.09, 0.1, 0.055), Vector3(sin(a) * 0.075, -0.06, cos(a) * 0.075), IRON, {"rot": Vector3(-20, rad_to_deg(a), 9 * i), "rough": 0.45})
	k.piece(Vector3(0.085, 0.085, 0.016), Vector3(0.0, 0.0, 0.13), PAINT, {"rot": Vector3(-40, 0, 12)})
	k.piece(Vector3(0.14, 0.038, 0.038), Vector3(0, 0.13, 0), GRIP, {"rot": Vector3(0, 0, 8), "metal": 0.6})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.038, 0.09, 0.038), Vector3(s * 0.095, 0.075, 0), GRIP, {"rot": Vector3(0, 0, -s * 24), "metal": 0.6})
		k.piece(Vector3(0.05, 0.035, 0.05), Vector3(s * 0.07, 0.02, 0), BAND, {"rot": Vector3(0, 0, -s * 24)})
