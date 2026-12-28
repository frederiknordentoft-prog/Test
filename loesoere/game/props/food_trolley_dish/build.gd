extends RefCounted
const BITE := 0.9
const SHOVE := 1.0
const MAT := Defs.Mat.CERAMIC
const DATA := {"navn": "Dækket tallerken", "kg": 1.2, "greb": "ONE_HAND", "faeste": "NONE", "slag": 1, "kast_ms": 13.0, "traek": "SHATTER+SPILL", "pris_kr": 150}
const PLATE := Color(0.97, 0.96, 0.93)
const DOME := Color(0.8, 0.83, 0.87)
const TOMATO := Color(0.85, 0.12, 0.06)
const SALAD := Color(0.3, 0.6, 0.15)

static func build(k: PropKit) -> void:
	dish(k, Vector3(0, -0.055, 0))
	k.solid_cyl(0.125, 0.03, Vector3(0, -0.04, 0))
	k.solid_cyl(0.085, 0.09, Vector3(0, 0.01, 0))
	# from below, fingers under the plate
	k.grip_a(Vector3(-0.1, -0.055, 0), Vector3(1, 0, 0), Vector3(0, 1, 0))

## A plate with a steel cover over it, standing at `at`. What is under it looks out along the edge.
static func dish(k: PropKit, at: Vector3) -> void:
	k.cyl(0.08, 0.018, at + Vector3(0, 0.009, 0), PLATE, {"top": 0.124, "rough": 0.3})
	for i in 4:
		var a := TAU * (i + 0.5) / 4.0
		k.ball(0.022, at + Vector3(sin(a) * 0.1, 0.022, cos(a) * 0.1), TOMATO if i % 2 else SALAD, {"squash": Vector3(1, 0.7, 1)})
	k.cyl(0.097, 0.02, at + Vector3(0, 0.03, 0), DOME, {"metal": 0.35, "rough": 0.2})
	k.ball(0.092, at + Vector3(0, 0.036, 0), DOME, {"metal": 0.35, "rough": 0.2, "squash": Vector3(1, 0.82, 1)})
	k.cyl(0.012, 0.02, at + Vector3(0, 0.115, 0), DOME, {"metal": 0.35, "rough": 0.2})
	k.ball(0.021, at + Vector3(0, 0.131, 0), Color(0.08, 0.08, 0.09))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.09, 0.014, 0.07), Vector3(sin(a) * 0.08, -0.05, cos(a) * 0.08), PLATE, {"rot": Vector3(12 * (i % 3), rad_to_deg(a), 0), "rough": 0.3})
	k.piece(Vector3(0.14, 0.05, 0.14), Vector3(0.03, 0.03, 0), DOME, {"metal": 0.35, "rough": 0.2, "rot": Vector3(20, 30, 10)})
	k.piece(Vector3(0.04, 0.03, 0.04), Vector3(-0.05, 0.02, 0.04), TOMATO)
	k.piece(Vector3(0.05, 0.03, 0.03), Vector3(0.02, 0.0, 0.09), SALAD)
