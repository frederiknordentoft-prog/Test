extends RefCounted
const BITE := 0.6
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const SKIN := Color(0.8, 0.1, 0.36)
const RIB := Color(0.93, 0.3, 0.52)
const PLUG := Color(0.97, 0.97, 0.97)
const R := 0.325

## Sixty-five centimetres of rubber to sit on, with the ribs that keep it from slipping, and a white plug.
static func build(k: PropKit) -> void:
	k.ball(R, Vector3.ZERO, SKIN, {"rough": 0.3})
	for i in 9:
		var lat := deg_to_rad(-52.0 + 14.5 * i)
		k.ring(R * cos(lat) + 0.009, 0.024, Vector3(0, R * sin(lat), 0), RIB, {"rough": 0.35})
	k.cyl(0.03, 0.02, at(0.0, 84.0, R), PLUG)
	k.wear()
	for p: Array in [[20.0, 48.0, 25.0], [62.0, 24.0, -30.0], [-40.0, 34.0, 60.0]]:
		for t: float in [0.0, 90.0]:
			k.box(Vector3(0.17, 0.045, 0.02), at(p[0], p[1], R + 0.004), Color(0.75, 0.76, 0.78), {"rot": Vector3(-float(p[1]), p[0], float(p[2]) + t), "bevel": 0.004})
	k.solid_ball(R)
	k.grip_a(Vector3(-R + 0.012, -0.09, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(R - 0.012, -0.09, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))

## On the ball: degrees round from +Z, and up.
static func at(round: float, up: float, r: float) -> Vector3:
	return Vector3(0, 0, r).rotated(Vector3.LEFT, deg_to_rad(up)).rotated(Vector3.UP, deg_to_rad(round))

static func build_broken(k: PropKit) -> void:
	for i in 9:
		var a := 40.0 * i
		k.piece(Vector3(0.2 + 0.03 * (i % 3), 0.16, 0.014), at(a, -30.0 + 28.0 * (i % 4), 0.26), [SKIN, SKIN.darkened(0.2), RIB][i % 3], {"rot": Vector3(30 - 28 * (i % 4), a, 17 * i)})
	k.piece(Vector3(0.05, 0.03, 0.05), Vector3(0, 0.3, 0), PLUG)
