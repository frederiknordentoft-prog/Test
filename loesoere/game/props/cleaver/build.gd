extends RefCounted
const BITE := 2.8
const TEARS := 1.5
const MAT := Defs.Mat.METAL
const STEEL := Color(0.56, 0.59, 0.65)
const EDGE := Color(0.88, 0.9, 0.94)
const BACK := Color(0.27, 0.29, 0.34)
const WOOD := Color(0.42, 0.14, 0.07)
const DARK := Color(0.09, 0.09, 0.1)
const LONG := 0.3                      ## of the blade, m
const DEEP := 0.17

## Lies flat, the handle to -X and the edge to +Z: a blade as big as a book.
static func build(k: PropKit) -> void:
	k.box(Vector3(LONG, 0.013, DEEP * 0.72), Vector3(0.2, 0, -0.024), STEEL, {"rough": 0.35, "bevel": 0.003})
	k.box(Vector3(LONG, 0.02, 0.026), Vector3(0.2, 0, -0.085), BACK, {"bevel": 0.004})
	k.box(Vector3(LONG - 0.004, 0.007, 0.05), Vector3(0.2, 0, 0.055), EDGE, {"rough": 0.25, "bevel": 0.002})
	k.cyl(0.019, 0.016, Vector3(0.315, 0, -0.05), DARK)
	k.rod(Vector3(0.06, 0, -0.045), Vector3(0.02, 0, -0.045), 0.017, BACK)
	k.rod(Vector3(0.03, 0, -0.045), Vector3(-0.14, 0, -0.045), 0.021, WOOD, {"top": 0.026, "rough": 0.6})
	k.ball(0.029, Vector3(-0.145, 0, -0.045), WOOD)
	for x: float in [0.0, -0.05, -0.1]:
		k.cyl(0.008, 0.05, Vector3(x, 0, -0.045), STEEL, {"rough": 0.3})
	k.point(Vector3(0.24, 0, 0.082), Vector3(0, 0, 1))
	k.wear()
	# bites out of the edge, and a crack from one of them
	for x: float in [0.1, 0.19, 0.27, 0.32]:
		k.box(Vector3(0.028, 0.012, 0.028), Vector3(x, 0, 0.078), DARK, {"rot": Vector3(0, 45, 0), "bevel": 0.001})
	k.box(Vector3(0.007, 0.016, 0.075), Vector3(0.2, 0, 0.035), DARK, {"rot": Vector3(0, 14, 0), "bevel": 0.001})
	k.box(Vector3(0.007, 0.016, 0.06), Vector3(0.215, 0, -0.02), DARK, {"rot": Vector3(0, -22, 0), "bevel": 0.001})
	k.solid_box(Vector3(LONG, 0.03, DEEP), Vector3(0.2, 0, -0.012))
	k.solid_cyl(0.024, 0.2, Vector3(-0.05, 0, -0.045), Vector3(0, 0, 90))
	k.center_of_mass(Vector3(0.13, 0, -0.02))
	# the edge down and ahead when the blade points up from his fist
	k.grip_a(Vector3(-0.08, 0, -0.045), Vector3(1, 0, 0), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.15, 0.014, 0.16), Vector3(0.12, 0, -0.01), STEEL, {"rot": Vector3(0, 12, 0)})
	k.piece(Vector3(0.12, 0.014, 0.12), Vector3(0.28, 0, -0.03), STEEL, {"rot": Vector3(0, -18, 0)})
	k.piece(Vector3(0.1, 0.01, 0.035), Vector3(0.29, 0, 0.08), EDGE, {"rot": Vector3(0, 25, 0)})
	k.piece(Vector3(0.16, 0.04, 0.042), Vector3(-0.06, 0, -0.05), WOOD, {"rot": Vector3(0, -10, 0)})
	k.piece(Vector3(0.05, 0.03, 0.03), Vector3(-0.15, 0, 0.0), WOOD)
