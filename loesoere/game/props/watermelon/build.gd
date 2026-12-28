extends RefCounted
const BITE := 0.55
const SHOVE := 0.9
const MAT := Defs.Mat.SOIL
const ROUND := true
const SKIN := Color(0.5, 0.72, 0.26)
const STRIPE := Color(0.06, 0.26, 0.1)
const RIND := Color(0.88, 0.95, 0.72)
const FLESH := Color(0.9, 0.14, 0.17)
const SEED := Color(0.08, 0.05, 0.05)
const R := 0.158
const UP := 0.02                   ## the middle of the ball over the middle of the thing
const CUTS: Array[float] = [-90.0, -66.0, -44.0, -22.0, 0.0, 18.0, 33.0]    ## degrees, from the bottom to where the top is sliced off

## The top is sliced off and it is scooped out a little: red from above, and it goes down over a head.
static func build(k: PropKit) -> void:
	for i in CUTS.size() - 1:
		var a := _at(CUTS[i])
		var b := _at(CUTS[i + 1])
		k.cyl(maxf(a.x, 0.001), b.y - a.y, Vector3(0, (a.y + b.y) * 0.5, 0), SKIN, {"top": b.x, "sides": 24, "rough": 0.35})
	for n in 9:
		var turn := Basis(Vector3.UP, TAU * n / 9.0)
		for i in range(1, CUTS.size() - 1):
			var a := _at(CUTS[i])
			var b := _at(CUTS[i + 1])
			var way := 0.12 if (i + n) % 2 == 0 else -0.12           # they run in zigzag
			var from := turn * Basis(Vector3.UP, -way * 0.5) * Vector3(0, a.y, a.x - 0.008)
			var to := turn * Basis(Vector3.UP, way * 0.5) * Vector3(0, b.y, b.x - 0.008)
			k.rod(from, to, 0.013 + 0.005 * ((i + n) % 2), STRIPE, {"top": 0.013 + 0.005 * ((i + n + 1) % 2), "rough": 0.35})
	var rim := _at(CUTS[-1])
	k.ring(rim.x + 0.003, 0.022, Vector3(0, rim.y + 0.008, 0), RIND, {"rough": 0.5})
	k.ring(rim.x - 0.017, 0.05, Vector3(0, rim.y - 0.009, 0), FLESH, {"rough": 0.45})
	k.cyl(rim.x - 0.012, 0.012, Vector3(0, rim.y - 0.002, 0), FLESH.darkened(0.12), {"rough": 0.45})
	for i in 13:
		var a := i * 2.4
		var r := 0.028 + 0.0068 * i
		var y := rim.y + 0.005 + (0.009 if r > 0.066 else 0.0)
		k.ball(0.0115, Vector3(sin(a) * r, y, cos(a) * r), SEED, {"squash": Vector3(0.75, 0.45, 1.15), "rot": Vector3(0, rad_to_deg(a), 0), "rough": 0.3})
	k.solid_cyl(0.13, 0.24, Vector3(0, -0.01, 0))
	k.solid_cyl(0.155, 0.13, Vector3(0, UP - 0.01, 0))
	k.grip_a(Vector3(-0.142, -0.05, 0), Vector3(0, 0, -1), Vector3(1, 0.3, 0))
	k.grip_b(Vector3(0.142, -0.05, 0), Vector3(0, 0, -1), Vector3(-1, 0.3, 0))

static func _at(deg: float) -> Vector2:
	return Vector2(cos(deg_to_rad(deg)) * R, sin(deg_to_rad(deg)) * R * 0.88 + UP)

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0 + 0.25 * (i % 2)
		var q := Basis(Vector3.UP, a) * Basis(Vector3.RIGHT, 0.5 + 0.35 * (i % 3)) * Basis(Vector3.BACK, 0.5 * (i % 2))
		var at := Vector3(sin(a), 0, cos(a)) * (0.12 + 0.03 * (i % 2)) + Vector3.UP * (0.03 * (i % 3) - 0.07)
		var turn := q.get_euler() * 180.0 / PI
		k.piece(Vector3(0.12, 0.1 + 0.02 * (i % 3), 0.022), at, STRIPE if i % 3 == 0 else SKIN, {"rot": turn, "rough": 0.35})
		k.piece(Vector3(0.1, 0.08 + 0.02 * (i % 3), 0.055), at - q.z * 0.046, FLESH, {"rot": turn, "rough": 0.45})
	for i in 4:
		k.piece(Vector3(0.022, 0.014, 0.03), Vector3(0.035 * (i - 1.5), 0.05, 0.05 * (i % 2)), SEED, {"rot": Vector3(0, 50 * i, 0)})
