extends RefCounted
const BITE := 1.1                     ## as a club: what it does when it runs is up to REAP
const SHOVE := 1.1
const TEARS := 2.0
const MAT := Defs.Mat.METAL
const ATTACKS := ["long_light", "sling_heavy"]
const GREEN := Color(0.12, 0.62, 0.2)
const YELLOW := Color(1.0, 0.82, 0.08)
const DARK := Color(0.12, 0.12, 0.14)
const STEEL := Color(0.72, 0.75, 0.8)
const PIPE := Color(0.82, 0.84, 0.86)
const HEAD := 1.35                    ## where the blade is
const BUTT := -0.7
const R := 0.17
const LEANS_DEG := -56.0

static func _put(k: PropKit, on: Transform3D, size: Vector3, at: Vector3, rot: Vector3, color: Color) -> void:
	k.box(size, on * at, color, {"rot": (on.basis * Basis.from_euler(rot * PI / 180.0)).get_euler() * 180.0 / PI, "bevel": 0.002})

## A pole as long as a man with a green motor at the one end of it and a saw blade as big as a plate at the other, under a yellow guard.
static func build(k: PropKit) -> void:
	k.rod(Vector3(0, BUTT, 0), Vector3(0, HEAD - 0.05, 0), 0.017, PIPE, {"metal": 0.3, "rough": 0.35})
	k.box(Vector3(0.2, 0.24, 0.19), Vector3(0, BUTT - 0.08, 0), GREEN, {"bevel": 0.035, "rough": 0.42})
	k.box(Vector3(0.21, 0.07, 0.2), Vector3(0, BUTT - 0.12, 0), DARK, {"bevel": 0.015})
	k.cyl(0.06, 0.04, Vector3(0, BUTT - 0.22, 0), YELLOW)
	k.cyl(0.05, 0.1, Vector3(0, BUTT + 0.08, 0), DARK, {"top": 0.022})
	k.rod(Vector3(0, -0.52, 0), Vector3(0, -0.26, 0), 0.022, DARK)
	k.ring(0.085, 0.018, Vector3(0, -0.16, 0), DARK)
	k.rod(Vector3(0, 0.3, 0), Vector3(0, 0.44, 0), 0.021, GREEN)
	# the blade lies level when the pole points down at the floor before him, and the guard is over it on the side he stands
	var on := Transform3D(Basis(Vector3.RIGHT, deg_to_rad(LEANS_DEG)), Vector3(0, HEAD, 0))
	for i in 7:
		var a := deg_to_rad(-60.0 + 20.0 * i)
		_put(k, on, Vector3(0.085, 0.014, 0.13), Vector3(sin(a) * (R - 0.02), 0.045, -cos(a) * (R - 0.02)), Vector3(-24, 180.0 - rad_to_deg(a), 0), YELLOW)
	k.rod(Vector3(0, HEAD - 0.06, 0), on * Vector3(0, 0.03, 0), 0.03, DARK)
	k.disc(Vector3(0, HEAD, 0), on.basis.y)
	k.cyl(R, 0.008, Vector3(0, HEAD, 0), STEEL, {"metal": 0.35, "rough": 0.3, "rot": Vector3(LEANS_DEG, 0, 0)})
	for i in 12:
		var a := TAU * i / 12.0
		_put(k, on, Vector3(0.05, 0.01, 0.05), Vector3(sin(a) * R, 0, cos(a) * R), Vector3(0, rad_to_deg(a) + 30.0, 0), DARK if i % 3 == 0 else STEEL)
	k.cyl(0.035, 0.03, on * Vector3(0, -0.012, 0), YELLOW, {"rot": Vector3(LEANS_DEG, 0, 0)})
	k.main()
	k.nozzle(Vector3(0, HEAD, 0), Vector3.UP)
	k.motor("buzz", Vector3(0.11, BUTT - 0.06, 0), Vector3(1, 0.3, 0))
	k.wear()
	for p: Array in [[0.1, 20.0], [0.62, -35.0], [-0.02, 70.0]]:
		k.box(Vector3(0.042, 0.035, 0.042), Vector3(0, p[0], 0), Color(0.35, 0.3, 0.24), {"rot": Vector3(8, p[1], 5), "bevel": 0.004})
	k.box(Vector3(0.1, 0.09, 0.012), Vector3(-0.03, BUTT - 0.06, 0.1), DARK, {"rot": Vector3(0, 0, 25)})
	k.solid_cyl(0.03, HEAD - BUTT, Vector3(0, (HEAD + BUTT) * 0.5, 0))
	k.solid_box(Vector3(0.21, 0.26, 0.2), Vector3(0, BUTT - 0.09, 0))
	k.solid_cyl(R + 0.02, 0.06, Vector3(0, HEAD, 0), Vector3(LEANS_DEG, 0, 0))
	k.center_of_mass(Vector3(0, -0.35, 0))
	k.grip_a(Vector3(0, -0.3, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.55, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.2, 0.2, 0.19), Vector3(0, BUTT, 0), GREEN, {"rot": Vector3(0, 20, 8)})
	k.piece(Vector3(0.034, 0.6, 0.034), Vector3(0.02, -0.2, 0), PIPE, {"rot": Vector3(0, 0, 7), "metal": 0.3})
	k.piece(Vector3(0.034, 0.55, 0.034), Vector3(-0.03, 0.45, 0.02), PIPE, {"rot": Vector3(5, 0, -9), "metal": 0.3})
	k.piece(Vector3(0.3, 0.012, 0.18), Vector3(0.05, HEAD, 0.05), STEEL, {"rot": Vector3(20, 15, 0), "metal": 0.35})
	k.piece(Vector3(0.24, 0.02, 0.13), Vector3(-0.08, HEAD - 0.08, -0.1), YELLOW, {"rot": Vector3(-24, 0, 10)})
