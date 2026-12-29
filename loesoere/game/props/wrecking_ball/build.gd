extends RefCounted
const BITE := 2.3
const TEARS := 1.1
const MAT := Defs.Mat.METAL
const ATTACKS := ["long_light", "sling_heavy"]
const YELLOW := Color(0.98, 0.78, 0.04)
const BLACK := Color(0.09, 0.09, 0.1)
const IRON := Color(0.16, 0.18, 0.23)
const STUD := Color(0.78, 0.8, 0.84)
const RUST := Color(0.5, 0.25, 0.12)
const TOP := 0.24                      ## of the shaft
const BALL := Vector3(0, 0.72, 0)
const R := 0.125
const WALL := -0.16                     ## the face of the wall it hangs on

## A shaft striped like a crane, half a metre of chain that hangs free (ChainBall), and an iron ball with studs on it.
static func build(k: PropKit) -> void:
	for i in 9:
		k.cyl(0.026, 0.068, Vector3(0, -0.4 + 0.068 * (i + 0.5), 0), BLACK if i % 2 else YELLOW, {"rough": 0.5})
	k.ball(0.036, Vector3(0, -0.41, 0), BLACK)
	k.cyl(0.036, 0.05, Vector3(0, TOP - 0.02, 0), IRON, {"metal": 0.2})
	k.chain(Vector3(0, TOP, 0), BALL, R)
	k.ball(R, BALL, IRON, {"metal": 0.2, "rough": 0.45})
	k.cyl(R * 1.02, 0.03, BALL, YELLOW, {"rough": 0.5})
	for i in 14:
		var up: float = [-0.85, -0.45, 0.45, 0.85][i % 4]
		var a := i * 2.4
		var out := Vector3(cos(a) * cos(up), sin(up), sin(a) * cos(up))
		k.rod(BALL + out * R * 0.9, BALL + out * (R + 0.022), 0.024, STUD, {"top": 0.013, "metal": 0.2, "rough": 0.35})
	k.wear()
	# the shaft is bent and splintered where the chain goes in, and rusty
	for q: Array in [[Vector3(0.018, 0.02, 0.01), Vector3(0.06, 0.16, 0.03)], [Vector3(-0.018, 0.0, 0.012), Vector3(-0.055, 0.15, 0.02)], [Vector3(0.0, -0.05, 0.02), Vector3(0.01, 0.1, 0.06)]]:
		k.rod(q[0], q[1], 0.013, YELLOW.lightened(0.5), {"top": 0.002})
	k.cyl(0.037, 0.03, Vector3(0, TOP - 0.05, 0), RUST, {"rough": 0.95})
	k.solid_cyl(0.03, 0.64, Vector3(0, -0.09, 0))
	k.solid_ball(R, BALL)
	k.center_of_mass(Vector3(0, 0.55, 0))
	k.grip_a(Vector3(0, 0.02, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.3, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.mount()
	k.box(Vector3(0.12, 0.6, 0.02), Vector3(0, 0, WALL + 0.01), BLACK.lightened(0.15), {"bevel": 0.008})
	for y: float in [0.1, -0.3]:
		for s: float in [1.0, -1.0]:
			k.rod(Vector3(0.045 * s, y, WALL + 0.02), Vector3(0.045 * s, y, 0.05), 0.011, STUD)
	k.box(Vector3(0.3, 0.05, 0.02), Vector3(0, BALL.y - R - 0.03, WALL + 0.01), BLACK.lightened(0.15))
	for x: float in [-0.08, 0.08]:            # and a shelf of two arms for the ball
		k.rod(Vector3(x, BALL.y - R - 0.01, WALL + 0.02), Vector3(x, BALL.y - R - 0.01, 0.1), 0.014, STUD)
	k.torn()
	k.hole(0.1, Vector3(0.02, 0.2, WALL + 0.002), 5)
	k.hole(0.11, Vector3(-0.01, -0.2, WALL + 0.002), 9)
	k.box(Vector3(0.12, 0.6, 0.02), Vector3(-0.07, 0.0, WALL + 0.02), BLACK.lightened(0.15), {"rot": Vector3(0, 0, 24), "bevel": 0.008})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.05, 0.34, 0.05), Vector3(-0.03, -0.2, 0), YELLOW, {"rot": Vector3(0, 0, -12)})
	k.piece(Vector3(0.05, 0.22, 0.05), Vector3(0.02, 0.1, 0), BLACK, {"rot": Vector3(0, 0, 14)})
	k.piece(Vector3(0.2, 0.13, 0.2), BALL + Vector3(0, 0.06, 0), IRON, {"rot": Vector3(0, 0, 20)})
	k.piece(Vector3(0.2, 0.12, 0.2), BALL - Vector3(0, 0.08, 0), IRON, {"rot": Vector3(12, 0, -14)})
	for i in 4:
		k.piece(Vector3(0.05, 0.075, 0.022), Vector3(0.03 * (i % 2), 0.3 + 0.07 * i, 0.02 * i), STUD, {"rot": Vector3(30 * i, 20 * i, 0)})
