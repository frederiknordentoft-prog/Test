extends RefCounted
const BITE := 0.55
const SHOVE := 0.9
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Røreskål", "kg": 1.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 13.8, "traek": "HOOD+NOISE", "pris_kr": 149}
const ROUND := true
const STEEL := Color(0.82, 0.83, 0.85)
const INSIDE := Color(0.4, 0.42, 0.46)
const DOUGH := Color(0.98, 0.88, 0.6)

## Open upwards, and wide enough for a head.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	bowl(k, Vector3.ZERO)
	k.cyl(0.108, 0.006, Vector3(0, 0.063, 0), INSIDE, {"metal": 0.3, "rough": 0.4})
	k.ball(0.05, Vector3(0.03, 0.06, -0.02), DOUGH, {"squash": Vector3(1.2, 0.3, 0.9)})
	k.wear()
	k.box(Vector3(0.09, 0.024, 0.03), Vector3(0.06, 0.066, 0.09), INSIDE.darkened(0.4), {"rot": Vector3(0, 34, 12), "rough": 0.8})
	k.box(Vector3(0.05, 0.08, 0.02), Vector3(-0.04, 0.0, 0.095), INSIDE.darkened(0.4), {"rot": Vector3(20, -20, 24), "rough": 0.8})
	k.solid_cyl(0.11, 0.15)
	k.grip_a(Vector3(-0.105, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func bowl(k: PropKit, at: Vector3) -> void:
	k.cyl(0.062, 0.02, at + Vector3(0, -0.066, 0), STEEL.darkened(0.2), {"metal": 0.5, "rough": 0.3})
	k.cyl(0.07, 0.05, at + Vector3(0, -0.035, 0), STEEL, {"top": 0.104, "metal": 0.5, "rough": 0.3})
	k.cyl(0.104, 0.075, at + Vector3(0, 0.0275, 0), STEEL, {"top": 0.118, "metal": 0.5, "rough": 0.3})
	k.ring(0.128, 0.022, at + Vector3(0, 0.066, 0), STEEL.lightened(0.3), {"metal": 0.4, "rough": 0.3})

static func dough(k: PropKit, at: Vector3) -> void:
	k.cyl(0.109, 0.01, at + Vector3(0, 0.063, 0), DOUGH)
	k.ball(0.075, at + Vector3(0, 0.062, 0), DOUGH, {"squash": Vector3(1, 0.4, 1)})
	k.ring(0.1, 0.02, at + Vector3(0, 0.07, 0), DOUGH.lightened(0.4))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var a := TAU * i / 6.0
		k.piece(Vector3(0.1, 0.12, 0.012), Vector3(sin(a) * 0.1, 0.01 * (i % 3), cos(a) * 0.1), STEEL, {"rot": Vector3(16, rad_to_deg(a), 10), "metal": 0.5, "rough": 0.3})
