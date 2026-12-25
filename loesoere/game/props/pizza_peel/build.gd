extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"wood_stick"]
const BEECH := Color(0.87, 0.7, 0.46)
const EDGE := Color(0.62, 0.42, 0.22)
const RED := Color(0.72, 0.1, 0.07)
const CRUST := Color(0.72, 0.42, 0.14)
const CHEESE := Color(0.98, 0.79, 0.27)
const SAUCE := Color(0.8, 0.17, 0.05)
const SALAMI := Color(0.6, 0.09, 0.07)
const BASIL := Color(0.16, 0.45, 0.12)
const MID := Vector3(0, 0, 0.42)       ## the middle of the blade

## Lies as it lies on the counter: the blade to +Z with a baked-on pizza, one slice short, on it.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.cyl(0.195, 0.018, MID, BEECH, {"sides": 28})
	k.ring(0.203, 0.02, MID, EDGE)
	k.box(Vector3(0.11, 0.018, 0.14), Vector3(0, 0, 0.22), BEECH, {"bevel": 0.002, "rough": 0.8})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.07, 0.018, 0.19), Vector3(s * 0.065, 0, 0.24), BEECH, {"rot": Vector3(0, s * 38, 0), "bevel": 0.002, "rough": 0.8})
		k.box(Vector3(0.024, 0.024, 0.2), Vector3(s * 0.093, 0, 0.215), EDGE, {"rot": Vector3(0, s * 38, 0), "rough": 0.8})
	k.rod(Vector3(0, 0, 0.3), Vector3(0, 0, -0.46), 0.02, EDGE.lightened(0.12), {"top": 0.018})
	k.box(Vector3(0.06, 0.036, 0.12), Vector3(0, 0, 0.2), EDGE, {"bevel": 0.012, "rough": 0.8})
	k.rod(Vector3(0, 0, -0.44), Vector3(0, 0, -0.63), 0.023, RED, {"rough": 0.9})
	k.ball(0.028, Vector3(0, 0, -0.635), EDGE)
	pizza(k)
	k.wear()
	k.box(Vector3(0.026, 0.012, 0.3), Vector3(0.155, 0.013, 0.42), Color(0.16, 0.09, 0.05), {"rot": Vector3(0, -8, 0), "rough": 0.8})
	k.box(Vector3(0.24, 0.014, 0.03), Vector3(-0.02, 0.031, 0.44), Color(0.2, 0.1, 0.05), {"rot": Vector3(0, 32, 0), "rough": 0.8})
	k.box(Vector3(0.12, 0.014, 0.026), Vector3(-0.06, 0.031, 0.36), Color(0.2, 0.1, 0.05), {"rot": Vector3(0, -48, 0), "rough": 0.8})
	k.cyl(0.024, 0.05, Vector3(0, 0, -0.02), Color(0.3, 0.17, 0.08), {"rot": Vector3(84, 0, 6)})
	k.solid_box(Vector3(0.36, 0.045, 0.36), MID + Vector3.UP * 0.008)
	k.solid_cyl(0.024, 0.92, Vector3(0, 0, -0.2), Vector3(90, 0, 0))
	k.center_of_mass(Vector3(0, 0, 0.2))
	k.grip_a(Vector3(0, 0, -0.18), Vector3(0, 0, 1), Vector3(0, -1, 0))
	k.grip_b(Vector3(0, 0, -0.5), Vector3(0, 0, 1), Vector3(0, -1, 0))
	k.part(1, Vector3(0, 0, -0.25), Vector3(90, 0, 0))

## Triangles with their tips in the middle, close enough to be round, and none where the slice is gone.
static func pizza(k: PropKit) -> void:
	for i in 13:
		var a := deg_to_rad(65.0 + 20.0 * i)
		var out := Vector3(sin(a), 0, cos(a))
		k.cyl(0.092, 0.014, MID + out * 0.092 + Vector3.UP * 0.014, SAUCE, {"sides": 3, "rot": Vector3(0, rad_to_deg(a) + 180.0, 0)})
		k.cyl(0.078, 0.014, MID + out * 0.082 + Vector3.UP * 0.02, CHEESE, {"sides": 3, "rot": Vector3(0, rad_to_deg(a) + 180.0, 0)})
	for i in 12:
		var a := deg_to_rad(35.0 + 25.0 * i)
		var b := a + deg_to_rad(25.0)
		k.rod(MID + Vector3(sin(a) * 0.158, 0.02, cos(a) * 0.158), MID + Vector3(sin(b) * 0.158, 0.02, cos(b) * 0.158), 0.017, CRUST.lightened(0.08 * (i % 2)))
	for i in 7:
		var a := deg_to_rad(68.0 + 42.0 * i)
		var r := 0.105 if i % 2 == 0 else 0.062
		k.cyl(0.025, 0.012, MID + Vector3(sin(a) * r, 0.027, cos(a) * r), SALAMI, {"sides": 12})
	for i in 3:
		var a := deg_to_rad(90.0 + 95.0 * i)
		k.box(Vector3(0.022, 0.01, 0.04), MID + Vector3(sin(a) * 0.112, 0.03, cos(a) * 0.112), BASIL, {"rot": Vector3(0, 70 * i, 0), "rough": 0.8})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.17, 0.018, 0.34), Vector3(-0.11, 0, 0.42), BEECH, {"rot": Vector3(0, 9, 0)})
	k.piece(Vector3(0.14, 0.018, 0.3), Vector3(0.12, 0, 0.43), BEECH, {"rot": Vector3(0, -14, 0)})
	k.piece(Vector3(0.09, 0.02, 0.14), Vector3(0.02, 0, 0.16), EDGE, {"rot": Vector3(0, 20, 0)})
	for i in 4:
		k.piece(Vector3(0.12, 0.022, 0.1), Vector3(0.13 * (i % 2) - 0.06, 0.05, 0.36 + 0.12 * (i / 2)), [CHEESE, SAUCE, CHEESE, CRUST][i], {"rot": Vector3(0, 35 * i, 0)})
	k.piece(Vector3(0.036, 0.036, 0.4), Vector3(0.02, 0, -0.16), EDGE.lightened(0.12), {"rot": Vector3(0, 6, 0)})
	k.piece(Vector3(0.044, 0.044, 0.19), Vector3(-0.02, 0, -0.52), RED, {"rot": Vector3(0, -10, 0)})
