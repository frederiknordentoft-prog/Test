extends RefCounted
const BITE := 1.0                     ## as a club: what it does when it is lit is up to FIRE
const SHOVE := 1.1
const MAT := Defs.Mat.METAL
const ATTACKS := ["long_light", "sling_heavy"]
const BLUE := Color(0.1, 0.32, 0.75)
const RED := Color(0.92, 0.2, 0.08)
const BRASS := Color(0.85, 0.62, 0.2)
const DARK := Color(0.12, 0.12, 0.14)
const PIPE := Color(0.8, 0.82, 0.85)
const BELL := Color(0.3, 0.28, 0.28)
const HEAD := 0.92                    ## where the flame comes out
const BUTT := -0.58

## A long pipe with a gas bottle in the near end, a red handle with a tap, and a wide black bell for the flame in the far end.
static func build(k: PropKit) -> void:
	k.rod(Vector3(0, BUTT + 0.1, 0), Vector3(0, HEAD - 0.16, 0), 0.016, PIPE, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.085, 0.27, Vector3(0, BUTT - 0.06, 0), BLUE, {"bevel": 0.02, "rough": 0.4})
	k.cyl(0.087, 0.05, Vector3(0, BUTT - 0.06, 0), Color(0.95, 0.75, 0.1))
	k.cyl(0.05, 0.05, Vector3(0, BUTT + 0.095, 0), BRASS, {"top": 0.025})
	k.cyl(0.07, 0.02, Vector3(0, BUTT - 0.2, 0), DARK)
	k.rod(Vector3(0, -0.4, 0), Vector3(0, -0.16, 0), 0.023, RED)
	k.box(Vector3(0.025, 0.09, 0.05), Vector3(0, -0.1, 0.035), BRASS, {"bevel": 0.006})
	k.rod(Vector3(0, 0.1, 0), Vector3(0, 0.28, 0), 0.021, DARK)
	k.cyl(0.032, 0.05, Vector3(0, HEAD - 0.18, 0), BRASS)
	k.cyl(0.036, 0.17, Vector3(0, HEAD - 0.085, 0), BELL, {"top": 0.062, "metal": 0.3})
	k.ring(0.058, 0.009, Vector3(0, HEAD, 0), RED)
	k.main()
	k.nozzle(Vector3(0, HEAD, 0), Vector3.UP)
	k.motor("flame", Vector3(0, HEAD - 0.02, 0), Vector3.UP, false)
	k.wear()
	for p: Array in [[0.02, 20.0], [0.5, -35.0]]:
		k.box(Vector3(0.04, 0.035, 0.04), Vector3(0, p[0], 0), Color(0.35, 0.3, 0.24), {"rot": Vector3(8, p[1], 5), "bevel": 0.004})
	k.box(Vector3(0.09, 0.07, 0.012), Vector3(-0.02, BUTT - 0.02, 0.083), DARK, {"rot": Vector3(0, 0, 25)})
	k.solid_cyl(0.03, HEAD - BUTT, Vector3(0, (HEAD + BUTT) * 0.5, 0))
	k.solid_cyl(0.088, 0.3, Vector3(0, BUTT - 0.06, 0))
	k.solid_cyl(0.06, 0.17, Vector3(0, HEAD - 0.085, 0))
	k.center_of_mass(Vector3(0, -0.25, 0))
	k.grip_a(Vector3(0, -0.24, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, 0.18, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.16, 0.24, 0.16), Vector3(0, BUTT, 0), BLUE, {"rot": Vector3(0, 20, 8)})
	k.piece(Vector3(0.032, 0.5, 0.032), Vector3(0.02, -0.1, 0), PIPE, {"rot": Vector3(0, 0, 7), "metal": 0.3})
	k.piece(Vector3(0.032, 0.4, 0.032), Vector3(-0.03, 0.4, 0.02), PIPE, {"rot": Vector3(5, 0, -9), "metal": 0.3})
	k.piece(Vector3(0.1, 0.15, 0.1), Vector3(0, HEAD - 0.08, 0), BELL, {"rot": Vector3(0, 0, 12)})
