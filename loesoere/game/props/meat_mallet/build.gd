extends RefCounted
const BITE := 1.35
const MAT := Defs.Mat.METAL
const STEEL := Color(0.84, 0.85, 0.87)
const GAP := Color(0.24, 0.25, 0.28)
const WOOD := Color(0.72, 0.38, 0.14)
const DARK := Color(0.35, 0.17, 0.07)
const HEAD := Vector3(0.115, 0, 0)

## Lies on its side, the head to +X and a field of points at both ends of it.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.box(Vector3(0.1, 0.1, 0.085), HEAD, STEEL, {"metal": 0.45, "rough": 0.37, "bevel": 0.016})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.112, 0.112, 0.022), HEAD + Vector3(0, 0, s * 0.048), GAP, {"bevel": 0.004, "rough": 0.8})
		for i in 9:
			var at := HEAD + Vector3(0.036 * (i % 3 - 1), 0.036 * (i / 3 - 1), s * 0.072)
			k.cyl(0.0235, 0.028, at, STEEL.lightened(0.3), {"sides": 4, "top": 0.005, "rot": Vector3(90.0 * s, 0, 0), "rough": 0.35})
	k.cyl(0.026, 0.02, HEAD + Vector3(0.056, 0, 0), WOOD, {"rot": Vector3(0, 0, 90)})
	k.rod(Vector3(0.075, 0, 0), Vector3(0.03, 0, 0), 0.028, GAP, {"top": 0.02})
	k.rod(Vector3(0.035, 0, 0), Vector3(-0.09, 0, 0), 0.016, WOOD, {"top": 0.022})
	k.rod(Vector3(-0.09, 0, 0), Vector3(-0.19, 0, 0), 0.022, WOOD, {"top": 0.019})
	k.rod(Vector3(-0.165, 0, 0), Vector3(-0.19, 0, 0), 0.023, DARK)
	k.ball(0.024, Vector3(-0.193, 0, 0), DARK)
	k.wear()
	k.box(Vector3(0.09, 0.012, 0.024), HEAD + Vector3(0, 0.049, 0.005), GAP, {"rot": Vector3(0, 38, 0), "rough": 0.8})
	k.box(Vector3(0.045, 0.045, 0.024), HEAD + Vector3(0.036, 0.036, 0.07), GAP, {"rough": 0.8})
	k.box(Vector3(0.045, 0.024, 0.024), Vector3(-0.03, 0.012, 0), DARK, {"rot": Vector3(0, 24, 0), "rough": 0.8})
	k.solid_box(Vector3(0.11, 0.11, 0.17), HEAD)
	k.solid_cyl(0.024, 0.27, Vector3(-0.07, 0, 0), Vector3(0, 0, 90))
	k.center_of_mass(Vector3(0.08, 0, 0))
	k.grip_a(Vector3(-0.125, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.1, 0.05, 0.085), HEAD + Vector3(0.02, 0.03, 0), STEEL, {"rot": Vector3(0, 14, 8), "metal": 0.45, "rough": 0.35})
	k.piece(Vector3(0.09, 0.045, 0.08), HEAD + Vector3(-0.03, -0.04, 0.03), STEEL, {"rot": Vector3(0, -20, 0), "metal": 0.45, "rough": 0.35})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.11, 0.022, 0.1), HEAD + Vector3(0.03 * s, -0.02, s * 0.13), GAP, {"rot": Vector3(0, 25 * s, 0)})
	for i in 3:
		k.piece(Vector3(0.028, 0.03, 0.028), Vector3(0.05 + 0.06 * i, 0, 0.21 - 0.03 * (i % 2)), STEEL.lightened(0.3), {"rot": Vector3(0, 40 * i, 20)})
	k.piece(Vector3(0.12, 0.038, 0.036), Vector3(-0.03, 0, -0.03), WOOD, {"rot": Vector3(0, 22, 0)})
	k.piece(Vector3(0.11, 0.042, 0.042), Vector3(-0.16, 0, 0.02), WOOD, {"rot": Vector3(0, -12, 0)})
