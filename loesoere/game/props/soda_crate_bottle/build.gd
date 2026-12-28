extends RefCounted
const BITE := 1.05
const SHOVE := 1.1
const MAT := Defs.Mat.GLASS
const DATA := {"navn": "Sodavand", "kg": 0.9, "greb": "ONE_HAND", "faeste": "NONE", "slag": 1, "kast_ms": 13.5, "traek": "WET+SHATTER", "pris_kr": 18}
const Crate := preload("res://props/soda_crate/build.gd")

## One of those from the crate, held by the neck.
static func build(k: PropKit) -> void:
	Crate.bottle(k, Vector3(0, -0.153, 0), Crate.SODA[0])
	k.cyl(0.041, 0.075, Vector3(0, -0.06, 0), Crate.WHITE, {"rough": 0.6})
	k.cyl(0.042, 0.03, Vector3(0, -0.06, 0), Crate.RED, {"rough": 0.6})
	k.solid_cyl(0.04, 0.24, Vector3(0, -0.033, 0))
	k.solid_cyl(0.02, 0.08, Vector3(0, 0.115, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(0, 0.1, 0), Vector3(0, -1, 0), Vector3(1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 7:
		var a := TAU * i / 7.0
		k.piece(Vector3(0.035, 0.05 + 0.02 * (i % 3), 0.01), Vector3(sin(a) * 0.04, -0.12 + 0.04 * (i % 4), cos(a) * 0.04), Crate.SODA[0], {"rot": Vector3(10 * i, rad_to_deg(a), 15), "rough": 0.12})
	k.piece(Vector3(0.04, 0.03, 0.04), Vector3(0, 0.13, 0), Crate.WHITE)
