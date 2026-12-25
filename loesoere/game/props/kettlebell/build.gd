extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const IRON := Color(0.15, 0.15, 0.17)
const GRIP := Color(0.62, 0.63, 0.66)
const BAND := Color(0.92, 0.2, 0.08)
const PAINT := Color(0.96, 0.95, 0.92)
const BALL := Vector3(0, -0.045, 0)
const R := 0.1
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
	for c: Array in [[Vector3(0.055, 0.03, 0.055), Vector3(-40, 40, 30)], [Vector3(-0.07, 0.0, 0.045), Vector3(-25, -55, 10)], [Vector3(-0.03, 0.05, -0.055), Vector3(40, 0, 20)]]:
		k.box(Vector3(0.055, 0.04, 0.03), BALL + c[0], GRIP.lightened(0.1), {"rot": c[1], "metal": 0.7})
	k.box(Vector3(0.12, 0.016, 0.012), BALL + b * Vector3(0, 0.0, 0.107), IRON, {"rot": tip + Vector3(0, 0, 40)})
	k.box(Vector3(0.03, 0.044, 0.044), Vector3(0.03, 0.14, 0), Color(0.45, 0.24, 0.12), {"rot": Vector3(0, 0, 12)})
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
